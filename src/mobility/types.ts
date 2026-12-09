import type { Base } from '../db'

/** A mobility break done (or marked done from the notification). */
export interface MobilityBreak extends Base {
  date: string // YYYY-MM-DD
  at: number // ms, when it ended
  routineId: string // '' when marked from the notification
  seconds: number
  completed: boolean
}

export type Area = 'Collo' | 'Spalle' | 'Petto' | 'Schiena' | 'Braccia' | 'Anche' | 'Gambe' | 'Circolazione'

export interface MobilityExercise {
  id: string
  name: string
  area: Area
  /** how to do it, 1–2 short sentences */
  how: string
  seconds: number
  /** done once per side: `seconds` each */
  sides?: boolean
  /** can be done sitting at the desk */
  seated?: boolean
}

export interface Routine {
  id: string
  name: string
  blurb: string
  exercises: string[]
}

export interface MobilitySettings {
  on: boolean
  /** minutes between breaks */
  every: number
  /** use the work hours set in Lavoro */
  useWork: boolean
  start: string
  end: string
  days: number[] // 0 = Sunday
  skipLunch: boolean
}
