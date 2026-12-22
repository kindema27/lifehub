import { describe, expect, it } from 'vitest'
import { differsFromTemplate, epley, exerciseTimes, nextSet, nextTemplateName, restFor, runningSet, setPosition, templateExercisesFrom, fmtClock, heatmap, isTimed, sportOf, typicalMinutes, lastSetsFor, mondayKey, progressSeries, repsTarget, suggestLoad, volume, weekCount, weeklyStreak } from './logic'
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

describe('sport e tempi', () => {
  it('palestra is the default sport', () => {
    expect(sportOf({ kind: 'Scheda A' })).toBe('Palestra')
    expect(sportOf({ kind: 'Corsa' })).toBe('Corsa')
    expect(sportOf({ kind: 'Giro lungo', sport: 'Bici' })).toBe('Bici')
  })
  it('timed exercises and clock format', () => {
    expect(isTimed('cardio')).toBe(true)
    expect(isTimed('corpo libero', '30s')).toBe(true)
    expect(isTimed('pesi', '8-10')).toBe(false)
    expect(fmtClock(65_000)).toBe('1:05')
    expect(fmtClock(3_725_000)).toBe('1:02:05')
  })
  it('per-exercise times from completed sets', () => {
    const at = (m: number) => new Date(Date.UTC(2026, 10, 28, 18, m)).toISOString()
    const s = {
      startAt: at(0),
      sets: [
        { id: '1', exerciseId: 'panca', reps: 8, kg: 60, done: true, at: at(4) },
        { id: '2', exerciseId: 'panca', reps: 8, kg: 60, done: true, at: at(9) },
        { id: '3', exerciseId: 'lat', reps: 10, kg: 50, done: true, at: at(15) },
        { id: '4', exerciseId: 'lat', reps: 10, kg: 50, done: false },
        { id: '5', exerciseId: 'tapis', reps: null, kg: null, done: true, at: at(40), sec: 900 },
      ],
    }
    const t = exerciseTimes(s)
    expect(t[0]).toMatchObject({ exerciseId: 'panca', from: at(0), to: at(9), minutes: 9, done: 2, total: 2 })
    expect(t[1]).toMatchObject({ from: at(9), to: at(15), minutes: 6, done: 1, total: 2 })
    expect(t[2]).toMatchObject({ from: at(15), to: at(40), minutes: 25 })
  })
  it('usual duration of a sport', () => {
    const mk = (min: number, sport?: string): WorkoutSession => ({ ...sess('x' + min, '2026-11-01', []), durationMin: min, sport })
    expect(typicalMinutes([])).toBe(60)
    expect(typicalMinutes([mk(70), mk(80), mk(75), mk(30, 'Corsa')])).toBe(75)
    expect(typicalMinutes([mk(70), mk(30, 'Corsa')], 'Corsa')).toBe(30)
  })
})

