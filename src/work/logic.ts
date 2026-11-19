import type { Task } from './types'

/** Unfinished tasks planned before today move to today (WORK-03). Returns the changed tasks. */
export function carryOver(tasks: Task[], today: string): Task[] {
  return tasks
    .filter((t) => !t.done && !t.deletedAt && t.day != null && t.day < today)
    .map((t) => ({ ...t, day: today, postponed: (t.postponed ?? 0) + 1 }))
}

/** Order for the "Oggi" view: priority, then deadline, then title. */
export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      a.priority - b.priority ||
      (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
      a.title.localeCompare(b.title, 'it'),
  )
}

/** Monday..Friday of the week containing `date`. */
export function workWeek(date: string): string[] {
  const t = Date.parse(date + 'T00:00:00Z')
  const wd = (new Date(t).getUTCDay() + 6) % 7
  const mon = t - wd * 86_400_000
  return Array.from({ length: 5 }, (_, i) => new Date(mon + i * 86_400_000).toISOString().slice(0, 10))
}

export function progress(t: Task): { done: number; total: number } {
  return { done: t.subtasks.filter((s) => s.done).length, total: t.subtasks.length }
}
