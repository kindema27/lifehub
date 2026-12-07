// Pure logic of the mobility breaks: steps of a routine, break slots of a day, which one to suggest.
import { EX_BY_ID, ROUTINES } from './routines'
import type { Area, MobilityBreak, MobilityExercise, MobilitySettings, Routine } from './types'

export const DEFAULT_MOBILITY: MobilitySettings = { on: false, every: 120, useWork: true, start: '09:00', end: '18:00', days: [1, 2, 3, 4, 5], skipLunch: true }

export interface Step {
  ex: MobilityExercise
  side?: 'destro' | 'sinistro'
  seconds: number
}

/** One step per exercise, two for those done on each side. */
export function stepsOf(r: Routine): Step[] {
  const out: Step[] = []
  for (const id of r.exercises) {
    const ex = EX_BY_ID.get(id)
    if (!ex) continue
    if (ex.sides) out.push({ ex, side: 'destro', seconds: ex.seconds }, { ex, side: 'sinistro', seconds: ex.seconds })
    else out.push({ ex, seconds: ex.seconds })
  }
  return out
}

/** Seconds, with a few seconds to change position between exercises. */
export const routineSeconds = (r: Routine) => stepsOf(r).reduce((a, s) => a + s.seconds, 0) + Math.max(0, stepsOf(r).length - 1) * 3
export const routineMinutes = (r: Routine) => Math.max(1, Math.round(routineSeconds(r) / 60))
export function routineAreas(r: Routine): Area[] {
  const out: Area[] = []
  for (const id of r.exercises) {
    const a = EX_BY_ID.get(id)?.area
    if (a && !out.includes(a)) out.push(a)
  }
  return out
}
export const isSeated = (r: Routine) => r.exercises.every((id) => EX_BY_ID.get(id)?.seated)

const toMin = (hm: string) => { const [h, m] = hm.split(':').map(Number); return (h || 0) * 60 + (m || 0) }

export interface Window { start: number; end: number; days: number[]; lunch?: [number, number] }

/** The hours in which you sit and want breaks: your work hours (Lavoro) or your own. */
export function windowOf(s: MobilitySettings, work: { dayStart: string; dayEnd: string; workdays: number[]; lunchStart: string; lunchMin: number }): Window {
  const w: Window = s.useWork
    ? { start: toMin(work.dayStart), end: toMin(work.dayEnd), days: work.workdays }
    : { start: toMin(s.start), end: toMin(s.end), days: s.days }
  if (s.skipLunch && s.useWork) w.lunch = [toMin(work.lunchStart), toMin(work.lunchStart) + work.lunchMin]
  return w
}

/** Break times of a day (minutes from midnight): every `every` minutes after the start, not during lunch. */
export function slotsOfDay(weekday: number, w: Window, every: number): number[] {
  if (!w.days.includes(weekday) || every < 15) return []
  const out: number[] = []
  for (let t = w.start + every; t < w.end; t += every) {
    if (w.lunch && t >= w.lunch[0] && t < w.lunch[1]) continue
    out.push(t)
  }
  return out
}

export type SlotState = 'fatta' | 'saltata' | 'ora' | 'prossima' | 'dopo'

/** A break counts for the slot closest to it (within half an interval). */
export function slotStates(slots: number[], breaksMin: number[], nowMin: number, every: number): SlotState[] {
  const half = every / 2
  let nextGiven = false
  return slots.map((t) => {
    if (breaksMin.some((b) => b >= t - half && b < t + half)) return 'fatta'
    if (nowMin >= t + half) return 'saltata'
    if (nowMin >= t) return 'ora'
    if (!nextGiven) { nextGiven = true; return 'prossima' }
    return 'dopo'
  })
}

/** The routine done least recently (ties: the order of the list), so every area gets its turn. */
export function suggestRoutine(breaks: Pick<MobilityBreak, 'routineId' | 'at'>[], opts: { seated?: boolean } = {}): Routine {
  const last = new Map<string, number>()
  for (const b of breaks) if (b.routineId) last.set(b.routineId, Math.max(last.get(b.routineId) ?? 0, b.at))
  const pool = ROUTINES.filter((r) => r.id !== 'completa' && (!opts.seated || isSeated(r)))
  return [...pool].sort((a, b) => (last.get(a.id) ?? 0) - (last.get(b.id) ?? 0))[0] ?? ROUTINES[0]
}

/** Minutes sitting since the start of the day or the last break (null outside your hours). */
export function sittingFor(nowMin: number, w: Window, weekday: number, lastBreakMin: number | null): number | null {
  if (!w.days.includes(weekday) || nowMin < w.start || nowMin >= w.end) return null
  let from = Math.max(w.start, lastBreakMin ?? 0)
  if (w.lunch && nowMin >= w.lunch[1]) from = Math.max(from, w.lunch[1])
  if (w.lunch && nowMin >= w.lunch[0] && nowMin < w.lunch[1]) return null
  return nowMin - from
}
