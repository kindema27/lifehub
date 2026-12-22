import { useEffect, useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { useSetting } from '../settings'
import { schedule } from './schedule'
import type { Meeting, Task, WorkLog } from './types'

export const useTasks = () => useLiveQuery(async () => alive(await db.tasks.toArray()), []) ?? []
export const useMeetings = () => useLiveQuery(async () => alive(await db.meetings.toArray()), []) ?? []
export const useWorkLogs = () => useLiveQuery(async () => alive(await db.workLogs.orderBy('date').reverse().toArray()), []) ?? []

/** Live plan: recomputed when tasks, meetings or hours change, and every 5 minutes. */
export function usePlan() {
  const tasks = useTasks()
  const meetings = useMeetings()
  const work = useSetting('work')
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 5 * 60_000)
    return () => clearInterval(t)
  }, [])
  const plan = useMemo(() => schedule(tasks, meetings, work, new Date()), [tasks, meetings, work, tick])
  return { tasks, meetings, work, ...plan }
}

export async function addTask(p: Partial<Task> & { title: string }) {
  const t: Task = {
    id: newId(), priority: 2, tag: '', done: false, subtasks: [], due: null, estimateH: 1, doneH: 0, notBefore: null,
    createdAt: Date.now(), ...p, updatedAt: Date.now(),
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

/** Add worked hours; when they reach the estimate the task is not closed automatically (you decide). */
export async function logHours(t: Task, hours: number) {
  await updateTask(t.id, { doneH: Math.max(0, Math.round(((t.doneH ?? 0) + hours) * 4) / 4) })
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

export async function saveMeeting(m: Omit<Meeting, 'id' | 'updatedAt'> & { id?: string }) {
  await db.meetings.put({ ...m, id: m.id ?? newId(), updatedAt: Date.now() } as Meeting)
}
export async function deleteMeeting(id: string) {
  const now = Date.now()
  await db.meetings.update(id, { deletedAt: now, updatedAt: now })
}

export async function addLog(text: string, tag: string, date = dateKey(), extra: { min?: number; taskId?: string | null } = {}) {
  const l: WorkLog = { id: newId(), date, text, tag, updatedAt: Date.now(), ...extra }
  await db.workLogs.put(l)
}
export async function deleteLog(id: string) {
  const now = Date.now()
  await db.workLogs.update(id, { deletedAt: now, updatedAt: now })
}
