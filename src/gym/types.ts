import type { Base } from '../db'

export type ExerciseKind = 'pesi' | 'corpo libero' | 'cardio'

export interface Exercise extends Base {
  name: string
  muscle: string
  kind: ExerciseKind
  equipment?: string
  notes?: string
}

export interface TemplateExercise {
  id: string
  exerciseId: string
  sets: number
  reps: string // "10", "8-10", "30s"
  kg: number | null
  restSec: number
  notes?: string
  /** add the warm-up sets before this exercise */
  warmup?: boolean
}

/** A training card ("scheda"), e.g. A / B / C */
export interface WorkoutTemplate extends Base {
  name: string
  order: number
  exercises: TemplateExercise[]
  archived?: boolean
}

export interface SetLog {
  id: string
  exerciseId: string
  reps: number | null
  kg: number | null
  done: boolean
  startAt?: string | null // when the set was started
  at?: string | null // when the set was completed
  sec?: number | null // duration, for timed exercises (cardio, plank…)
  warmup?: boolean // warm-up set: not counted in progress, volume or suggestions
}

/** Per-session settings of an exercise. */
export interface SessionExercise {
  exerciseId: string
  notes?: string
  restSec?: number | null // overrides the card / standard rest
}

export interface WorkoutSession extends Base {
  date: string // YYYY-MM-DD
  startAt: string
  endAt?: string | null
  templateId?: string | null
  sets: SetLog[]
  source: 'app' | 'watch'
  kind: string // "Scheda A", "Corsa", ...
  sport?: string // "Palestra" (default), "Corsa", "Calcetto"…
  ex?: SessionExercise[]
  restUntil?: number | null // ms: rest countdown in progress
  restLen?: number | null // seconds of the current rest (for the progress bar)
  durationMin?: number
  notes?: string
  externalId?: string
}

/** Daily data from the watch (Health Connect). id = YYYY-MM-DD */
export interface HealthDay extends Base {
  steps?: number
  sleepMin?: number
  sleepStart?: string
  sleepEnd?: string
}
