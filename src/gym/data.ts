import { useLiveQuery } from 'dexie-react-hooks'
import { LocalNotifications } from '@capacitor/local-notifications'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { isNative } from '../lib/notify'
import { setDayMeta } from '../data'
import { getSetting } from '../settings'
import { DEFAULT_SPORT, SPORTS, lastSetsFor, repsTarget, suggestLoad } from './logic'
import type { Exercise, SetLog, WorkoutSession, WorkoutTemplate } from './types'

const DEFAULT_EXERCISES: [string, string, Exercise['kind']][] = [
  ['Panca piana', 'Petto', 'pesi'], ['Panca inclinata con manubri', 'Petto', 'pesi'], ['Croci ai cavi', 'Petto', 'pesi'], ['Piegamenti', 'Petto', 'corpo libero'],
  ['Lat machine', 'Dorso', 'pesi'], ['Rematore con bilanciere', 'Dorso', 'pesi'], ['Pulley basso', 'Dorso', 'pesi'], ['Trazioni', 'Dorso', 'corpo libero'],
  ['Squat', 'Gambe', 'pesi'], ['Leg press', 'Gambe', 'pesi'], ['Affondi', 'Gambe', 'pesi'], ['Leg curl', 'Gambe', 'pesi'], ['Leg extension', 'Gambe', 'pesi'],
  ['Stacco rumeno', 'Gambe', 'pesi'], ['Hip thrust', 'Glutei', 'pesi'], ['Calf raise', 'Polpacci', 'pesi'],
  ['Military press', 'Spalle', 'pesi'], ['Alzate laterali', 'Spalle', 'pesi'], ['Face pull', 'Spalle', 'pesi'],
  ['Curl con bilanciere', 'Bicipiti', 'pesi'], ['Curl con manubri', 'Bicipiti', 'pesi'], ['French press', 'Tricipiti', 'pesi'], ['Pushdown ai cavi', 'Tricipiti', 'pesi'], ['Dip', 'Tricipiti', 'corpo libero'],
  ['Plank', 'Addome', 'corpo libero'], ['Crunch', 'Addome', 'corpo libero'],
  ['Tapis roulant', 'Cardio', 'cardio'], ['Cyclette', 'Cardio', 'cardio'], ['Ellittica', 'Cardio', 'cardio'], ['Vogatore', 'Cardio', 'cardio'],
]

export async function ensureExercises() {
  if ((await db.exercises.count()) > 0) return
  const now = Date.now()
  await db.exercises.bulkPut(DEFAULT_EXERCISES.map(([name, muscle, kind]) => ({ id: newId(), name, muscle, kind, updatedAt: now })))
}

export const useExercises = () =>
  useLiveQuery(async () => alive(await db.exercises.toArray()).sort((a, b) => a.muscle.localeCompare(b.muscle) || a.name.localeCompare(b.name, 'it')), []) ?? []

export const useTemplates = () =>
  useLiveQuery(async () => alive(await db.templates.toArray()).filter((t) => !t.archived).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)), []) ?? []

export const useSessions = () =>
  useLiveQuery(async () => alive(await db.sessions.orderBy('startAt').reverse().toArray()), []) ?? []

export const useSession = (id: string) => useLiveQuery(() => db.sessions.get(id), [id])

export async function saveExercise(e: Omit<Exercise, 'id' | 'updatedAt'> & { id?: string }) {
  await db.exercises.put({ ...e, id: e.id ?? newId(), updatedAt: Date.now() } as Exercise)
}

export async function saveTemplate(t: WorkoutTemplate) {
  await db.templates.put({ ...t, updatedAt: Date.now() })
}

export async function deleteTemplate(id: string) {
  const now = Date.now()
  await db.templates.update(id, { deletedAt: now, updatedAt: now })
}

export function newTemplate(name: string, order: number): WorkoutTemplate {
  return { id: newId(), name, order, exercises: [], updatedAt: Date.now() }
}

/** Start a session from a card, pre-filling loads with the progression rule. */
export async function startSession(templateId: string | null, sport: string = DEFAULT_SPORT): Promise<string> {
  const gym = await getSetting('gym')
  const history = alive(await db.sessions.toArray())
  const tpl = templateId ? await db.templates.get(templateId) : null
  const sets: SetLog[] = []
  for (const te of tpl?.exercises ?? []) {
    const sug = suggestLoad(te, lastSetsFor(te.exerciseId, history), gym.incrementKg)
    const target = repsTarget(te.reps)
    for (let i = 0; i < te.sets; i++) sets.push({ id: newId(), exerciseId: te.exerciseId, reps: target?.max ?? null, kg: sug.kg, done: false })
  }
  const now = new Date()
  const s: WorkoutSession = {
    id: newId(),
    date: dateKey(now),
    startAt: now.toISOString(),
    endAt: null,
    templateId,
    sets,
    source: 'app',
    kind: tpl?.name ?? (sport === DEFAULT_SPORT ? 'Allenamento libero' : sport),
    sport,
    updatedAt: Date.now(),
  }
  await db.sessions.put(s)
  return s.id
}