describe('sessione guidata', () => {
  const set = (id: string, ex: string, extra = {}) => ({ id, exerciseId: ex, reps: 8, kg: 60, done: false, ...extra })
  const tpl = { id: 't', name: 'Scheda A', order: 0, updatedAt: 0, exercises: [
    { id: 'te1', exerciseId: 'panca', sets: 2, reps: '8', kg: 60, restSec: 120 },
    { id: 'te2', exerciseId: 'lat', sets: 1, reps: '10', kg: 50, restSec: 90 },
  ] }
  it('finds the running set and the next one in exercise order', () => {
    const s = { sets: [set('1', 'panca', { done: true }), set('2', 'lat'), set('3', 'panca')] }
    expect(nextSet(s)?.id).toBe('3') // panca comes first
    expect(runningSet(s)).toBeNull()
    expect(runningSet({ sets: [set('1', 'panca', { startAt: 'x' })] })?.id).toBe('1')
    expect(setPosition(s, '3')).toMatchObject({ n: 2, of: 2 })
    expect(nextSet({ sets: [set('1', 'panca', { done: true })] })).toBeNull()
  })
  it('stays on the exercise you started, even if it is not the first', () => {
    const plan = [set('p1', 'panca'), set('p2', 'panca'), set('l1', 'lat'), set('l2', 'lat'), set('s1', 'squat')]
    expect(nextSet({ sets: plan })?.id).toBe('p1')
    // started lat first: after its first set, the second set of lat
    const afterLat = plan.map((x) => (x.id === 'l1' ? { ...x, done: true, at: '2026-12-19T10:00:00Z' } : x))
    expect(nextSet({ sets: afterLat })?.id).toBe('l2')
    // while a lat set is running, the next one is still lat
    expect(nextSet({ sets: plan.map((x) => (x.id === 'l1' ? { ...x, startAt: 'x' } : x)) })?.id).toBe('l2')
    // lat finished: the exercise after it (squat), then back to panca
    const latDone = afterLat.map((x) => (x.id === 'l2' ? { ...x, done: true, at: '2026-12-19T10:05:00Z' } : x))
    expect(nextSet({ sets: latDone })?.id).toBe('s1')
    const squatDone = latDone.map((x) => (x.id === 's1' ? { ...x, done: true, at: '2026-12-19T10:10:00Z' } : x))
    expect(nextSet({ sets: squatDone })?.id).toBe('p1')
  })
  it('rest: session override, then card, then standard', () => {
    expect(restFor({ ex: [{ exerciseId: 'panca', restSec: 150 }] }, 'panca', tpl, 90)).toBe(150)
    expect(restFor({}, 'panca', tpl, 90)).toBe(120)
    expect(restFor({}, 'squat', tpl, 75)).toBe(75)
  })
  it('builds a card from a free session and detects changes', () => {
    let n = 0
    const s = { sets: [set('1', 'squat', { done: true, reps: 10, kg: 80 }), set('2', 'squat', { done: true, reps: 10, kg: 85 }), set('3', 'squat', { reps: 8 })], ex: [{ exerciseId: 'squat', notes: 'scarpe piatte' }] }
    const ex = templateExercisesFrom(s, null, 90, () => 'id' + n++)
    expect(ex).toEqual([{ id: 'id0', exerciseId: 'squat', sets: 3, reps: '10', kg: 85, restSec: 90, notes: 'scarpe piatte' }])
    const same = { sets: [set('1', 'panca'), set('2', 'panca'), set('3', 'lat')] }
    expect(differsFromTemplate(same, tpl, 90)).toBe(false)
    expect(differsFromTemplate({ sets: [...same.sets, set('4', 'lat')] }, tpl, 90)).toBe(true)
    expect(differsFromTemplate({ ...same, ex: [{ exerciseId: 'lat', restSec: 60 }] }, tpl, 90)).toBe(true)
    expect(nextTemplateName(['Scheda A', 'Scheda B'])).toBe('Scheda C')
    // every set now has a duration: only real timed exercises become "N min"
    const withSec = { sets: [set('1', 'squat', { done: true, reps: 10, kg: 80, sec: 40 }), set('2', 'tapis', { done: true, reps: null, kg: null, sec: 900 })] }
    const ex2 = templateExercisesFrom(withSec, null, 90, () => 'x', (id) => id === 'tapis')
    expect(ex2.map((e) => e.reps)).toEqual(['10', '15 min'])
  })
})

describe('warm-up', () => {
  it('ramps 50% and 75% on real loads, rounded to the plate step', async () => {
    const { warmupSets } = await import('./logic')
    expect(warmupSets(60)).toEqual([{ kg: 30, reps: 10 }, { kg: 45, reps: 5 }])
    expect(warmupSets(81, 2.5)).toEqual([{ kg: 40, reps: 10 }, { kg: 60, reps: 5 }])
    expect(warmupSets(12)).toEqual([])
    expect(warmupSets(null)).toEqual([])
  })
  it('warm-up sets do not count in volume', async () => {
    const { volume } = await import('./logic')
    expect(volume([{ id: 'a', exerciseId: 'x', reps: 10, kg: 30, done: true, warmup: true }, { id: 'b', exerciseId: 'x', reps: 8, kg: 60, done: true }])).toBe(480)
  })
})
