import { describe, expect, it } from 'vitest'
import { matchExercise, parseCards, templateToText } from './share'
import type { Exercise } from './types'

const ex = (id: string, name: string): Exercise => ({ id, name, muscle: 'Petto', kind: 'pesi', updatedAt: 0 })
const LIST = [ex('panca', 'Panca piana con bilanciere'), ex('squat', 'Squat'), ex('lat', 'Lat machine')]

describe('sharing a card', () => {
  it('reads back what it writes', () => {
    const text = templateToText({ id: 't', name: 'Scheda A', order: 0, updatedAt: 0, exercises: [
      { id: '1', exerciseId: 'panca', sets: 4, reps: '8-10', kg: 62.5, restSec: 90, warmup: true },
      { id: '2', exerciseId: 'squat', sets: 3, reps: '10', kg: null, restSec: 120 },
    ] }, LIST)
    expect(text).toBe('Scheda A\n1. Panca piana con bilanciere — 4 × 8-10 · 62,5 kg · recupero 90 s · riscaldamento\n2. Squat — 3 × 10 · recupero 120 s')
    const [c] = parseCards(text)
    expect(c.name).toBe('Scheda A')
    expect(c.exercises).toEqual([
      { name: 'Panca piana con bilanciere', sets: 4, reps: '8-10', kg: 62.5, restSec: 90, warmup: true },
      { name: 'Squat', sets: 3, reps: '10', kg: null, restSec: 120, warmup: false },
    ])
  })
  it('reads a card written by hand, with two cards', () => {
    const cards = parseCards(`Giorno 1:
- Panca 4x10 60kg rec 1'30
- Lat machine 3x12
Giorno 2
Squat 5x5 80 kg recupero 2 min
Plank 3 x 30 sec`)
    expect(cards.map((c) => c.name)).toEqual(['Giorno 1', 'Giorno 2'])
    expect(cards[0].exercises[0]).toMatchObject({ name: 'Panca', sets: 4, reps: '10', kg: 60, restSec: 90 })
    expect(cards[1].exercises[0]).toMatchObject({ name: 'Squat', sets: 5, reps: '5', kg: 80, restSec: 120 })
    expect(cards[1].exercises[1]).toMatchObject({ name: 'Plank', sets: 3, reps: '30s' })
  })
  it('matches names loosely', () => {
    expect(matchExercise('panca piana', LIST)?.id).toBe('panca')
    expect(matchExercise('LAT MACHINE', LIST)?.id).toBe('lat')
    expect(matchExercise('Affondi', LIST)).toBeNull()
  })
})
