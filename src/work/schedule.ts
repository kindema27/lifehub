// Automatic planning of work tasks into working hours (pure; covered by schedule.test.ts).
// Earliest deadline first, then priority, then insertion order. Each task's remaining hours are placed into the free
// time of working days (working hours minus lunch and meetings), starting from now.
import type { Meeting, Task } from './types'

export interface WorkSettings {
  dayStart: string // HH:MM
  dayEnd: string
  lunchStart: string
  lunchMin: number
  workdays: number[] // 1 = Monday … 7 = Sunday
  /** reminder with the day's summary at dayEnd */
  endSummary?: boolean
}

export const DEFAULT_WORK: WorkSettings = { dayStart: '09:00', dayEnd: '18:00', lunchStart: '13:00', lunchMin: 60, workdays: [1, 2, 3, 4, 5] }

export type Status = 'fatta' | 'scaduta' | 'in ritardo' | 'a rischio' | 'in linea' | 'senza scadenza'

export const STATUS_INFO: Record<Status, { label: string; color: string; order: number }> = {
  scaduta: { label: 'Scaduta', color: '#d0425f', order: 0 },
  'in ritardo': { label: 'In ritardo', color: '#e2582f', order: 1 },
  'a rischio': { label: 'A rischio', color: '#e07a12', order: 2 },
  'in linea': { label: 'In linea', color: '#2f9e44', order: 3 },
  'senza scadenza': { label: 'Senza scadenza', color: '#5b4fd1', order: 4 },
  fatta: { label: 'Fatta', color: '#8a96a5', order: 5 },
}

export interface Block {
  taskId: string
  date: string
  start: number // minutes from midnight
  end: number
}

export interface Planned {
  taskId: string
  blocks: Block[]
  remainingMin: number
  end: { date: string; min: number } | null // projected finish
  status: Status
  slackDays: number | null // working days between projected finish and deadline
}

export const hm = (s: string) => {
  const [h, m] = s.split(':').map(Number)
  return h * 60 + (m || 0)
}
export const fmtHM = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

const DAY = 86_400_000
export const addDays = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10)
export const isoWeekday = (d: string) => ((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7) + 1

export function meetingsOn(date: string, meetings: Meeting[]): Meeting[] {
  return meetings.filter((m) => !m.deletedAt && (m.date === date || (m.weekly && m.date <= date && isoWeekday(m.date) === isoWeekday(date))))
}

/** Free intervals of a working day. */
export function freeSlots(date: string, s: WorkSettings, meetings: Meeting[], fromMin = 0): [number, number][] {
  if (!s.workdays.includes(isoWeekday(date))) return []
  const busy: [number, number][] = [[hm(s.lunchStart), hm(s.lunchStart) + s.lunchMin]]
  for (const m of meetingsOn(date, meetings)) busy.push([hm(m.start), hm(m.start) + m.minutes])
  busy.sort((a, b) => a[0] - b[0])
  let cur = Math.max(hm(s.dayStart), fromMin)
  const end = hm(s.dayEnd)
  const out: [number, number][] = []
  for (const [a, b] of busy) {
    if (b <= cur) continue
    if (a >= end) break
    if (a > cur) out.push([cur, Math.min(a, end)])
    cur = Math.max(cur, b)
  }
  if (cur < end) out.push([cur, end])
  return out.filter(([a, b]) => b - a >= 15)
}

export function capacityMin(date: string, s: WorkSettings, meetings: Meeting[]) {
  return freeSlots(date, s, meetings).reduce((t, [a, b]) => t + b - a, 0)
}

const round15 = (m: number) => Math.ceil(m / 15) * 15

export function remainingMin(t: Task) {
  return round15(Math.max(0, ((t.estimateH ?? 1) - (t.doneH ?? 0)) * 60))
}

/** When a task was added (older tasks without the field fall back to their last change). */
export const addedAt = (t: Task) => t.createdAt ?? t.updatedAt

/** Deadline first, then priority, then the order in which tasks were added. */
export function sortForPlanning(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      (a.due ?? '9999-12-31').localeCompare(b.due ?? '9999-12-31') ||
      a.priority - b.priority ||
      addedAt(a) - addedAt(b) ||
      a.title.localeCompare(b.title, 'it'),
  )
}

function workingDaysBetween(a: string, b: string, s: WorkSettings): number {
  // signed count of working days from a (exclusive) to b (inclusive)
  if (a === b) return 0
  const sign = b > a ? 1 : -1
  let n = 0
  for (let d = a; d !== b; ) {
    d = addDays(d, sign)
    if (s.workdays.includes(isoWeekday(d))) n += sign
  }
  return n
}

export interface ScheduleResult {
  planned: Map<string, Planned>
  blocks: Block[]
}

export function schedule(tasks: Task[], meetings: Meeting[], s: WorkSettings, now: Date, horizonDays = 90): ScheduleResult {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const nowMin = round15(now.getHours() * 60 + now.getMinutes())
  const days: { date: string; slots: [number, number][] }[] = []
  for (let i = 0; i < horizonDays; i++) {
    const date = addDays(today, i)
    days.push({ date, slots: freeSlots(date, s, meetings, i === 0 ? nowMin : 0) })
  }
  const planned = new Map<string, Planned>()
  const blocks: Block[] = []
  const open = sortForPlanning(tasks.filter((t) => !t.deletedAt && !t.done))

  for (const t of open) {
    let need = remainingMin(t)
    const mine: Block[] = []
    for (const d of days) {
      if (need <= 0) break
      if (t.notBefore && d.date < t.notBefore) continue
      for (let i = 0; i < d.slots.length && need > 0; i++) {
        const [a, b] = d.slots[i]
        const take = Math.min(b - a, need)
        if (take <= 0) continue
        mine.push({ taskId: t.id, date: d.date, start: a, end: a + take })
        d.slots[i] = [a + take, b]
        need -= take
      }
      d.slots = d.slots.filter(([a, b]) => b - a >= 15)
    }
    const last = mine[mine.length - 1]
    const end = need > 0 ? null : last ? { date: last.date, min: last.end } : { date: today, min: nowMin }
    let status: Status
    let slack: number | null = null
    if (t.due && t.due < today) status = 'scaduta'
    else if (!t.due) status = 'senza scadenza'
    else if (!end || end.date > t.due) status = 'in ritardo'
    else {
      slack = workingDaysBetween(end.date, t.due, s)
      status = slack < 1 ? 'a rischio' : 'in linea'
    }
    if (t.due && end) slack = workingDaysBetween(end.date, t.due, s)
    planned.set(t.id, { taskId: t.id, blocks: mine, remainingMin: remainingMin(t), end, status, slackDays: slack })
    blocks.push(...mine)
  }
  for (const t of tasks) if (!t.deletedAt && t.done) planned.set(t.id, { taskId: t.id, blocks: [], remainingMin: 0, end: null, status: 'fatta', slackDays: null })
  return { planned, blocks }
}
