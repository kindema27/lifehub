import type { Base } from '../db'

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface Task extends Base {
  title: string
  day: string | null // planned day, null = da pianificare
  due?: string | null // deadline
  priority: 1 | 2 | 3 // 1 = alta
  tag: string // cliente/progetto, nome generico
  done: boolean
  doneAt?: string | null
  subtasks: Subtask[]
  postponed: number
  time?: string | null // HH:MM, for a reminder
}

export interface WorkLog extends Base {
  date: string
  text: string
  tag: string
}
