import type { Base } from '../db'

/** A personal to-do, unrelated to work: just a title and, optionally, a day. */
export interface Todo extends Base {
  title: string
  date: string | null // YYYY-MM-DD, null = "quando capita"
  done: boolean
  doneAt?: string | null
  createdAt: number
}
