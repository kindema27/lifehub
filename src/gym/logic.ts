// Pure training calculations (covered by gym.test.ts).
import type { ExerciseKind, SetLog, TemplateExercise, WorkoutSession, WorkoutTemplate } from './types'

/** Epley estimate of the one-rep max. */
export function epley(kg: number, reps: number): number {
  if (reps <= 0 || kg <= 0) return 0
  if (reps === 1) return kg
  return kg * (1 + reps / 30)
}

/** Upper bound of a rep target: "8-10" -> 10, "12" -> 12, "30s" -> null (time based). */
export function repsTarget(reps: string): { min: number; max: number } | null {
  const m = reps.trim().match(/^(\d+)\s*(?:[-–]\s*(\d+))?$/)
  if (!m) return null
  const a = Number(m[1])
  const b = m[2] ? Number(m[2]) : a
  return { min: Math.min(a, b), max: Math.max(a, b) }
}

/** Sets of an exercise in the most recent session (before `beforeDate` if given) that contains it. */
export function lastSetsFor(exerciseId: string, sessions: WorkoutSession[], beforeId?: string): SetLog[] {
  const sorted = [...sessions].filter((s) => s.id !== beforeId).sort((a, b) => b.startAt.localeCompare(a.startAt))
  for (const s of sorted) {
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId && x.done && !x.warmup)
    if (sets.length) return sets
  }
  return []
}

export interface Suggestion {
  kg: number | null
  reason: string | null
}

/**
 * Progression: if last time every planned set was done at the top of the rep range, add `increment` kg.
 * Otherwise keep the last load used. With no history, use the card's load.
 */
export function suggestLoad(te: TemplateExercise, last: SetLog[], increment: number): Suggestion {
  if (!last.length) return { kg: te.kg, reason: null }
  const lastKg = Math.max(...last.map((s) => s.kg ?? 0))
  const target = repsTarget(te.reps)
  const allTop = target != null && last.length >= te.sets && last.every((s) => (s.reps ?? 0) >= target.max)
  if (allTop && lastKg > 0) return { kg: Math.round((lastKg + increment) * 4) / 4, reason: `+${increment} kg: l'ultima volta hai chiuso tutte le serie a ${target!.max} ripetizioni` }
  return { kg: lastKg || te.kg, reason: null }
}

/** Volume = sum of reps × kg of completed sets. */
export function volume(sets: SetLog[]): number {
  return sets.filter((s) => s.done && !s.warmup).reduce((v, s) => v + (s.reps ?? 0) * (s.kg ?? 0), 0)
}

/** Best estimated 1RM per session date for one exercise, oldest first. */
export function progressSeries(exerciseId: string, sessions: WorkoutSession[]) {
  const out: { date: string; e1rm: number; maxKg: number; volume: number }[] = []
  for (const s of [...sessions].sort((a, b) => a.startAt.localeCompare(b.startAt))) {
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId && x.done && !x.warmup && (x.kg ?? 0) > 0)
    if (!sets.length) continue
    out.push({
      date: s.date,
      e1rm: Math.round(Math.max(...sets.map((x) => epley(x.kg!, x.reps ?? 0))) * 10) / 10,
      maxKg: Math.max(...sets.map((x) => x.kg!)),
      volume: volume(sets),
    })
  }
  return out
}

const DAY = 86_400_000
const utc = (d: string) => Date.parse(d + 'T00:00:00Z')
const iso = (t: number) => new Date(t).toISOString().slice(0, 10)

export function mondayKey(date: string): string {
  const t = utc(date)
  const wd = (new Date(t).getUTCDay() + 6) % 7
  return iso(t - wd * DAY)
}

/**
 * Weekly streak: consecutive weeks (ending with the current one) that reached `target` training days.
 * The current week counts only once it has reached the target, but does not break the streak while in progress.
 */
export function weeklyStreak(dates: string[], target: number, today: string): number {
  const days = new Set(dates)
  const perWeek = new Map<string, number>()
  for (const d of days) perWeek.set(mondayKey(d), (perWeek.get(mondayKey(d)) ?? 0) + 1)
  let wk = mondayKey(today)
  let streak = (perWeek.get(wk) ?? 0) >= target ? 1 : 0
  wk = iso(utc(wk) - 7 * DAY)
  while ((perWeek.get(wk) ?? 0) >= target) {
    streak++
    wk = iso(utc(wk) - 7 * DAY)
  }
  return streak
}

export function weekCount(dates: string[], today: string): number {
  const wk = mondayKey(today)
  return new Set(dates.filter((d) => mondayKey(d) === wk)).size
}

