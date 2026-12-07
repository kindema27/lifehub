import { describe, expect, it } from 'vitest'
import { DEFAULT_MOBILITY, routineMinutes, sittingFor, slotStates, slotsOfDay, stepsOf, suggestRoutine, windowOf } from './logic'
import { EXERCISES, EX_BY_ID, ROUTINES } from './routines'

const WORK = { dayStart: '09:00', dayEnd: '18:00', workdays: [1, 2, 3, 4, 5], lunchStart: '13:00', lunchMin: 60 }

describe('mobilità', () => {
  it('routines are made of known exercises and last a few minutes', () => {
    expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
    for (const r of ROUTINES) {
      for (const id of r.exercises) expect(EX_BY_ID.has(id), `${r.id}: ${id}`).toBe(true)
      expect(routineMinutes(r)).toBeGreaterThanOrEqual(2)
      expect(routineMinutes(r)).toBeLessThanOrEqual(8)
    }
    const neck = stepsOf(ROUTINES[0])
    expect(neck.filter((s) => s.ex.id === 'collo-lat').map((s) => s.side)).toEqual(['destro', 'sinistro'])
  })

  it('every 2 hours during work, none at lunch nor at the weekend', () => {
    const w = windowOf(DEFAULT_MOBILITY, WORK)
    expect(slotsOfDay(1, w, 120)).toEqual([11 * 60, 15 * 60, 17 * 60])
    expect(slotsOfDay(1, w, 90)).toEqual([630, 720, 900, 990])
    expect(slotsOfDay(6, w, 120)).toEqual([])
    const mine = windowOf({ ...DEFAULT_MOBILITY, useWork: false, start: '08:00', end: '14:00', days: [6] }, WORK)
    expect(slotsOfDay(6, mine, 120)).toEqual([600, 720])
  })

  it('a break counts for the closest slot', () => {
    const slots = [660, 900, 1020]
    // 16:35, break done at 10:50
    expect(slotStates(slots, [650], 995, 120)).toEqual(['fatta', 'saltata', 'prossima'])
    expect(slotStates(slots, [650], 910, 120)).toEqual(['fatta', 'ora', 'prossima'])
  })

  it('suggests the routine not done for longest and tells how long you sit', () => {
    const r = suggestRoutine([{ routineId: 'collo-spalle', at: 2 }, { routineId: 'schiena', at: 1 }])
    expect(r.id).toBe('anche-gambe')
    expect(['polsi', 'scrivania']).toContain(suggestRoutine([], { seated: true }).id)
    const w = windowOf(DEFAULT_MOBILITY, WORK)
    expect(sittingFor(11 * 60, w, 1, null)).toBe(120)
    expect(sittingFor(15 * 60, w, 1, null)).toBe(60) // since the end of lunch
    expect(sittingFor(13 * 60 + 30, w, 1, null)).toBeNull()
    expect(sittingFor(11 * 60, w, 0, null)).toBeNull()
  })
})
