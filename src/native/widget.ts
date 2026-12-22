// Widget summary, actions coming from the widget / notification buttons, and deep links.
import { liveQuery } from 'dexie'
import { alive, db } from '../db'
import { addWater, computeGoalFor, logsOfDay, refreshWaterReminders } from '../data'
import { addManualSession } from '../gym/data'
import { DEFAULT_SPORT, typicalMinutes, weekCount } from '../gym/logic'
import { doneDeadline } from '../finance/data'
import { dateKey, effectiveMl } from '../lib/calc'
import { isNative } from '../lib/notify'
import { getSetting } from '../settings'
import { fmtHM, schedule, meetingsOn, hm } from '../work/schedule'
import { LifeHub, type QuickAction, type WidgetData } from './plugin'
import { isShown } from '../sections'

const dayLabel = (date: string, today: string) => {
  if (date === today) return 'Oggi'
  const tomorrow = dateKey(new Date(Date.parse(today + 'T12:00') + 86_400_000))
  if (date === tomorrow) return 'Domani'
  return new Date(date + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** What the widget shows. Pure read of the database. */
export async function widgetSnapshot(now = new Date()): Promise<WidgetData> {
  const day = dateKey(now)
  const [sections, water, gym, work, logs, goal, sessions, tasks, meetings, deadlines] = await Promise.all([
    getSetting('sections'), getSetting('water'), getSetting('gym'), getSetting('work'), logsOfDay(day), computeGoalFor(day),
    db.sessions.toArray().then(alive), db.tasks.toArray().then(alive), db.meetings.toArray().then(alive), db.deadlines.toArray().then(alive),
  ])
  const todos = alive(await db.todos.toArray())
    .filter((t) => !t.done && t.date && t.date <= day)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt)
  // next thing at work: a planned block or a meeting, from now on
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const { blocks } = schedule(tasks, meetings, work, now, 14)
  const items = [
    ...blocks.map((b) => ({ date: b.date, start: b.start, end: b.end, title: tasks.find((t) => t.id === b.taskId)?.title ?? '' })),
    ...meetingsOn(day, meetings).map((m) => ({ date: day, start: hm(m.start), end: hm(m.start) + m.minutes, title: m.title })),
  ].filter((x) => x.date > day || x.end > nowMin).sort((a, b) => a.date.localeCompare(b.date) || a.start - b.start)
  const next = items[0]
  const dl = deadlines.filter((d) => !d.done).sort((a, b) => a.due.localeCompare(b.due))[0]
  return {
    date: day,
    water: { ml: Math.round(effectiveMl(logs)), goal: goal.total, dose: water.dose },
    gym: {
      week: weekCount(sessions.map((s) => s.date), day),
      target: gym.weeklyTarget,
      today: sessions.some((s) => s.date === day && !!s.endAt),
      live: sessions.some((s) => !s.endAt && s.source === 'app'),
      sport: DEFAULT_SPORT,
    },
    work: next ? { when: `${dayLabel(next.date, day)} ${fmtHM(next.start)}`, title: next.title } : null,
    show: {
      water: isShown(sections.hidden, 'acqua'), gym: isShown(sections.hidden, 'allenamento'), work: isShown(sections.hidden, 'lavoro'),
      deadline: isShown(sections.hidden, 'vita'), weight: isShown(sections.hidden, 'corpo'), breathe: isShown(sections.hidden, 'relax'),
    },
    deadline: dl ? { when: dl.due < day ? 'Scaduta' : dayLabel(dl.due, day), title: dl.title, ref: dl.id } : null,
    todos: isShown(sections.hidden, 'todo') ? { open: todos.length, items: todos.slice(0, 5).map((t) => ({ title: t.title, when: t.date! < day ? 'in ritardo' : t.time ?? '' })) } : null,
  }
}

/** Write the actions done from the widget / notifications into the database. */
export async function applyQuickActions(actions: QuickAction[]) {
  let water = false
  for (const a of actions) {
    const at = new Date(a.at || Date.now())
    if (a.kind === 'water') {
      await addWater(a.ml ?? (await getSetting('water')).dose, 'acqua', at)
      water = true
    } else if (a.kind === 'gym') {
      const sport = a.sport || DEFAULT_SPORT
      const sessions = alive(await db.sessions.toArray())
      if (sessions.some((s) => s.date === dateKey(at) && s.endAt && (s.sport ?? DEFAULT_SPORT) === sport && Math.abs(Date.parse(s.endAt) - at.getTime()) < 60_000)) continue
      await addManualSession(dateKey(at), sport, typicalMinutes(sessions, sport), at)
    } else if (a.kind === 'mobility') {
      const { addBreak } = await import('../mobility/data')
      await addBreak('', 0, true, at)
    } else if (a.kind === 'workout') {
      const { applyWorkoutAction } = await import('./workout')
      await applyWorkoutAction(a)
    } else if (a.kind === 'deadline' && a.ref) {
      const d = await db.deadlines.get(a.ref)
      if (d && !d.deletedAt && !d.done) await doneDeadline(d)
    }
  }
  if (water) await refreshWaterReminders()
}

let draining: Promise<void> | null = null
export function drainQuickActions(): Promise<void> {
  if (!isNative()) return Promise.resolve()
  draining ??= (async () => {
    try {
      const { actions } = await LifeHub.takeActions()
      if (actions?.length) await applyQuickActions(actions)
    } finally {
      draining = null
    }
  })()
  return draining
}

/** Keep the widget in sync with the database while the app runs. */
export function startWidgetSync(): () => void {
  if (!isNative()) return () => undefined
  let timer = 0
  const push = () => {
    clearTimeout(timer)
    timer = window.setTimeout(() => void widgetSnapshot().then((data) => LifeHub.setWidget({ data })).catch(() => undefined), 400)
  }
  const sub = liveQuery(() => widgetSnapshot()).subscribe({ next: push, error: () => undefined })
  const tick = window.setInterval(push, 5 * 60_000)
  const listener = LifeHub.addListener('quickAction', () => void drainQuickActions())
  return () => {
    sub.unsubscribe()
    clearInterval(tick)
    void listener.then((l) => l.remove())
  }
}

/** lifehub://acqua → #/acqua ; lifehub://quick opens the "+" sheet. */
export function openDeepLink(url: string) {
  const path = url.replace(/^lifehub:\/\/\/?/, '')
  if (path === 'quick') {
    window.location.hash = '#/'
    setTimeout(() => window.dispatchEvent(new Event('lifehub:quick')), 50)
    return
  }
  window.location.hash = '#/' + path
}
