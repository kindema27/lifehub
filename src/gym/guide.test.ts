import { describe, expect, it } from 'vitest'
import { GYM_ANIM } from '../anim/gym'
import { MOBILITY_ANIM } from '../anim/mobility'
import { poseAt, solve } from '../anim/figure'
import { EXERCISES } from '../mobility/routines'
import { GUIDES, guideFor } from './guide'

describe('guida esercizi', () => {
  it('every exercise has steps, a tip and its animation', () => {
    expect(GUIDES.length).toBeGreaterThanOrEqual(80)
    expect(new Set(GUIDES.map((g) => g.key)).size).toBe(GUIDES.length)
    expect(new Set(GUIDES.map((g) => g.name.toLowerCase())).size).toBe(GUIDES.length)
    for (const g of GUIDES) {
      expect(g.how.length, g.key).toBeGreaterThanOrEqual(2)
      expect(g.tip.length, g.key).toBeGreaterThan(5)
      expect(GYM_ANIM[g.key], g.key).toBeTruthy()
    }
    for (const k of Object.keys(GYM_ANIM)) expect(GUIDES.some((g) => g.key === k), k).toBe(true)
  })

  it('finds the guide from the names already in the library', () => {
    for (const n of ['Panca piana', 'Dip', 'Pushdown ai cavi', 'Tapis roulant', 'bench press', 'Flessioni', 'Lat Machine'])
      expect(guideFor(n), n).toBeTruthy()
    expect(guideFor('Esercizio inventato')).toBeUndefined()
  })

  it('every mobility exercise has an animation, and poses are finite numbers', () => {
    for (const e of EXERCISES) expect(MOBILITY_ANIM[e.id], e.id).toBeTruthy()
    for (const [k, a] of Object.entries({ ...GYM_ANIM, ...MOBILITY_ANIM }))
      for (const ms of [0, 333, 1234, 5000]) {
        const j = solve(poseAt(a, ms), a.view ?? 'side')
        for (const p of [j.head, j.ha1, j.an1, j.an2]) {
          expect(Number.isFinite(p[0]) && Number.isFinite(p[1]), k).toBe(true)
          expect(p[1], `${k} below the floor`).toBeLessThan(260)
        }
      }
  })
})
