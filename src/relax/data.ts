import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import type { RelaxLog } from './types'

export const useRelaxLogs = () => useLiveQuery(async () => alive(await db.relaxLogs.orderBy('date').reverse().toArray()), []) ?? []

export async function logRelax(kind: string, minutes: number, pathDay?: number) {
  if (minutes <= 0) return
  const l: RelaxLog = { id: newId(), date: dateKey(), at: new Date().toISOString(), kind, minutes: Math.round(minutes * 10) / 10, pathDay, updatedAt: Date.now() }
  await db.relaxLogs.put(l)
}