/** Heatmap grid: `weeks` columns × 7 rows (Mon..Sun), ending with the current week. */
export function heatmap(dates: string[], today: string, weeks = 16): { date: string; count: number; future: boolean }[][] {
  const counts = new Map<string, number>()
  dates.forEach((d) => counts.set(d, (counts.get(d) ?? 0) + 1))
  const start = utc(mondayKey(today)) - (weeks - 1) * 7 * DAY
  const cols = []
  for (let w = 0; w < weeks; w++) {
    const col = []
    for (let d = 0; d < 7; d++) {
      const date = iso(start + (w * 7 + d) * DAY)
      col.push({ date, count: counts.get(date) ?? 0, future: date > today })
    }
    cols.push(col)
  }
  return cols
}

// ---------- sport & times ----------

/** Sports you can track. Palestra is the default: it uses cards (schede), sets and weights. */
export const SPORTS = ['Palestra', 'Corsa', 'Camminata', 'Bici', 'Calcetto', 'Nuoto', 'Padel'] as const
export const DEFAULT_SPORT = 'Palestra'

export const sportOf = (s: Pick<WorkoutSession, 'sport' | 'kind'>) =>
  s.sport ?? ((SPORTS as readonly string[]).includes(s.kind) ? s.kind : DEFAULT_SPORT)

