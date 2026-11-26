import type { Base } from '../db'

export interface RelaxLog extends Base {
  date: string // YYYY-MM-DD
  at: string // ISO
  kind: string // exercise or game key
  minutes: number
  pathDay?: number // step of the breathing path, when part of it
}
