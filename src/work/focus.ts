// Focus timer: a block of concentrated work on a task; at the end the minutes go to the diary and to the task's hours.
// The running timer lives on this phone (localStorage), the result in the synced data.
import { useSyncExternalStore } from 'react'
import { db } from '../db'
import { isNative } from '../lib/notify'
import { LifeHub } from '../native/plugin'
import { addLog, logHours } from './data'
import { dateKey } from '../lib/calc'

export interface Focus { taskId: string | null; label: string; tag: string; start: number; minutes: number }
const KEY = 'lifehub-focus'
const subs = new Set<() => void>()
let cache: string | null = null
const read = (): Focus | null => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Focus | null } catch { return null }
}
const raw = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export const useFocus = () => {
  const s = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => { const r = raw(); if (r !== cache) cache = r; return cache })
  return s ? (JSON.parse(s) as Focus) : null
}
const write = (f: Focus | null) => {
  try { if (f) localStorage.setItem(KEY, JSON.stringify(f)); else localStorage.removeItem(KEY) } catch { /* private mode */ }
  subs.forEach((x) => x())
}

const NOTIF_ID = 5500

export async function startFocus(f: Omit<Focus, 'start'>) {
  const focus = { ...f, start: Date.now() }
  write(focus)
  if (isNative())
    await LifeHub.schedule({ group: 'focus', items: [{ id: NOTIF_ID, at: focus.start + f.minutes * 60_000, title: 'Concentrazione finita', body: `${f.minutes} min su ${f.label}: tocca per segnarli`, type: 'plain', route: 'lavoro/calendario' }] }).catch(() => undefined)
}

/** Stop and record: minutes actually done (capped to the planned length), in the diary and on the task. */
export async function stopFocus(now = Date.now()): Promise<number> {
  const f = read()
  write(null)
  if (isNative()) await LifeHub.schedule({ group: 'focus', items: [] }).catch(() => undefined)
  if (!f) return 0
  const min = Math.min(f.minutes, Math.round((now - f.start) / 60_000))
  if (min < 1) return 0
  await addLog(`Concentrazione ${min} min${f.taskId ? `: ${f.label}` : f.label ? `: ${f.label}` : ''}`, f.tag, dateKey(new Date(f.start)), { min, taskId: f.taskId })
  if (f.taskId) {
    const t = await db.tasks.get(f.taskId)
    if (t && !t.deletedAt) await logHours(t, min / 60)
  }
  return min
}

export const cancelFocus = async () => {
  write(null)
  if (isNative()) await LifeHub.schedule({ group: 'focus', items: [] }).catch(() => undefined)
}