/** Timed exercises (cardio, plank "30s", "10 min") record a duration instead of reps × kg. */
export function isTimed(kind: ExerciseKind | undefined, reps?: string): boolean {
  if (kind === 'cardio') return true
  return !!reps && /\d\s*(s|sec|min|')\s*$/i.test(reps.trim())
}

/** "1:02:05" or "12:05". */
export function fmtClock(ms: number): string {
  const t = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60
  const mm = String(m).padStart(h ? 2 : 1, '0'), ss = String(sec).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

export interface ExerciseTime {
  exerciseId: string
  from: string | null // first completed set
  to: string | null // last completed set
  minutes: number
  done: number
  total: number
}

/** Per-exercise timeline from the time each set was completed, in the order the exercises appear. */
export function exerciseTimes(s: Pick<WorkoutSession, 'sets' | 'startAt'>): ExerciseTime[] {
  const order: string[] = []
  s.sets.forEach((x) => !order.includes(x.exerciseId) && order.push(x.exerciseId))
  let prevEnd: string | null = s.startAt
  return order.map((id) => {
    const sets = s.sets.filter((x) => x.exerciseId === id)
    const ats = sets.filter((x) => x.done && x.at).map((x) => x.at!).sort()
    const starts = sets.filter((x) => x.startAt).map((x) => x.startAt!).sort()
    const from = starts[0] ?? ats[0] ?? null
    const to = ats[ats.length - 1] ?? null
    // without explicit start, an exercise starts when the previous one ended (or the session started)
    const start = starts[0] ? starts[0] : from && prevEnd && prevEnd < from ? prevEnd : from
    const timed = sets.reduce((t, x) => t + (x.done ? x.sec ?? 0 : 0), 0)
    const minutes = start && to ? Math.max(Math.round((Date.parse(to) - Date.parse(start)) / 60000), Math.round(timed / 60)) : Math.round(timed / 60)
    if (to) prevEnd = to
    return { exerciseId: id, from: start, to, minutes, done: sets.filter((x) => x.done).length, total: sets.length }
  })
}

/** Usual length of a sport, from the last sessions (fallback 60 min). */
export function typicalMinutes(sessions: WorkoutSession[], sport = DEFAULT_SPORT): number {
  const mins = sessions.filter((s) => sportOf(s) === sport && (s.durationMin ?? 0) > 0).sort((a, b) => b.startAt.localeCompare(a.startAt)).slice(0, 5).map((s) => s.durationMin!)
  if (!mins.length) return 60
  const sorted = [...mins].sort((a, b) => a - b)
  return Math.round(sorted[Math.floor(sorted.length / 2)] / 5) * 5 || 60
}

// ---------- guided session ----------

/** Exercise ids in the order they appear in the session. */
export function exerciseOrder(s: Pick<WorkoutSession, 'sets'>): string[] {
  const ids: string[] = []
  s.sets.forEach((x) => !ids.includes(x.exerciseId) && ids.push(x.exerciseId))
  return ids
}

/** The set being performed right now (started, not finished). */
export const runningSet = (s: Pick<WorkoutSession, 'sets'>) => s.sets.find((x) => x.startAt && !x.done) ?? null

/** Next set to do. It stays on the exercise you are doing (the running set, else the last one finished),
 *  even if it is not the first in the list; when that exercise is over it goes to the following ones,
 *  then back to the top. Before any set: the first exercise in the list. */
export function nextSet(s: Pick<WorkoutSession, 'sets'>): SetLog | null {
  const order = exerciseOrder(s)
  const pending = (id: string) => s.sets.find((y) => y.exerciseId === id && !y.done && !y.startAt) ?? null
  const done = s.sets.filter((x) => x.done)
  const current = runningSet(s) ?? done.reduce<SetLog | null>((a, x) => (!a || (x.at ?? '') >= (a.at ?? '') ? x : a), null)
  const from = current ? Math.max(0, order.indexOf(current.exerciseId)) : 0
  for (const id of [...order.slice(from), ...order.slice(0, from)]) {
    const x = pending(id)
    if (x) return x
  }
  return null
}

/** Position of a set inside its exercise: { n: 2, of: 4 }. */
export function setPosition(s: Pick<WorkoutSession, 'sets'>, setId: string) {
  const set = s.sets.find((x) => x.id === setId)
  if (!set) return { n: 0, of: 0 }
  const same = s.sets.filter((x) => x.exerciseId === set.exerciseId && !!x.warmup === !!set.warmup)
  return { n: same.indexOf(set) + 1, of: same.length, warmup: !!set.warmup }
}

/** Rest after a set of this exercise: session override → card → standard. */
export function restFor(s: Pick<WorkoutSession, 'ex'>, exerciseId: string, tpl: WorkoutTemplate | null | undefined, standard: number): number {
  const own = s.ex?.find((e) => e.exerciseId === exerciseId)?.restSec
  if (own) return own
  return tpl?.exercises.find((e) => e.exerciseId === exerciseId)?.restSec ?? standard
}

const mode = (xs: number[]) => {
  const c = new Map<number, number>()
  xs.forEach((x) => c.set(x, (c.get(x) ?? 0) + 1))
  return [...c.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0]
}

/** Exercises of a card built from what was planned / done in a session. */
export function templateExercisesFrom(s: Pick<WorkoutSession, 'sets' | 'ex'>, tpl: WorkoutTemplate | null | undefined, standard: number, newId: () => string, timedEx: (exerciseId: string) => boolean = () => false): TemplateExercise[] {
  return exerciseOrder(s).map((id) => {
    const sets = s.sets.filter((x) => x.exerciseId === id && !x.warmup)
    const done = sets.filter((x) => x.done)
    const src = done.length ? done : sets
    const old = tpl?.exercises.find((e) => e.exerciseId === id)
    const reps = mode(src.map((x) => x.reps).filter((x): x is number => x != null))
    const kgs = src.map((x) => x.kg).filter((x): x is number => x != null && x > 0)
    const timed = timedEx(id)
    return {
      id: old?.id ?? newId(),
      exerciseId: id,
      sets: sets.length,
      reps: old && (reps == null || String(reps) === old.reps.split(/[-–]/).pop()) ? old.reps : timed ? `${Math.round(Math.max(...src.map((x) => x.sec ?? 0)) / 60) || 1} min` : String(reps ?? 10),
      kg: kgs.length ? Math.max(...kgs) : old?.kg ?? null,
      restSec: restFor(s, id, tpl, standard),
      notes: s.ex?.find((e) => e.exerciseId === id)?.notes || old?.notes,
    }
  })
}

/** Did the structure (exercises, number of sets, rest) change compared to the card? */
export function differsFromTemplate(s: Pick<WorkoutSession, 'sets' | 'ex'>, tpl: WorkoutTemplate, standard: number): boolean {
  const order = exerciseOrder(s)
  if (order.join() !== tpl.exercises.map((e) => e.exerciseId).join()) return true
  return tpl.exercises.some((te) => s.sets.filter((x) => x.exerciseId === te.exerciseId && !x.warmup).length !== te.sets || restFor(s, te.exerciseId, tpl, standard) !== te.restSec)
}

/** "Scheda C" after A and B. */
export function nextTemplateName(names: string[]): string {
  for (let i = 0; i < 26; i++) {
    const n = `Scheda ${String.fromCharCode(65 + i)}`
    if (!names.includes(n)) return n
  }
  return `Scheda ${names.length + 1}`
}

/** Warm-up before the working sets: 50% × 10 and 75% × 5 (rounded to the plate step).
 *  Only for real loads (from 20 kg): lighter weights need no ramp. */
export function warmupSets(workKg: number | null, step = 2.5): { kg: number; reps: number }[] {
  if (!workKg || workKg < 20) return []
  const r = (k: number) => Math.max(step, Math.round(k / step) * step)
  const out = [{ kg: r(workKg * 0.5), reps: 10 }, { kg: r(workKg * 0.75), reps: 5 }]
  return out.filter((w, i) => w.kg < workKg && (i === 0 || w.kg > out[i - 1].kg))
}
