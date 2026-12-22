// Fixed notification while a gym session is running (Android): live clock of the set, of the rest or of the
// whole session, and buttons to finish / start a set with the app closed. The native side (Workout.java)
// moves along `plan` on its own and queues what happened; applyWorkoutAction writes it in the database.
import { liveQuery } from 'dexie'
import { alive, db } from '../db'
import { endSet, addRest, startSet } from '../gym/data'
import { exerciseOrder, isTimed, nextSet, restFor, runningSet, setPosition, sportOf } from '../gym/logic'
import type { SetLog, WorkoutSession, WorkoutTemplate, Exercise } from '../gym/types'
import { isNative } from '../lib/notify'
import { getSetting } from '../settings'
import { LifeHub, type QuickAction, type WorkoutState, type WorkoutStep } from './plugin'

const kgText = (kg: number | null) => (kg ? ` · ${String(kg).replace('.', ',')} kg` : '')

/** What the notification shows, from the session. `plan`: the sets still to do, in the order the app suggests. */
export function workoutState(s: WorkoutSession, exercises: Exercise[], tpl: WorkoutTemplate | null | undefined, standardRest: number, now = Date.now()): WorkoutState {
  const name = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Esercizio'
  const step = (x: SetLog): WorkoutStep => {
    const p = setPosition(s, x.id)
    const ex = exercises.find((e) => e.id === x.exerciseId)
    return {
      setId: x.id,
      label: `${name(x.exerciseId)} · ${p.warmup ? 'riscaldamento' : `serie ${p.n} di ${p.of}`}${isTimed(ex?.kind) ? '' : kgText(x.kg)}`,
      restSec: restFor(s, x.exerciseId, tpl, standardRest),
    }
  }
  const running = runningSet(s)
  // simulate the session to the end, following nextSet, so the buttons can move on without the app
  let sim: SetLog[] = s.sets.map((x) => (running && x.id === running.id ? { ...x, done: true, at: new Date(now).toISOString() } : x))
  const plan: WorkoutStep[] = []
  for (let i = 0, t = now + 1; i < 60; i++, t++) {
    const n = nextSet({ sets: sim })
    if (!n) break
    plan.push(step(n))
    sim = sim.map((x) => (x.id === n.id ? { ...x, done: true, at: new Date(t).toISOString() } : x))
  }
  return {
    sessionId: s.id,
    title: s.kind || 'Allenamento',
    sessionStart: Date.parse(s.startAt),
    running: running ? { ...step(running), since: Date.parse(running.startAt!) } : null,
    restUntil: s.restUntil && s.restUntil > now ? s.restUntil : 0,
    plan,
  }
}

const liveGym = (sessions: WorkoutSession[]) =>
  alive(sessions).find((s) => !s.endAt && s.source === 'app' && sportOf(s) === 'Palestra' && exerciseOrder(s).length > 0) ?? null

/** Keep the notification in step with the session while the app runs. */
export function startWorkoutSync(): () => void {
  if (!isNative()) return () => undefined
  let last = ''
  const sub = liveQuery(async () => {
    const s = liveGym(await db.sessions.toArray())
    if (!s) return null
    const [exercises, tpl, gym] = await Promise.all([db.exercises.toArray(), s.templateId ? db.templates.get(s.templateId) : null, getSetting('gym')])
    return { ...workoutState(s, exercises, tpl, gym.defaultRestSec), cues: gym.restCues !== false }
  }).subscribe({
    next: (state) => {
      const key = JSON.stringify(state)
      if (key === last) return
      last = key
      void LifeHub.setWorkout({ state }).catch(() => undefined)
    },
    error: () => undefined,
  })
  return () => sub.unsubscribe()
}

/** A button pressed in the notification, possibly while the app was closed. */
export async function applyWorkoutAction(a: QuickAction) {
  if (!a.sessionId) return
  const s = await db.sessions.get(a.sessionId)
  if (!s || s.deletedAt || s.endAt) return
  const at = new Date(a.at || Date.now())
  if (a.op === 'start' && a.setId) {
    const set = s.sets.find((x) => x.id === a.setId)
    if (set && !set.done && !set.startAt) await startSet(s.id, set.id, at)
  } else if (a.op === 'end' && a.setId) {
    const set = s.sets.find((x) => x.id === a.setId)
    if (set && !set.done) await endSet(s.id, set.id, at)
  } else if (a.op === 'rest') {
    await addRest(s.id, a.sec ?? 15)
  }
}
