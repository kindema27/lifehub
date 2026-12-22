import { describe, expect, it } from 'vitest'
import { daySummary, workdayEnds } from './summary'
import type { Task, WorkLog } from './types'

describe('end of the working day', () => {
  it('counts what got done and what comes tomorrow', () => {
    const tasks = [
      { id: 'a', title: 'A', done: true, doneAt: '2026-12-22T15:00:00Z', due: null },
      { id: 'b', title: 'B', done: false, due: '2026-12-23' },
    ] as unknown as Task[]
    const logs = [
      { id: '1', date: '2026-12-22', text: 'x', tag: '', min: 50 },
      { id: '2', date: '2026-12-22', text: 'nota', tag: '' },
      { id: '3', date: '2026-12-21', text: 'ieri', tag: '', min: 25 },
    ] as WorkLog[]
    const s = daySummary('2026-12-22', '2026-12-23', tasks, logs, [])
    expect(s.doneToday.map((t) => t.id)).toEqual(['a'])
    expect(s.focusMin).toBe(50)
    expect(s.notes).toBe(1)
    expect(s.dueTomorrow.map((t) => t.id)).toEqual(['b'])
  })
  it('reminds at the end of working days only', () => {
    const friday = new Date(2026, 11, 25, 10, 0) // Friday 25/12/2026
    const ends = workdayEnds(friday, '18:00', [1, 2, 3, 4, 5], 2).map((t) => new Date(t))
    expect(ends.map((d) => [d.getDate(), d.getHours()])).toEqual([[25, 18], [28, 18]])
  })
})