export async function patchSession(id: string, fn: (s: WorkoutSession) => WorkoutSession) {
  const s = await db.sessions.get(id)
  if (!s) return
  await db.sessions.put({ ...fn(s), updatedAt: Date.now() })
}

export const updateSet = (id: string, setId: string, patch: Partial<SetLog>) =>
  patchSession(id, (s) => ({ ...s, sets: s.sets.map((x) => (x.id === setId ? { ...x, ...patch } : x)) }))

export const addSet = (id: string, exerciseId: string) =>
  patchSession(id, (s) => {
    const last = [...s.sets].reverse().find((x) => x.exerciseId === exerciseId)
    const idx = s.sets.lastIndexOf(last!)
    const set: SetLog = { id: newId(), exerciseId, reps: last?.reps ?? null, kg: last?.kg ?? null, done: false }
    const sets = [...s.sets]
    sets.splice(idx >= 0 ? idx + 1 : sets.length, 0, set)
    return { ...s, sets }
  })

export const removeSet = (id: string, setId: string) => patchSession(id, (s) => ({ ...s, sets: s.sets.filter((x) => x.id !== setId) }))

/** Recompute today's training minutes for the water goal (H2O-05) from sessions of that day. */
export async function syncTrainingMinutes(date: string) {
  const day = alive(await db.sessions.where('date').equals(date).toArray())
  const minutes = day.reduce((m, s) => m + (s.durationMin ?? 0), 0)
  await setDayMeta({ trainingMin: Math.round(minutes) }, date)
}

export async function finishSession(id: string) {
  const s = await db.sessions.get(id)
  if (!s) return
  const end = new Date()
  const durationMin = Math.max(1, Math.round((end.getTime() - Date.parse(s.startAt)) / 60000))
  await db.sessions.put({ ...s, endAt: end.toISOString(), durationMin, sets: s.sets.filter((x) => x.done || x.reps != null || x.sec != null), updatedAt: Date.now() })
  await cancelRest()
  await syncTrainingMinutes(s.date)
}

export async function deleteSession(id: string) {
  const s = await db.sessions.get(id)
  const now = Date.now()
  await db.sessions.update(id, { deletedAt: now, updatedAt: now })
  if (s) await syncTrainingMinutes(s.date)
}

/** An activity already done. `end` defaults to now when the date is today (else 19:00). */
export async function addManualSession(date: string, kind: string, durationMin: number, end?: Date) {
  const e = end ?? (date === dateKey() ? new Date() : new Date(date + 'T19:00:00'))
  const start = new Date(e.getTime() - durationMin * 60000)
  const sport = (SPORTS as readonly string[]).includes(kind) ? kind : DEFAULT_SPORT
  await db.sessions.put({ id: newId(), date, startAt: start.toISOString(), endAt: e.toISOString(), sets: [], source: 'app', kind, sport, durationMin, updatedAt: Date.now() })
  await syncTrainingMinutes(date)
}

/** Edit start / end of a session (HH:MM on the session's day); duration follows. */
export async function setSessionTimes(id: string, patch: { start?: string; end?: string | null }) {
  const s = await db.sessions.get(id)
  if (!s) return
  const toIso = (hm: string) => new Date(`${s.date}T${hm}:00`).toISOString()
  const startAt = patch.start ? toIso(patch.start) : s.startAt
  let endAt = patch.end === undefined ? s.endAt ?? null : patch.end ? toIso(patch.end) : null
  if (endAt && endAt < startAt) endAt = new Date(Date.parse(endAt) + 86_400_000).toISOString() // past midnight
  const durationMin = endAt ? Math.max(1, Math.round((Date.parse(endAt) - Date.parse(startAt)) / 60000)) : s.durationMin
  await db.sessions.put({ ...s, startAt, endAt, durationMin, updatedAt: Date.now() })
  await syncTrainingMinutes(s.date)
}

// ---------- rest timer ----------

const REST_ID = 2000
export async function scheduleRest(seconds: number) {
  if (!isNative()) return
  await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] })
  await LocalNotifications.schedule({
    notifications: [{ id: REST_ID, title: 'Recupero finito', body: 'Prossima serie!', schedule: { at: new Date(Date.now() + seconds * 1000), allowWhileIdle: true }, channelId: 'promemoria' }],
  })
}
export async function cancelRest() {
  if (isNative()) await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] })
}
