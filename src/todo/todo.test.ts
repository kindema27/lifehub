import { describe, expect, it } from 'vitest'
import { countsByDay, groupTodos, monthGrid, parseQuick, todosOn } from './logic'
import type { Todo } from './types'

const t = (id: string, date: string | null, extra: Partial<Todo> = {}): Todo => ({ id, title: id, date, done: false, createdAt: Number(id.replace(/\D/g, '') || 0), updatedAt: 0, ...extra })
const today = '2026-12-02' // mercoledì

describe('da fare', () => {
  it('groups the checklist: late, today, tomorrow, next, someday, done', () => {
    const g = groupTodos([t('a1', '2026-11-30'), t('a2', today), t('a3', '2026-12-03'), t('a4', '2026-12-10'), t('a5', null), t('a6', today, { done: true, doneAt: 'x' })], today)
    expect(g.map((x) => x.group)).toEqual(['ritardo', 'oggi', 'domani', 'prossimi', 'senza', 'fatte'])
    expect(g[1].items.map((x) => x.id)).toEqual(['a2'])
  })
  it('keeps the order in which things were added on the same day', () => {
    expect(todosOn([t('b3', today), t('b1', today), t('b2', today, { done: true })], today).map((x) => x.id)).toEqual(['b1', 'b3', 'b2'])
  })
  it('month grid starts on Monday and covers the whole month', () => {
    const g = monthGrid(2026, 11) // dicembre 2026: 1° = martedì
    expect(g[0][0]).toBe('2026-11-30')
    expect(g[0][1]).toBe('2026-12-01')
    expect(g.flat()).toContain('2026-12-31')
    expect(g.every((w) => w.length === 7)).toBe(true)
  })
  it('counts per day for the calendar dots', () => {
    const c = countsByDay([t('c1', today), t('c2', today, { done: true }), t('c3', null)])
    expect(c.get(today)).toEqual({ open: 1, done: 1 })
    expect(c.size).toBe(1)
  })
  it('understands "domani", weekdays and "il 12" at the end', () => {
    expect(parseQuick('comprare il pane domani', today)).toEqual({ title: 'Comprare il pane', date: '2026-12-03' })
    expect(parseQuick('Chiamare la nonna oggi', today)).toEqual({ title: 'Chiamare la nonna', date: today })
    expect(parseQuick('lavatrice sabato', today).date).toBe('2026-12-05')
    expect(parseQuick('riunione condominio mercoledì', today).date).toBe('2026-12-09')
    expect(parseQuick('dentista il 12', today).date).toBe('2026-12-12')
    expect(parseQuick('regali il 1', today).date).toBe('2027-01-01')
    expect(parseQuick('ritirare pacco il 15/1', today).date).toBe('2027-01-15')
    expect(parseQuick('libro da leggere', today)).toEqual({ title: 'Libro da leggere', date: null })
  })
})
