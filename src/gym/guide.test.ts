import { describe, expect, it } from 'vitest'
import ART from '../anim/art.json'
import { artKey, EXERCISES, ROUTINES } from '../mobility/routines'
import { GUIDES, guideFor } from './guide'

const arts = ART as Record<string, { n: number }>
const FILES = new Set(Object.keys(import.meta.glob('../../public/exercises/*.webp')).map((p) => p.split('/').pop()!.replace('.webp', '')))
const existsSync = (k: string) => FILES.has(k)
const file = (k: string) => k

describe('guida esercizi', () => {
  it('every gym exercise has steps, a tip and its illustration', () => {
    expect(GUIDES.length).toBeGreaterThanOrEqual(80)
    expect(new Set(GUIDES.map((g) => g.key)).size).toBe(GUIDES.length)
    expect(new Set(GUIDES.map((g) => g.name.toLowerCase())).size).toBe(GUIDES.length)
    for (const g of GUIDES) {
      expect(g.how.length, g.key).toBeGreaterThanOrEqual(2)
      expect(g.tip.length, g.key).toBeGreaterThan(5)
      expect(arts[g.key]?.n, g.key).toBeGreaterThanOrEqual(2)
      expect(existsSync(file(g.key)), g.key).toBe(true)
    }
  })

  it('every mobility exercise has its illustration and is used in a routine', () => {
    for (const e of EXERCISES) {
      expect(arts[artKey(e.id)]?.n, e.id).toBeGreaterThanOrEqual(2)
      expect(existsSync(file(artKey(e.id))), e.id).toBe(true)
      expect(ROUTINES.some((r) => r.exercises.includes(e.id)), e.id).toBe(true)
    }
  })

  it('finds the guide from the names already in the library', () => {
    for (const n of ['Panca piana', 'Dip', 'Pushdown ai cavi', 'Tapis roulant', 'bench press', 'Flessioni', 'Lat Machine'])
      expect(guideFor(n), n).toBeTruthy()
    expect(guideFor('Esercizio inventato')).toBeUndefined()
  })
})
