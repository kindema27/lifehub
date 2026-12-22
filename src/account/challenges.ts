// Challenges with friends (Supabase tables challenges / challenge_members, see supabase/challenges.sql).
// Only the name, colour and the total of the chosen measure are shared, never the data behind it.
import { alive, db } from '../db'
import { computeGoalFor, logsOfDay } from '../data'
import { dateKey, effectiveMl } from '../lib/calc'
import { addDaysKey } from '../todo/logic'
import { currentProfile } from './profiles'
import { getClient } from '../lib/sync'
import { avatarColor } from '../pages/Welcome'

export type Metric = 'passi' | 'allenamenti' | 'acqua' | 'relax'
export const METRICS: { key: Metric; label: string; unit: string; hint: string }[] = [
  { key: 'passi', label: 'Passi', unit: 'passi', hint: 'dallo smartwatch' },
  { key: 'allenamenti', label: 'Allenamenti', unit: 'allenamenti', hint: 'un giorno con almeno una sessione' },
  { key: 'acqua', label: 'Acqua', unit: 'giorni a obiettivo', hint: 'giorni con l\'obiettivo raggiunto' },
  { key: 'relax', label: 'Relax', unit: 'minuti', hint: 'respiro, giochi e suoni' },
]

export interface Member { user_id: string; name: string; color: string | null; progress: number; daily: Record<string, number>; updated_at: string }
export interface Challenge { id: string; code: string; title: string; metric: Metric; start_date: string; end_date: string; owner: string; challenge_members: Member[] }

export class NotReady extends Error {}

async function client() {
  const c = await getClient()
  const p = currentProfile()
  if (!c || !p || p.kind !== 'cloud') throw new NotReady('Servono un account online e la connessione.')
  const { data } = await c.auth.getUser()
  if (!data.user) throw new NotReady('Accedi di nuovo al tuo account.')
  return { c, uid: data.user.id, p }
}

/** Missing tables (SQL not run yet) become a clear message. */
const check = (error: { code?: string; message: string } | null) => {
  if (!error) return
  if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202' || /does not exist|schema cache/i.test(error.message))
    throw new NotReady('Le sfide non sono ancora attive sul server: esegui supabase/challenges.sql nel SQL Editor di Supabase.')
  throw new Error(error.message)
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ALPHABET[b % ALPHABET.length]).join('')

export async function listChallenges(): Promise<Challenge[]> {
  const { c } = await client()
  const { data, error } = await c.from('challenges').select('*, challenge_members(*)').order('end_date', { ascending: false })
  check(error)
  return (data ?? []) as Challenge[]
}

export async function createChallenge(title: string, metric: Metric, days: number): Promise<string> {
  const { c, uid, p } = await client()
  const start = dateKey()
  for (let i = 0; i < 5; i++) {
    const code = newCode()
    const { data, error } = await c.from('challenges').insert({ code, title, metric, start_date: start, end_date: addDaysKey(start, days - 1), owner: uid }).select('id').single()
    if (error?.code === '23505') continue // code already used: try another
    check(error)
    const { error: e2 } = await c.from('challenge_members').insert({ challenge_id: data!.id, user_id: uid, name: p.name, color: p.color ?? avatarColor(p.id) })
    check(e2)
    await pushProgress()
    return code
  }
  throw new Error('Riprova tra un attimo.')
}

export async function joinChallenge(code: string) {
  const { c, p } = await client()
  const { error } = await c.rpc('join_challenge', { p_code: code.trim().toUpperCase(), p_name: p.name, p_color: p.color ?? avatarColor(p.id) })
  if (error && /codice non valido/i.test(error.message)) throw new Error('Codice non trovato: controlla le lettere.')
  check(error)
  await pushProgress()
}

export async function leaveChallenge(id: string) {
  const { c, uid } = await client()
  const { error } = await c.from('challenge_members').delete().eq('challenge_id', id).eq('user_id', uid)
  check(error)
}

/** My value of the measure for each day of the period (up to today). */
export async function myDaily(metric: Metric, from: string, to: string): Promise<Record<string, number>> {
  const today = dateKey()
  const days: string[] = []
  for (let d = from; d <= to && d <= today; d = addDaysKey(d, 1)) days.push(d)
  const out: Record<string, number> = {}
  if (metric === 'passi') {
    const hd = alive(await db.healthDays.toArray())
    for (const d of days) out[d] = hd.find((h) => h.id === d)?.steps ?? 0
  } else if (metric === 'allenamenti') {
    const ses = alive(await db.sessions.toArray())
    for (const d of days) out[d] = ses.some((s) => s.date === d) ? 1 : 0
  } else if (metric === 'acqua') {
    for (const d of days) out[d] = effectiveMl(await logsOfDay(d)) >= (await computeGoalFor(d)).total ? 1 : 0
  } else {
    const rl = alive(await db.relaxLogs.toArray())
    for (const d of days) out[d] = Math.round(rl.filter((r) => r.date === d).reduce((m, r) => m + r.minutes, 0))
  }
  return out
}

/** Send my totals for the challenges still running (or ended yesterday). */
export async function pushProgress(): Promise<void> {
  let ctx
  try { ctx = await client() } catch { return }
  const { c, uid } = ctx
  const { data, error } = await c.from('challenges').select('id, metric, start_date, end_date').gte('end_date', addDaysKey(dateKey(), -1))
  if (error || !data) return
  for (const ch of data as { id: string; metric: Metric; start_date: string; end_date: string }[]) {
    const daily = await myDaily(ch.metric, ch.start_date, ch.end_date)
    const progress = Object.values(daily).reduce((s, v) => s + v, 0)
    await c.from('challenge_members').update({ progress, daily, updated_at: new Date().toISOString() }).eq('challenge_id', ch.id).eq('user_id', uid)
  }
}
