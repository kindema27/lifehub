import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { carryOver } from './logic'
import type { Task, WorkLog } from './types'

export const useTasks = () => useLiveQuery(async () => alive(await db.tasks.toArray()), []) ?? []
export const useWorkLogs = () => useLiveQuery(async () => alive(await db.workLogs.orderBy('date').reverse().toArray()), []) ?? []

export async function runCarryOver() {
  const moved = carryOver(alive(await db.tasks.toArray()), dateKey())
  const now = Date.now()
  if (moved.length) await db.tasks.bulkPut(moved.map((t) => ({ ...t, updatedAt: now })))
  return moved.length
}

export async function addTask(p: Partial<Task> & { title: string }) {
  const t: Task = {
    id: newId(), day: dateKey(), priority: 2, tag: '', done: false, subtasks: [], postponed: 0, due: null, time: null,
    ...p, updatedAt: Date.now(),
  }
  await db.tasks.put(t)
  return t
}

export async function updateTask(id: string, patch: Partial<Task>) {
  await db.tasks.update(id, { ...patch, updatedAt: Date.now() })
}

export async function toggleTask(t: Task) {
  await updateTask(t.id, { done: !t.done, doneAt: !t.done ? new Date().toISOString() : null })
}

export async function deleteTask(id: string) {
  const now = Date.now()
  await db.tasks.update(id, { deletedAt: now, updatedAt: now })
}

export async function addSubtask(t: Task, title: string) {
  await updateTask(t.id, { subtasks: [...t.subtasks, { id: newId(), title, done: false }] })
}

export async function toggleSubtask(t: Task, sid: string) {
  await updateTask(t.id, { subtasks: t.subtasks.map((s) => (s.id === sid ? { ...s, done: !s.done } : s)) })
}

export async function removeSubtask(t: Task, sid: string) {
  await updateTask(t.id, { subtasks: t.subtasks.filter((s) => s.id !== sid) })
}

export async function addLog(text: string, tag: string, date = dateKey()) {
  const l: WorkLog = { id: newId(), date, text, tag, updatedAt: Date.now() }
  await db.workLogs.put(l)
}

export async function deleteLog(id: string) {
  const now = Date.now()
  await db.workLogs.update(id, { deletedAt: now, updatedAt: now })
}
