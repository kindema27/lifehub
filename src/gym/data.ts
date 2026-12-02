import { useLiveQuery } from 'dexie-react-hooks'
import { LocalNotifications } from '@capacitor/local-notifications'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { isNative } from '../lib/notify'
import { setDayMeta } from '../data'
import { getSetting } from '../settings'
import { DEFAULT_SPORT, SPORTS, isTimed, lastSetsFor, nextSet, repsTarget, restFor, suggestLoad, templateExercisesFrom } from './logic'
import type { Exercise, SessionExercise, SetLog, WorkoutSession, WorkoutTemplate } from './types'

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

export async function saveExercise(e: Omit<Exercise, 'id' | 'updatedAt'> & { id?: string }): Promise<string> {
  const id = e.id ?? newId()
  await db.exercises.put({ ...e, id, updatedAt: Date.now() } as Exercise)
  return id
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
    kind: tpl?.name ?? (sport === DEFAULT_SPORT ? 'Nuova scheda' : sport),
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
  await db.sessions.put({ ...s, endAt: end.toISOString(), durationMin, restUntil: null, sets: s.sets.filter((x) => x.done), updatedAt: Date.now() })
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

// ---------- guided session: start / end a set, rest ----------

/** Start a set: its own stopwatch starts, any rest in progress stops. */
export async function startSet(id: string, setId: string) {
  await cancelRest()
  await patchSession(id, (s) => ({
    ...s,
    restUntil: null,
    sets: s.sets.map((x) => (x.id === setId ? { ...x, startAt: new Date().toISOString() } : x.startAt && !x.done ? { ...x, startAt: null } : x)),
  }))
}

/** Finish a set: save its time, mark it done and start the rest (if something is left to do). Returns the rest in seconds. */
export async function endSet(id: string, setId: string): Promise<number> {
  const s = await db.sessions.get(id)
  if (!s) return 0
  const gym = await getSetting('gym')
  const tpl = s.templateId ? await db.templates.get(s.templateId) : null
  const now = new Date()
  const sets = s.sets.map((x) => {
    if (x.id !== setId) return x
    const start = x.startAt ? Date.parse(x.startAt) : null
    const sec = start ? Math.max(1, Math.round((now.getTime() - start) / 1000)) : x.sec ?? null
    return { ...x, done: true, at: now.toISOString(), sec }
  })
  const set = sets.find((x) => x.id === setId)!
  const more = nextSet({ sets }) != null
  const rest = more ? restFor(s, set.exerciseId, tpl, gym.defaultRestSec) : 0
  await db.sessions.put({ ...s, sets, restUntil: rest ? now.getTime() + rest * 1000 : null, restLen: rest || null, updatedAt: Date.now() })
  if (rest) await scheduleRest(rest)
  return rest
}

export async function addRest(id: string, sec: number) {
  const s = await db.sessions.get(id)
  if (!s?.restUntil) return
  const until = s.restUntil + sec * 1000
  await db.sessions.put({ ...s, restUntil: until, restLen: (s.restLen ?? 0) + sec, updatedAt: Date.now() })
  await scheduleRest(Math.max(1, Math.round((until - Date.now()) / 1000)))
}

export async function stopRest(id: string) {
  await cancelRest()
  await patchSession(id, (s) => ({ ...s, restUntil: null }))
}

/** Undo a finished set (or cancel a started one). */
export const resetSet = (id: string, setId: string) =>
  patchSession(id, (s) => ({ ...s, sets: s.sets.map((x) => (x.id === setId ? { ...x, done: false, at: null, startAt: null } : x)) }))

/** Weight typed in a set also goes to the following sets of the same exercise not done yet. */
export const setKg = (id: string, setId: string, kg: number | null) =>
  patchSession(id, (s) => {
    const i = s.sets.findIndex((x) => x.id === setId)
    const ex = s.sets[i]?.exerciseId
    return { ...s, sets: s.sets.map((x, j) => (j === i || (j > i && x.exerciseId === ex && !x.done) ? { ...x, kg } : x)) }
  })

export const setExerciseMeta = (id: string, exerciseId: string, patch: Partial<SessionExercise>) =>
  patchSession(id, (s) => {
    const ex = [...(s.ex ?? [])]
    const i = ex.findIndex((e) => e.exerciseId === exerciseId)
    if (i >= 0) ex[i] = { ...ex[i], ...patch }
    else ex.push({ exerciseId, ...patch })
    return { ...s, ex }
  })

/** Add an exercise to a session: 3 sets, with reps and weight of the last time. */
export async function addExercise(id: string, exerciseId: string, count = 3) {
  const history = alive(await db.sessions.toArray())
  const last = lastSetsFor(exerciseId, history, id)
  await patchSession(id, (s) => ({
    ...s,
    sets: [
      ...s.sets,
      ...Array.from({ length: Math.max(count, last.length ? Math.min(last.length, 6) : count) }, (_, i): SetLog => ({
        id: newId(), exerciseId, reps: last[i]?.reps ?? last[last.length - 1]?.reps ?? 10, kg: last[i]?.kg ?? last[last.length - 1]?.kg ?? null, done: false,
      })),
    ],
  }))
}

export const removeExercise = (id: string, exerciseId: string) =>
  patchSession(id, (s) => ({ ...s, sets: s.sets.filter((x) => x.exerciseId !== exerciseId), ex: (s.ex ?? []).filter((e) => e.exerciseId !== exerciseId) }))

/** Save the session's exercises as a new card (or update the card it came from). Returns the card id. */
export async function saveCardFromSession(id: string, mode: { newName: string } | 'update'): Promise<string | null> {
  const s = await db.sessions.get(id)
  if (!s) return null
  const gym = await getSetting('gym')
  const tpl = s.templateId ? await db.templates.get(s.templateId) : null
  const kinds = new Map((await db.exercises.toArray()).map((e) => [e.id, e.kind]))
  const timed = (exId: string) => isTimed(kinds.get(exId), tpl?.exercises.find((e) => e.exerciseId === exId)?.reps)
  if (mode === 'update') {
    if (!tpl) return null
    await db.templates.put({ ...tpl, exercises: templateExercisesFrom(s, tpl, gym.defaultRestSec, newId, timed), updatedAt: Date.now() })
    return tpl.id
  }
  const count = alive(await db.templates.toArray()).length
  const t: WorkoutTemplate = { id: newId(), name: mode.newName.trim() || 'Nuova scheda', order: count, exercises: templateExercisesFrom(s, tpl, gym.defaultRestSec, newId, timed), updatedAt: Date.now() }
  await db.templates.put(t)
  await db.sessions.put({ ...s, templateId: t.id, kind: s.templateId ? s.kind : t.name, updatedAt: Date.now() })
  return t.id
}

/** Reopen a workout finished today: the clock goes on from where it started, sets stay. */
export async function resumeSession(id: string): Promise<boolean> {
  const s = await db.sessions.get(id)
  if (!s || !s.endAt || s.date !== dateKey()) return false
  const other = alive(await db.sessions.toArray()).some((x) => x.id !== id && !x.endAt && x.source === 'app')
  if (other) return false
  await db.sessions.put({ ...s, endAt: null, durationMin: undefined, restUntil: null, updatedAt: Date.now() })
  await syncTrainingMinutes(s.date)
  return true
}
