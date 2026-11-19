import { describe, expect, it } from 'vitest'
import { epley, heatmap, lastSetsFor, mondayKey, progressSeries, repsTarget, suggestLoad, volume, weekCount, weeklyStreak } from './logic'
import type { WorkoutSession } from './types'

const sess = (id: string, date: string, sets: [number, number][], ex = 'squat'): WorkoutSession => ({
  id,
  date,
  startAt: date + 'T18:00:00Z',
  sets: sets.map(([reps, kg], i) => ({ id: id + i, exerciseId: ex, reps, kg, done: true })),
  source: 'app',
  kind: 'Scheda A',
  updatedAt: 0,
})

describe('gym logic', () => {
  it('epley 1RM', () => {
    expect(epley(100, 1)).toBe(100)
    expect(epley(100, 10)).toBeCloseTo(133.33, 1)
    expect(epley(0, 5)).toBe(0)
  })
  it('rep targets', () => {
    expect(repsTarget('8-10')).toEqual({ min: 8, max: 10 })
    expect(repsTarget('12')).toEqual({ min: 12, max: 12 })
    expect(repsTarget('30s')).toBeNull()
  })
  it('progression suggestion', () => {
    const te = { id: 't', exerciseId: 'squat', sets: 3, reps: '8-10', kg: 60, restSec: 90 }
    const hist = [sess('a', '2026-11-10', [[10, 60], [10, 60], [8, 60]]), sess('b', '2026-11-13', [[10, 62.5], [10, 62.5], [10, 62.5]])]
    expect(suggestLoad(te, [], 2.5).kg).toBe(60)
    expect(suggestLoad(te, lastSetsFor('squat', hist), 2.5).kg).toBe(65)
    expect(suggestLoad(te, lastSetsFor('squat', [hist[0]]), 2.5)).toEqual({ kg: 60, reason: null })
  })
  it('volume and series', () => {
    const s = sess('a', '2026-11-10', [[10, 60], [8, 70]])
    expect(volume(s.sets)).toBe(1160)
    const series = progressSeries('squat', [s])
    expect(series[0].maxKg).toBe(70)
    expect(series[0].e1rm).toBeCloseTo(88.7, 1)
  })
  it('weeks, streak, heatmap', () => {
    expect(mondayKey('2026-11-22')).toBe('2026-11-16')
    const dates = ['2026-11-02', '2026-11-04', '2026-11-06', '2026-11-09', '2026-11-11', '2026-11-13', '2026-11-17']
    expect(weekCount(dates, '2026-11-19')).toBe(1)
    expect(weeklyStreak(dates, 3, '2026-11-19')).toBe(2) // current week in progress does not break it
    expect(weeklyStreak([...dates, '2026-11-18', '2026-11-19'], 3, '2026-11-19')).toBe(3)
    const h = heatmap(dates, '2026-11-19', 4)
    expect(h).toHaveLength(4)
    expect(h[3][0].date).toBe('2026-11-16')
    expect(h[3][1].count).toBe(1)
    expect(h[3][6].future).toBe(true)
  })
})
