// A card as plain text, to send in a chat and to read back (also cards written by a trainer by hand):
//   Scheda A
//   1. Panca piana — 4 × 8-10 · 60 kg · recupero 90 s · riscaldamento
import type { Exercise, TemplateExercise, WorkoutTemplate } from './types'

export function templateToText(t: WorkoutTemplate, exercises: Exercise[]): string {
  const name = (id: string) => exercises.find((e) => e.id === id)?.name ?? 'Esercizio'
  const lines = t.exercises.map((te, i) => {
    const parts = [`${te.sets} × ${te.reps}`]
    if (te.kg) parts.push(`${String(te.kg).replace('.', ',')} kg`)
    parts.push(`recupero ${te.restSec} s`)
    if (te.warmup) parts.push('riscaldamento')
    return `${i + 1}. ${name(te.exerciseId)} — ${parts.join(' · ')}`
  })
  return [t.name, ...lines].join('\n')
}

export interface ParsedExercise { name: string; sets: number; reps: string; kg: number | null; restSec: number | null; warmup: boolean }
export interface ParsedCard { name: string; exercises: ParsedExercise[] }

const SETS = /(\d{1,2})\s*(?:x|×|\*|serie da)\s*(\d{1,3}(?:\s*[-–]\s*\d{1,3})?(?:\s*(?:s|sec|secondi|min|minuti|'))?)/i
const KG = /(\d+(?:[.,]\d+)?)\s*kg/i
const REST = /rec(?:upero)?\.?\s*:?\s*(\d+(?:[.,]\d+)?)\s*(s|sec|secondi|"|min|minuti|')?/i
const BULLET = /^\s*(?:[-•*▪·]|\d{1,2}[.)])\s*/

/** Reads one or more cards. A line without "N × reps" and followed by exercises starts a card. */
export function parseCards(text: string): ParsedCard[] {
  const rows = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const cards: ParsedCard[] = []
  let cur: ParsedCard | null = null
  rows.forEach((line, i) => {
    const isEx = SETS.test(line) || BULLET.test(line)
    const nextIsEx = rows[i + 1] != null && (SETS.test(rows[i + 1]) || BULLET.test(rows[i + 1]))
    if (!isEx && (nextIsEx || !cur)) {
      cur = { name: line.replace(/[:\-–—]+$/, '').trim(), exercises: [] }
      cards.push(cur)
      return
    }
    if (!cur) { cur = { name: 'Scheda importata', exercises: [] }; cards.push(cur) }
    const m = line.match(SETS)
    const kg = line.match(KG)
    const rest = line.match(REST)
    const name = line.replace(BULLET, '').split(/\s+[—–-]\s+|:\s|\s(?=\d{1,2}\s*(?:x|×|\*)\s*\d)/)[0].trim()
    let restSec: number | null = null
    const mmss = line.match(/rec\w*\.?\s*:?\s*(\d+)['’:](\d{2})/i)
    if (mmss) restSec = Number(mmss[1]) * 60 + Number(mmss[2])
    else if (rest) {
      const v = Number(rest[1].replace(',', '.'))
      restSec = /min|'/.test(rest[2] ?? '') || (!rest[2] && v <= 5) ? Math.round(v * 60) : Math.round(v)
    }
    cur.exercises.push({
      name,
      sets: m ? Number(m[1]) : 3,
      reps: m ? m[2].replace(/\s+/g, '').replace('–', '-').replace(/secondi|sec/, 's').replace(/minuti|'/, 'min') : '10',
      kg: kg ? Number(kg[1].replace(',', '.')) : null,
      restSec,
      warmup: /riscald/i.test(line),
    })
  })
  return cards.filter((c) => c.exercises.length)
}

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

/** The exercise of the list with this name: same name, else one that contains it (or is contained). */
export function matchExercise(name: string, exercises: Exercise[]): Exercise | null {
  const n = norm(name)
  if (!n) return null
  return exercises.find((e) => norm(e.name) === n)
    ?? exercises.find((e) => norm(e.name).includes(n) || n.includes(norm(e.name)))
    ?? null
}

/** Build the card's exercises; unknown names become new exercises through `create`. */
export async function cardFromParsed(p: ParsedCard, exercises: Exercise[], create: (name: string) => Promise<string>, newId: () => string, standardRest: number): Promise<TemplateExercise[]> {
  const out: TemplateExercise[] = []
  for (const e of p.exercises) {
    const id = matchExercise(e.name, exercises)?.id ?? (await create(e.name))
    out.push({ id: newId(), exerciseId: id, sets: e.sets, reps: e.reps, kg: e.kg, restSec: e.restSec ?? standardRest, warmup: e.warmup || undefined })
  }
  return out
}
