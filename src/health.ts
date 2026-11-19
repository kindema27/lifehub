// Google Watch data through Health Connect (Android): steps, workouts, sleep.
// The watch syncs to Health Connect through the Fitbit / Pixel Watch app; we read from there.
import { useLiveQuery } from 'dexie-react-hooks'
import { Health, type HealthDataType } from '@capgo/capacitor-health'
import { alive, db, newId } from './db'
import { dateKey } from './lib/calc'
import { isNative } from './lib/notify'
import { getSetting, setSetting } from './settings'
import { syncTrainingMinutes } from './gym/data'

const READ: HealthDataType[] = ['steps', 'sleep', 'workouts']

export async function healthAvailable(): Promise<{ ok: boolean; reason?: string }> {
  if (!isNative()) return { ok: false, reason: 'Disponibile solo nell’app Android.' }
  try {
    const r = await Health.isAvailable()
    return { ok: r.available, reason: r.available ? undefined : r.reason ?? 'Health Connect non è installato o non è aggiornato.' }
  } catch (e) {
    return { ok: false, reason: (e as Error).message }
  }
}

export async function connectHealth(): Promise<boolean> {
  const av = await healthAvailable()
  if (!av.ok) throw new Error(av.reason)
  const st = await Health.requestAuthorization({ read: READ })
  const ok = st.readAuthorized.length > 0
  await setSetting('health', { connected: ok })
  if (ok) await syncHealth(14)
  return ok
}

const WORKOUT_LABEL: Record<string, string> = {
  running: 'Corsa', runningTreadmill: 'Tapis roulant', walking: 'Camminata', cycling: 'Bici', bikingStationary: 'Cyclette',
  strengthTraining: 'Pesi', traditionalStrengthTraining: 'Pesi', functionalStrengthTraining: 'Funzionale', weightlifting: 'Pesi',
  soccer: 'Calcio', swimming: 'Nuoto', swimmingPool: 'Nuoto', hiking: 'Escursione', yoga: 'Yoga', highIntensityIntervalTraining: 'HIIT',
  elliptical: 'Ellittica', rowingMachine: 'Vogatore', other: 'Attività',
}

/** Import the last `days` days: steps per day, sleep per night, workouts as sessions. */
export async function syncHealth(days = 3) {
  if (!isNative()) return
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - days)
  start.setHours(0, 0, 0, 0)
  const now = Date.now()

  // steps per day
  try {
    const agg = await Health.queryAggregated({ dataType: 'steps', startDate: start.toISOString(), endDate: end.toISOString(), bucket: 'day', aggregation: 'sum' })
    for (const b of agg.samples) {
      const id = dateKey(new Date(b.startDate))
      const cur = await db.healthDays.get(id)
      await db.healthDays.put({ ...(cur ?? { id }), id, steps: Math.round(b.value), updatedAt: now })
    }
  } catch { /* permission not granted for steps */ }

  // sleep: sum asleep minutes per wake-up day
  try {
    const sl = await Health.readSamples({ dataType: 'sleep', startDate: new Date(start.getTime() - 86_400_000).toISOString(), endDate: end.toISOString(), limit: 500 })
    const perDay = new Map<string, { min: number; start: string; end: string }>()
    for (const s of sl.samples) {
      if (s.sleepState === 'awake' || s.sleepState === 'inBed') continue
      const day = dateKey(new Date(s.endDate))
      const mins = s.stages?.length
        ? s.stages.filter((x) => x.stage !== 'awake' && x.stage !== 'inBed').reduce((m, x) => m + x.durationMinutes, 0)
        : (Date.parse(s.endDate) - Date.parse(s.startDate)) / 60000
      const e = perDay.get(day) ?? { min: 0, start: s.startDate, end: s.endDate }
      e.min += mins
      if (s.startDate < e.start) e.start = s.startDate
      if (s.endDate > e.end) e.end = s.endDate
      perDay.set(day, e)
    }
    for (const [id, v] of perDay) {
      const cur = await db.healthDays.get(id)
      await db.healthDays.put({ ...(cur ?? { id }), id, sleepMin: Math.round(v.min), sleepStart: v.start, sleepEnd: v.end, updatedAt: now })
    }
  } catch { /* no sleep permission */ }

  // workouts -> sessions (dedup by external id)
  try {
    const w = await Health.queryWorkouts({ startDate: start.toISOString(), endDate: end.toISOString(), limit: 100 })
    const touched = new Set<string>()
    for (const wk of w.workouts) {
      const ext = `hc-${wk.startDate}-${wk.workoutType}`
      const existing = alive(await db.sessions.toArray()).find((s) => s.externalId === ext)
      const date = dateKey(new Date(wk.startDate))
      const durationMin = Math.round(wk.duration ? wk.duration / 60 : (Date.parse(wk.endDate) - Date.parse(wk.startDate)) / 60000)
      // skip watch workouts that overlap a session recorded in the app (same gym visit)
      const overlap = alive(await db.sessions.where('date').equals(date).toArray()).some(
        (s) => s.source === 'app' && s.endAt && Date.parse(s.startAt) < Date.parse(wk.endDate) && Date.parse(s.endAt) > Date.parse(wk.startDate),
      )
      if (existing || overlap) continue
      await db.sessions.put({
        id: newId(), date, startAt: wk.startDate, endAt: wk.endDate, sets: [], source: 'watch',
        kind: WORKOUT_LABEL[wk.workoutType] ?? 'Attività', durationMin, externalId: ext, updatedAt: now,
      })
      touched.add(date)
    }
    for (const d of touched) await syncTrainingMinutes(d)
  } catch { /* no exercise permission */ }

  await setSetting('health', { lastSync: now })
}

export async function syncHealthIfConnected() {
  const h = await getSetting('health')
  if (h.connected && Date.now() - h.lastSync > 15 * 60_000) await syncHealth(3)
}

export function useHealthToday() {
  return useLiveQuery(() => db.healthDays.get(dateKey()), [])
}
