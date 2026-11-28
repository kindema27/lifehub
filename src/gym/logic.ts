// Pure training calculations (covered by gym.test.ts).
import type { ExerciseKind, SetLog, TemplateExercise, WorkoutSession } from './types'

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
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId && x.done)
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
  return sets.filter((s) => s.done).reduce((v, s) => v + (s.reps ?? 0) * (s.kg ?? 0), 0)
}

/** Best estimated 1RM per session date for one exercise, oldest first. */
export function progressSeries(exerciseId: string, sessions: WorkoutSession[]) {
  const out: { date: string; e1rm: number; maxKg: number; volume: number }[] = []
  for (const s of [...sessions].sort((a, b) => a.startAt.localeCompare(b.startAt))) {
    const sets = s.sets.filter((x) => x.exerciseId === exerciseId && x.done && (x.kg ?? 0) > 0)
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
    const from = ats[0] ?? null
    const to = ats[ats.length - 1] ?? null
    // an exercise starts when the previous one ended (or the session started)
    const start = from && prevEnd && prevEnd < from ? prevEnd : from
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
