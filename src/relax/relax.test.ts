import { describe, expect, it } from 'vitest'
import { PATH, breathByKey, cycleSec, cyclesFor, dayStreak, minutesOn, nextStep, phaseAt } from './logic'

describe('breathing', () => {
  const box = breathByKey('quadrato')!
  it('cycle length and count', () => {
    expect(cycleSec(box)).toBe(16)
    expect(cyclesFor(box, 4)).toBe(15)
    expect(cyclesFor(breathByKey('478')!, 0.5)).toBe(3)
  })
  it('phase at a given second', () => {
    expect(phaseAt(box, 0)).toMatchObject({ index: 0, left: 4, cycle: 0 })
    expect(phaseAt(box, 5)).toMatchObject({ index: 1, left: 3, cycle: 0 })
    expect(phaseAt(box, 13.5)).toMatchObject({ index: 3, cycle: 0 })
    expect(phaseAt(box, 16)).toMatchObject({ index: 0, cycle: 1 })
    expect(phaseAt(breathByKey('sospiro')!, 2.5).phase.kind).toBe('in2')
  })
})

describe('path and stats', () => {
  it('next step', () => {
    expect(PATH).toHaveLength(14)
    expect(nextStep([])!.n).toBe(1)
    expect(nextStep([1, 2, 4])!.n).toBe(3)
    expect(nextStep(PATH.map((s) => s.n))).toBeNull()
  })
  it('minutes and streak', () => {
    const logs = [{ date: '2026-11-26', minutes: 3 }, { date: '2026-11-26', minutes: 2 }, { date: '2026-11-25', minutes: 4 }]
    expect(minutesOn(logs, '2026-11-26')).toBe(5)
    expect(dayStreak(['2026-11-26', '2026-11-25', '2026-11-24', '2026-11-20'], '2026-11-26')).toBe(3)
    expect(dayStreak(['2026-11-25', '2026-11-24'], '2026-11-26')).toBe(2)
    expect(dayStreak(['2026-11-23'], '2026-11-26')).toBe(0)
  })
})
