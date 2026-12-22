// The week in one look (Monday → Sunday): sport, water, sleep, weight, money, things done. Also as text to share.
import { alive, db } from './db'
import { addDaysKey } from './todo/logic'
import { DAY_MS, dateKey, effectiveMl } from './lib/calc'
import { computeGoalFor, logsOfDay } from './data'
import { flowOf } from './finance/charts'
import { isShown } from './sections'
import { getSetting } from './settings'

export interface WeekSummary {
  from: string
  to: string
  sport: { sessions: number; minutes: number; target: number } | null
  water: { days: number; of: number } | null
  sleep: { avgMin: number; nights: number } | null
  weight: { from: number; to: number } | null
  money: { spent: number; prevSpent: number } | null
  done: { todos: number; tasks: number; focusMin: number } | null
  relaxMin: number | null
}

export const mondayKeyOf = (key: string) => { const dow = new Date(key + 'T12:00').getDay(); return addDaysKey(key, -((dow + 6) % 7)) }

export async function weekSummary(from: string): Promise<WeekSummary> {
  const to = addDaysKey(from, 6)
  const inWeek = (d: string) => d >= from && d <= to
  const [sections, gym] = await Promise.all([getSetting('sections'), getSetting('gym')])
  const on = (a: string) => isShown(sections.hidden, a)
  const days = Array.from({ length: 7 }, (_, i) => addDaysKey(from, i))
  const [sessions, cats, health, weights, txns, todos, tasks, logs, relax] = await Promise.all([
    db.sessions.toArray(), db.categories.toArray(), db.healthDays.toArray(), db.weights.toArray(), db.txns.toArray(),
    db.todos.toArray(), db.tasks.toArray(), db.workLogs.toArray(), db.relaxLogs.toArray(),
  ])
  const ses = alive(sessions).filter((s) => inWeek(s.date))
  let water: WeekSummary['water'] = null
  if (on('acqua')) {
    let ok = 0, of = 0
    const today = dateKey()
    for (const d of days) {
      if (d > today) break
      of++
      const ml = effectiveMl(await logsOfDay(d))
      if (ml >= (await computeGoalFor(d)).total) ok++
    }
    water = { days: ok, of }
  }
  const nights = alive(health).filter((h) => inWeek(h.id) && h.sleepMin && h.sleepMin >= 180)
  const w = alive(weights).sort((a, b) => a.at.localeCompare(b.at))
  const wBefore = w.filter((x) => x.at.slice(0, 10) <= to)
  const firstW = wBefore.filter((x) => x.at.slice(0, 10) >= addDaysKey(from, -3))[0]
  const lastW = wBefore[wBefore.length - 1]
  const liveCats = alive(cats)
  const spent = (a: string, b: string) => alive(txns).filter((t) => t.date >= a && t.date <= b).reduce((s, t) => { const f = flowOf(t, liveCats); return f?.kind === 'out' ? s + f.amount : s }, 0)
  return {
    from, to,
    sport: on('allenamento') ? { sessions: new Set(ses.map((s) => s.date)).size, minutes: Math.round(ses.reduce((m, s) => m + (s.durationMin ?? (s.endAt ? (Date.parse(s.endAt) - Date.parse(s.startAt)) / 60000 : 0)), 0)), target: gym.weeklyTarget } : null,
    water,
    sleep: nights.length ? { avgMin: Math.round(nights.reduce((m, n) => m + n.sleepMin!, 0) / nights.length), nights: nights.length } : null,
    weight: on('corpo') && firstW && lastW && firstW.id !== lastW.id ? { from: firstW.kg, to: lastW.kg } : null,
    money: on('finanze') && alive(txns).length ? { spent: Math.round(spent(from, to)), prevSpent: Math.round(spent(addDaysKey(from, -7), addDaysKey(from, -1))) } : null,
    done: on('todo') || on('lavoro') ? {
      todos: alive(todos).filter((t) => t.done && inWeek((t.doneAt ?? '').slice(0, 10))).length,
      tasks: alive(tasks).filter((t) => t.done && inWeek((t.doneAt ?? '').slice(0, 10))).length,
      focusMin: alive(logs).filter((l) => inWeek(l.date)).reduce((m, l) => m + (l.min ?? 0), 0),
    } : null,
    relaxMin: on('relax') ? Math.round(alive(relax).filter((r) => inWeek(r.date)).reduce((m, r) => m + r.minutes, 0)) : null,
  }
}

const h = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`)
const eur = (n: number) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const short = (d: string) => new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })

/** Lines for the card and for the shared text. */
export function weekLines(s: WeekSummary): { label: string; value: string; good?: boolean }[] {
  const out: { label: string; value: string; good?: boolean }[] = []
  if (s.sport) out.push({ label: 'Sport', value: `${s.sport.sessions} di ${s.sport.target} allenamenti${s.sport.minutes ? ` · ${h(s.sport.minutes)}` : ''}`, good: s.sport.sessions >= s.sport.target })
  if (s.water) out.push({ label: 'Acqua', value: `obiettivo in ${s.water.days} giorni su ${s.water.of}`, good: s.water.days >= Math.max(1, s.water.of - 1) })
  if (s.sleep) out.push({ label: 'Sonno', value: `${h(s.sleep.avgMin)} a notte (${s.sleep.nights} notti)`, good: s.sleep.avgMin >= 420 })
  if (s.weight) { const d = Math.round((s.weight.to - s.weight.from) * 10) / 10; out.push({ label: 'Peso', value: `${s.weight.to.toLocaleString('it-IT')} kg (${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toLocaleString('it-IT')})` }) }
  if (s.money) out.push({ label: 'Spese', value: `${eur(s.money.spent)}${s.money.prevSpent ? ` · settimana prima ${eur(s.money.prevSpent)}` : ''}`, good: !s.money.prevSpent || s.money.spent <= s.money.prevSpent })
  if (s.done && (s.done.todos || s.done.tasks || s.done.focusMin)) out.push({ label: 'Fatto', value: [s.done.todos && `${s.done.todos} cose da fare`, s.done.tasks && `${s.done.tasks} attività`, s.done.focusMin && `${h(s.done.focusMin)} di concentrazione`].filter(Boolean).join(' · ') })
  if (s.relaxMin) out.push({ label: 'Relax', value: h(s.relaxMin) })
  return out
}

export const weekText = (s: WeekSummary) => [`La mia settimana (${short(s.from)} – ${short(s.to)})`, ...weekLines(s).map((l) => `• ${l.label}: ${l.value}`), '— Life Hub'].join('\n')

export const WEEK_MS = 7 * DAY_MS

/** Sunday at 19:00: "La tua settimana" (opens the home, where the card is). */
export async function refreshWeeklyReminder(now = new Date()) {
  const [{ isNative }, { LifeHub }] = await Promise.all([import('./lib/notify'), import('./native/plugin')])
  if (!isNative()) return
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((7 - now.getDay()) % 7), 19, 0)
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 7)
  await LifeHub.schedule({ group: 'weekly', items: [{ id: 5700, at: d.getTime(), title: 'La tua settimana', body: 'Sport, acqua, sonno, spese e cose fatte: guarda com\'è andata.', type: 'plain', route: '' }] }).catch(() => undefined)
}
