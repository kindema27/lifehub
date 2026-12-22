// End of the working day: what got done today, what comes tomorrow.
import type { Meeting, Task, WorkLog } from './types'
import { meetingsOn } from './schedule'

export function daySummary(day: string, tomorrow: string, tasks: Task[], logs: WorkLog[], meetings: Meeting[]) {
  const doneToday = tasks.filter((t) => t.done && (t.doneAt ?? '').slice(0, 10) === day)
  const focusMin = logs.filter((l) => l.date === day).reduce((s, l) => s + (l.min ?? 0), 0)
  const notes = logs.filter((l) => l.date === day && !l.min).length
  const meetingsToday = meetingsOn(day, meetings).length
  const tomorrowMeetings = meetingsOn(tomorrow, meetings).sort((a, b) => a.start.localeCompare(b.start))
  const dueTomorrow = tasks.filter((t) => !t.done && t.due === tomorrow)
  return { doneToday, focusMin, notes, meetingsToday, tomorrowMeetings, dueTomorrow }
}

/** Times of the end-of-day reminder for the next working days (ms). */
export function workdayEnds(now: Date, dayEnd: string, workdays: number[], count = 5): number[] {
  const [h, m] = dayEnd.split(':').map(Number)
  const out: number[] = []
  for (let d = 0; d < 14 && out.length < count; d++) {
    const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h, m)
    const iso = ((x.getDay() + 6) % 7) + 1
    if (workdays.includes(iso) && x.getTime() > now.getTime()) out.push(x.getTime())
  }
  return out
}
