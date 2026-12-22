// Mobility breaks: history, today's slots and the reminders every N hours.
import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { isNative } from '../lib/notify'
import { LifeHub } from '../native/plugin'
import { isShown } from '../sections'
import { getSetting } from '../settings'
import { routineMinutes, slotsOfDay, slotStates, suggestRoutine, windowOf } from './logic'
import { ROUTINE_BY_ID } from './routines'
import type { MobilityBreak } from './types'

const DAY = 86_400_000
const BASE_ID = 3600 // deadlines use 3000-3099
const MAX = 40
const minOf = (ms: number) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes() }

export const useBreaks = (days = 14) =>
  useLiveQuery(async () => {
    const from = dateKey(new Date(Date.now() - (days - 1) * DAY))
    return alive(await db.mobility.where('date').aboveOrEqual(from).toArray()).sort((a, b) => a.at - b.at)
  }, [days]) ?? []

export async function addBreak(routineId: string, seconds: number, completed: boolean, at = new Date()) {
  const b: MobilityBreak = { id: newId(), date: dateKey(at), at: at.getTime(), routineId, seconds, completed, updatedAt: Date.now(), deletedAt: null }
  await db.mobility.put(b)
  await refreshMobilityReminders().catch(() => undefined)
  return b
}

export async function deleteBreak(id: string) {
  await db.mobility.update(id, { deletedAt: Date.now(), updatedAt: Date.now() })
  await refreshMobilityReminders().catch(() => undefined)
}

let webTimers: number[] = []

/** Reminders for the next three days, skipping the breaks already done. */
export async function refreshMobilityReminders(now = new Date()) {
  const [s, work, sections] = await Promise.all([getSetting('mobility'), getSetting('work'), getSetting('sections')])
  webTimers.forEach((t) => clearTimeout(t))
  webTimers = []
  const on = s.on && isShown(sections.hidden, 'allenamento')
  const w = windowOf(s, work)
  const recent = alive(await db.mobility.where('date').aboveOrEqual(dateKey(new Date(now.getTime() - DAY))).toArray())
  const items: { id: number; at: number; title: string; body: string; ref: string }[] = []
  if (on) {
    for (let d = 0; d < 3 && items.length < MAX; d++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d)
      const key = dateKey(day)
      const slots = slotsOfDay(day.getDay(), w, s.every)
      const doneMin = recent.filter((b) => b.date === key).map((b) => minOf(b.at))
      const states = slotStates(slots, doneMin, d === 0 ? now.getHours() * 60 + now.getMinutes() : -1, s.every)
      slots.forEach((t, i) => {
        const at = day.getTime() + t * 60_000
        if (at <= now.getTime() || states[i] === 'fatta' || items.length >= MAX) return
        const r = suggestRoutine(recent)
        const hours = s.every % 60 === 0 ? `${s.every / 60} ${s.every === 60 ? 'ora' : 'ore'}` : `${s.every} minuti`
        items.push({ id: BASE_ID + items.length, at, ref: r.id, title: 'Pausa mobilità', body: `Sei seduto da circa ${hours}: ${routineMinutes(r)} minuti di «${r.name}». Tocca per iniziare.` })
      })
    }
  }
  if (isNative()) {
    await LifeHub.schedule({ group: 'mobility', items: items.map((i) => ({ ...i, type: 'mobility', route: `allenamento/mobilita/${i.ref}` })) }).catch(() => undefined)
    return items
  }
  // web: only while the app is open
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted')
    for (const i of items) {
      const delay = i.at - Date.now()
      if (delay > 0 && delay < 2 ** 31 - 1) webTimers.push(window.setTimeout(() => new Notification(i.title, { body: i.body }), delay))
    }
  return items
}

export const routineName = (id: string) => ROUTINE_BY_ID.get(id)?.name ?? 'Pausa'
