import type { Todo } from './types'

const pad = (n: number) => String(n).padStart(2, '0')
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const addDaysKey = (key: string, n: number) => {
  const d = new Date(key + 'T12:00')
  d.setDate(d.getDate() + n)
  return keyOf(d)
}

export type Group = 'ritardo' | 'oggi' | 'domani' | 'prossimi' | 'senza' | 'fatte'
export const GROUP_LABEL: Record<Group, string> = {
  ritardo: 'In ritardo', oggi: 'Oggi', domani: 'Domani', prossimi: 'Prossimi giorni', senza: 'Quando capita', fatte: 'Fatte',
}

const byOrder = (a: Todo, b: Todo) => (a.date ?? '9999').localeCompare(b.date ?? '9999') || a.createdAt - b.createdAt

/** Checklist sections in the order they are shown; empty sections are left out. */
export function groupTodos(todos: Todo[], today: string, doneLimit = 15): { group: Group; items: Todo[] }[] {
  const tomorrow = addDaysKey(today, 1)
  const open = todos.filter((t) => !t.done).sort(byOrder)
  const out: { group: Group; items: Todo[] }[] = [
    { group: 'ritardo', items: open.filter((t) => t.date && t.date < today) },
    { group: 'oggi', items: open.filter((t) => t.date === today) },
    { group: 'domani', items: open.filter((t) => t.date === tomorrow) },
    { group: 'prossimi', items: open.filter((t) => t.date && t.date > tomorrow) },
    { group: 'senza', items: open.filter((t) => !t.date) },
    { group: 'fatte', items: todos.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')).slice(0, doneLimit) },
  ]
  return out.filter((g) => g.items.length)
}

export const todosOn = (todos: Todo[], day: string) => todos.filter((t) => t.date === day).sort((a, b) => Number(a.done) - Number(b.done) || a.createdAt - b.createdAt)

/** Month grid starting on Monday: 5 or 6 weeks of YYYY-MM-DD (days of the adjacent months included). */
export function monthGrid(year: number, month: number): string[][] {
  const first = new Date(year, month, 1, 12)
  const offset = (first.getDay() + 6) % 7
  const start = new Date(year, month, 1 - offset, 12)
  const days = new Date(year, month + 1, 0).getDate()
  const weeks = Math.ceil((offset + days) / 7)
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => {
    const x = new Date(start)
    x.setDate(start.getDate() + w * 7 + d)
    return keyOf(x)
  }))
}

/** Open and done count per day, for the dots of the calendar. */
export function countsByDay(todos: Todo[]): Map<string, { open: number; done: number }> {
  const m = new Map<string, { open: number; done: number }>()
  for (const t of todos) {
    if (!t.date) continue
    const c = m.get(t.date) ?? { open: 0, done: 0 }
    if (t.done) c.done++
    else c.open++
    m.set(t.date, c)
  }
  return m
}

const WEEKDAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato']

/** "Comprare il pane domani" → title "Comprare il pane", date tomorrow. Also oggi, dopodomani, lunedì…, "il 12". */
export function parseQuick(text: string, today: string): { title: string; date: string | null } {
  let t = text.trim().replace(/\s+/g, ' ')
  let date: string | null = null
  const end = (re: RegExp) => {
    const m = t.match(re)
    if (!m) return null
    t = t.slice(0, m.index).trim().replace(/[,·-]$/, '').trim()
    return m
  }
  if (end(/\s*\b(oggi|stasera)$/i)) date = today
  else if (end(/\s*\bdopodomani$/i)) date = addDaysKey(today, 2)
  else if (end(/\s*\bdomani$/i)) date = addDaysKey(today, 1)
  else {
    const wd = end(/\s*\b(?:(?:di|il|la)\s+)?(domenica|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato)$/i)
    if (wd) {
      const name = wd[1].toLowerCase().replace(/i$/, 'ì')
      const target = WEEKDAYS.indexOf(name)
      const now = new Date(today + 'T12:00').getDay()
      date = addDaysKey(today, ((target - now + 7) % 7) || 7)
    } else {
      const dm = end(/\s*\bil\s+(\d{1,2})(?:\/(\d{1,2}))?$/i)
      if (dm) {
        const d0 = new Date(today + 'T12:00')
        const day = Number(dm[1])
        let month = dm[2] ? Number(dm[2]) - 1 : d0.getMonth()
        let year = d0.getFullYear()
        if (!dm[2] && day < d0.getDate()) month++
        if (dm[2] && new Date(year, month, day, 12) < new Date(today + 'T00:00')) year++
        const x = new Date(year, month, day, 12)
        if (x.getDate() === day) date = keyOf(x)
      }
    }
  }
  return { title: t ? t.charAt(0).toUpperCase() + t.slice(1) : '', date }
}
