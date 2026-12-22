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

const byOrder = (a: Todo, b: Todo) => (a.date ?? '9999').localeCompare(b.date ?? '9999') || (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt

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

const WD = '(domenica|luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato)'
const PARTS: Record<string, string> = { mattina: '09:00', mattino: '09:00', pomeriggio: '15:00', sera: '20:00', notte: '22:00' }

export interface Quick { title: string; date: string | null; time: string | null; tag: string | null }

/** Natural language, anywhere in the sentence:
 *  "domani alle 18 chiamare idraulico #casa", "dentista il 12 ore 9:30", "stasera palestra",
 *  "tra 3 giorni", "la prossima settimana", "sabato mattina lavatrice". */
export function parseQuick(text: string, today: string): Quick {
  let t = ` ${text.trim().replace(/\s+/g, ' ')} `
  let date: string | null = null
  let time: string | null = null
  let tag: string | null = null
  let part: string | null = null
  const take = (re: RegExp): RegExpMatchArray | null => {
    const m = t.match(re)
    if (m) t = t.slice(0, m.index) + ' ' + t.slice(m.index! + m[0].length)
    return m
  }
  // #tag
  for (let m = take(/\s#([\p{L}\d_-]+)/u); m; m = take(/\s#([\p{L}\d_-]+)/u)) tag ??= m[1].toLowerCase()
  // time
  const hh = (h: number, mi = 0) => `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`
  let m = take(/\s(?:alle|all'|ore|verso le|per le|dalle)\s*(\d{1,2})(?:[:.](\d{2}))?(?=\s)/i)
  if (m) {
    let h = Number(m[1])
    if (h >= 1 && h <= 6) h += 12 // "alle 5" in a to-do list is in the afternoon
    if (h < 24 && Number(m[2] ?? 0) < 60) time = hh(h, Number(m[2] ?? 0))
  } else if ((m = take(/\s(\d{1,2})[:.](\d{2})(?=\s)/))) {
    if (Number(m[1]) < 24 && Number(m[2]) < 60) time = hh(Number(m[1]), Number(m[2]))
  } else if (take(/\s(?:a\s)?mezzogiorno(?=\s)/i)) time = '12:00'
  // day
  if (take(/\sstasera(?=\s)/i)) { date = today; part = 'sera' }
  else if (take(/\sstamattina(?=\s)/i)) { date = today; part = 'mattina' }
  else if (take(/\sstanotte(?=\s)/i)) { date = today; part = 'notte' }
  else if (take(/\sdomattina(?=\s)/i)) { date = addDaysKey(today, 1); part = 'mattina' }
  else if (take(/\s(?:oggi)(?=\s)/i)) date = today
  else if (take(/\sdopodomani(?=\s)/i)) date = addDaysKey(today, 2)
  else if (take(/\sdomani(?=\s)/i)) date = addDaysKey(today, 1)
  else if ((m = take(/\s(?:tra|fra)\s+(\d{1,2}|un|una|due|tre)\s+(giorn[oi]|settiman[ae])(?=\s)/i))) {
    const n = ({ un: 1, una: 1, due: 2, tre: 3 } as Record<string, number>)[m[1].toLowerCase()] ?? Number(m[1])
    date = addDaysKey(today, /settiman/i.test(m[2]) ? n * 7 : n)
  } else if (take(/\s(?:la\s+)?(?:prossima\s+settimana|settimana\s+prossima)(?=\s)/i)) {
    const dow = new Date(today + 'T12:00').getDay()
    date = addDaysKey(today, ((8 - dow) % 7) || 7)
  } else if ((m = take(new RegExp(`\\s(?:(?:di|il|la|questo|questa)\\s+)?${WD}(?:\\s+prossim[oa])?(?=\\s)`, 'i')))) {
    const name = m[1].toLowerCase().replace(/i$/, 'ì')
    const target = WEEKDAYS.indexOf(name)
    const now = new Date(today + 'T12:00').getDay()
    date = addDaysKey(today, ((target - now + 7) % 7) || 7)
  } else if ((m = take(/\s(?:il|per il|entro il)\s+(\d{1,2})(?:\/(\d{1,2}))?(?=\s)/i))) {
    const d0 = new Date(today + 'T12:00')
    const day = Number(m[1])
    let month = m[2] ? Number(m[2]) - 1 : d0.getMonth()
    let year = d0.getFullYear()
    if (!m[2] && day < d0.getDate()) month++
    if (m[2] && new Date(year, month, day, 12) < new Date(today + 'T00:00')) year++
    const x = new Date(year, month, day, 12)
    if (x.getDate() === day) date = keyOf(x)
  }
  // "sabato mattina", "domani sera"
  const PM = /\s(?:in\s+|di\s+|la\s+|il\s+)?(mattina|mattino|pomeriggio|sera|notte)(?=\s)/i
  if ((date || time) && t.match(PM)) part ??= take(PM)![1].toLowerCase() // only when it is about a day or an hour
  if (!time && part) time = PARTS[part]
  if (time && !date) date = today
  const title = t.replace(/\s+/g, ' ').trim().replace(/^(?:di|da|per)\s+/i, '').replace(/\s+(?:di|da|per|e|,|-|·)$/i, '').replace(/[,·-]$/, '').trim()
  return { title: title ? title.charAt(0).toUpperCase() + title.slice(1) : '', date, time, tag }
}
