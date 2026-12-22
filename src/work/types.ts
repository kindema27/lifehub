import type { Base } from '../db'

export interface Subtask {
  id: string
  title: string
  done: boolean
}

export interface Task extends Base {
  title: string
  due?: string | null // deadline (YYYY-MM-DD), end of that working day
  estimateH?: number // hours needed in total
  doneH?: number // hours already worked
  notBefore?: string | null // don't plan before this date
  priority: 1 | 2 | 3 // 1 = alta
  createdAt?: number // when it was added: earlier tasks go first at equal deadline and priority
  tag: string // cliente/progetto, nome generico
  done: boolean
  doneAt?: string | null
  subtasks: Subtask[]
  // legacy (v0.4): manual day planning, no longer used for planning
  day?: string | null
  postponed?: number
  time?: string | null
}

/** Fixed commitment (meeting, call): blocks the calendar. */
export interface Meeting extends Base {
  title: string
  date: string // first occurrence
  start: string // HH:MM
  minutes: number
  weekly: boolean // repeats every week on the same weekday
  tag?: string
}

export interface WorkLog extends Base {
  date: string
  text: string
  tag: string
  /** minutes of focus, when the line comes from the focus timer */
  min?: number
  taskId?: string | null
}
