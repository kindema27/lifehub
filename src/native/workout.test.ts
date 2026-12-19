import { describe, expect, it } from 'vitest'
import { workoutState } from './workout'
import type { Exercise, WorkoutSession } from '../gym/types'

const ex = (id: string, name: string): Exercise => ({ id, name, muscle: 'Petto', kind: 'pesi', updatedAt: 0 } as Exercise)
const set = (id: string, exerciseId: string, extra: object = {}) => ({ id, exerciseId, reps: 10, kg: 60, done: false, ...extra })
const session = (sets: ReturnType<typeof set>[], extra: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: 's', date: '2026-12-19', startAt: '2026-12-19T17:00:00Z', sets, source: 'app', kind: 'Scheda A', updatedAt: 0, ...extra,
})
const exercises = [ex('panca', 'Panca piana'), ex('lat', 'Lat machine')]

describe('workout notification state', () => {
  it('running set, then the plan follows the exercise in progress', () => {
    const s = session([set('p1', 'panca'), set('p2', 'panca'), set('l1', 'lat', { startAt: '2026-12-19T17:10:00Z' }), set('l2', 'lat')])
    const st = workoutState(s, exercises, null, 90, Date.parse('2026-12-19T17:11:00Z'))
    expect(st.running?.label).toBe('Lat machine · serie 1 di 2 · 60 kg')
    expect(st.running?.since).toBe(Date.parse('2026-12-19T17:10:00Z'))
    expect(st.plan.map((x) => x.setId)).toEqual(['l2', 'p1', 'p2'])
    expect(st.plan[0].restSec).toBe(90)
    expect(st.restUntil).toBe(0)
  })
  it('rest in progress and nothing left', () => {
    const now = Date.parse('2026-12-19T17:20:00Z')
    const s = session([set('p1', 'panca', { done: true, at: '2026-12-19T17:19:00Z' }), set('p2', 'panca')], { restUntil: now + 30_000, ex: [{ exerciseId: 'panca', restSec: 120 }] })
    const st = workoutState(s, exercises, null, 90, now)
    expect(st.running).toBeNull()
    expect(st.restUntil).toBe(now + 30_000)
    expect(st.plan).toEqual([{ setId: 'p2', label: 'Panca piana · serie 2 di 2 · 60 kg', restSec: 120 }])
    const all = session([set('p1', 'panca', { done: true, at: '2026-12-19T17:19:00Z' })])
    expect(workoutState(all, exercises, null, 90, now).plan).toEqual([])
  })
})
