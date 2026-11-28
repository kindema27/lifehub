import { describe, expect, it } from 'vitest'
import { DEFAULT_WORK, capacityMin, freeSlots, schedule } from './schedule'
import type { Meeting, Task } from './types'

const task = (id: string, estimateH: number, due: string | null, extra: Partial<Task> = {}): Task => ({
  id, title: id, estimateH, doneH: 0, due, priority: 2, tag: '', done: false, subtasks: [], updatedAt: 0, ...extra,
})
const meet = (date: string, start: string, minutes: number, weekly = false): Meeting => ({ id: date + start, title: 'Call', date, start, minutes, weekly, updatedAt: 0 })

// Thursday 19 Nov 2026, 09:00
const now = new Date(2026, 10, 19, 9, 0)

describe('free time', () => {
  it('working day minus lunch and meetings', () => {
    expect(freeSlots('2026-11-19', DEFAULT_WORK, [])).toEqual([[540, 780], [840, 1080]])
    expect(capacityMin('2026-11-19', DEFAULT_WORK, [])).toBe(480)
    expect(freeSlots('2026-11-19', DEFAULT_WORK, [meet('2026-11-19', '10:00', 60)])).toEqual([[540, 600], [660, 780], [840, 1080]])
    expect(freeSlots('2026-11-21', DEFAULT_WORK, [])).toEqual([]) // Saturday
  })
  it('weekly meetings repeat on the same weekday', () => {
    const standup = meet('2026-11-02', '09:00', 30, true) // a Monday
    expect(capacityMin('2026-11-23', DEFAULT_WORK, [standup])).toBe(450)
    expect(capacityMin('2026-11-24', DEFAULT_WORK, [standup])).toBe(480)
  })
})

describe('planning', () => {
  it('same deadline and priority: the task added first goes first', () => {
    const r = schedule([task('zeta', 2, '2026-11-27', { createdAt: 100 }), task('alfa', 2, '2026-11-27', { createdAt: 200 })], [], DEFAULT_WORK, now)
    expect(r.planned.get('zeta')!.blocks[0].start).toBe(540)
    expect(r.planned.get('alfa')!.blocks[0].start).toBe(660)
    // priority still wins over insertion order
    const r2 = schedule([task('x', 2, '2026-11-27', { createdAt: 100 }), task('y', 2, '2026-11-27', { createdAt: 200, priority: 1 })], [], DEFAULT_WORK, now)
    expect(r2.planned.get('y')!.blocks[0].start).toBe(540)
  })
  it('earliest deadline first, fills days in order', () => {
    const r = schedule([task('b', 4, '2026-11-25'), task('a', 6, '2026-11-20')], [], DEFAULT_WORK, now)
    const a = r.planned.get('a')!
    const b = r.planned.get('b')!
    expect(a.blocks[0]).toMatchObject({ date: '2026-11-19', start: 540 })
    expect(a.end).toEqual({ date: '2026-11-19', min: 960 }) // 4h morning + 2h afternoon -> 16:00
    expect(b.blocks[0]).toMatchObject({ date: '2026-11-19', start: 960 })
    expect(b.end).toEqual({ date: '2026-11-20', min: 660 }) // 2h Thu + 2h Fri
    expect(a.status).toBe('in linea') // finishes one working day before the deadline
    const r2 = schedule([task('c', 10, '2026-11-20')], [], DEFAULT_WORK, now)
    expect(r2.planned.get('c')!.status).toBe('a rischio') // finishes on the deadline day
  })
  it('flags tasks that will finish late and overdue ones', () => {
    const r = schedule([task('big', 20, '2026-11-20'), task('old', 1, '2026-11-18')], [], DEFAULT_WORK, now)
    expect(r.planned.get('old')!.status).toBe('scaduta')
    expect(r.planned.get('big')!.status).toBe('in ritardo')
    expect(r.planned.get('big')!.end!.date).toBe('2026-11-23') // skips the weekend
  })
  it('uses remaining hours and respects notBefore and done', () => {
    const r = schedule([task('x', 3, null, { doneH: 2 }), task('y', 1, null, { notBefore: '2026-11-23' }), task('z', 1, null, { done: true })], [], DEFAULT_WORK, now)
    expect(r.planned.get('x')!.remainingMin).toBe(60)
    expect(r.planned.get('y')!.blocks[0].date).toBe('2026-11-23')
    expect(r.planned.get('z')!.status).toBe('fatta')
    expect(r.planned.get('x')!.status).toBe('senza scadenza')
  })
})
