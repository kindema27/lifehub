// Breathing patterns, the guided path and stats. Pure; covered by relax.test.ts.

export type PhaseKind = 'in' | 'in2' | 'hold' | 'out' | 'rest'
export interface Phase {
  kind: PhaseKind
  label: string
  sec: number
}

export interface Breath {
  key: string
  name: string
  short: string // one line: what it does
  pattern: Phase[]
  defaultMin: number
  how: string // short explanation shown before starting
}

const P = (kind: PhaseKind, sec: number): Phase => ({
  kind,
  sec,
  label: kind === 'in' ? 'Inspira' : kind === 'in2' ? 'Inspira ancora' : kind === 'out' ? 'Espira' : 'Trattieni',
})

export const BREATHS: Breath[] = [
  { key: 'rilassante', name: 'Respiro lento', short: 'Inspira 4, espira 6: l’espirazione lunga calma il corpo', pattern: [P('in', 4), P('out', 6)], defaultMin: 3,
    how: 'Inspira dal naso per 4 secondi gonfiando la pancia, espira lentamente dalla bocca per 6. Segui il cerchio.' },
  { key: 'quadrato', name: 'Respiro quadrato', short: '4 · 4 · 4 · 4: concentrazione e calma insieme', pattern: [P('in', 4), P('hold', 4), P('out', 4), P('rest', 4)], defaultMin: 4,
    how: 'Inspira 4 secondi, trattieni 4, espira 4, resta vuoto 4. Se trattenere è scomodo, accorcia: deve restare piacevole.' },
  { key: '478', name: 'Respiro 4-7-8', short: 'Per rallentare la sera e prendere sonno', pattern: [P('in', 4), P('hold', 7), P('out', 8)], defaultMin: 3,
    how: 'Inspira dal naso per 4, trattieni per 7, espira dalla bocca per 8 come un lungo soffio. Bastano pochi cicli.' },
  { key: 'coerenza', name: 'Coerenza cardiaca', short: '6 respiri al minuto per 5 minuti', pattern: [P('in', 5), P('out', 5)], defaultMin: 5,
    how: 'Respira in modo regolare: 5 secondi dentro, 5 fuori, senza pause. Sei respiri al minuto, morbidi.' },
  { key: 'sospiro', name: 'Sospiro fisiologico', short: 'Il modo più rapido per scaricare la tensione', pattern: [P('in', 2), P('in2', 1), P('out', 6)], defaultMin: 2,
    how: 'Inspira dal naso, poi una seconda piccola inspirazione per riempire del tutto i polmoni, poi espira lentamente dalla bocca.' },
]

export const breathByKey = (k: string) => BREATHS.find((b) => b.key === k)

export const cycleSec = (b: Breath) => b.pattern.reduce((s, p) => s + p.sec, 0)

/** Number of full cycles that fit in `minutes` (at least 3). */
export function cyclesFor(b: Breath, minutes: number) {
  return Math.max(3, Math.round((minutes * 60) / cycleSec(b)))
}

/** Where we are at `t` seconds into the session: phase index, seconds left in the phase, cycle number. */
export function phaseAt(b: Breath, t: number) {
  const c = cycleSec(b)
  const cycle = Math.floor(t / c)
  let r = t - cycle * c
  for (let i = 0; i < b.pattern.length; i++) {
    if (r < b.pattern[i].sec) return { index: i, phase: b.pattern[i], left: Math.ceil(b.pattern[i].sec - r), cycle, progress: r / b.pattern[i].sec }
    r -= b.pattern[i].sec
  }
  return { index: 0, phase: b.pattern[0], left: b.pattern[0].sec, cycle: cycle + 1, progress: 0 }
}

/** Target circle scale for a phase (0.55 = empty lungs, 1 = full). */
export function scaleFor(kind: PhaseKind, prev: number) {
  if (kind === 'in') return 0.92
  if (kind === 'in2') return 1
  if (kind === 'out') return 0.55
  return prev // hold / rest keep the current size
}

// ---------- the 14-step path ----------

export interface PathStep {
  n: number
  title: string
  kind: string // breath key or 'grounding'
  minutes: number
  note: string
}

export const PATH: PathStep[] = [
  { n: 1, title: 'Accorgiti del respiro', kind: 'rilassante', minutes: 2, note: 'Solo osservare: niente da cambiare.' },
  { n: 2, title: 'Espirazioni lunghe', kind: 'rilassante', minutes: 3, note: 'L’espirazione più lunga rallenta il cuore.' },
  { n: 3, title: 'Il quadrato', kind: 'quadrato', minutes: 3, note: 'Quattro lati uguali, un ritmo stabile.' },
  { n: 4, title: 'Il sospiro che scioglie', kind: 'sospiro', minutes: 2, note: 'Da usare ogni volta che senti tensione.' },
  { n: 5, title: 'Sei respiri al minuto', kind: 'coerenza', minutes: 4, note: 'Il ritmo della coerenza cardiaca.' },
  { n: 6, title: 'Torna nel presente', kind: 'grounding', minutes: 3, note: '5 cose che vedi, 4 che tocchi…' },
  { n: 7, title: 'Quadrato più lungo', kind: 'quadrato', minutes: 5, note: 'Stesso ritmo, più tempo.' },
  { n: 8, title: 'Verso il sonno', kind: '478', minutes: 3, note: 'Ideale la sera, a letto.' },
  { n: 9, title: 'Coerenza piena', kind: 'coerenza', minutes: 5, note: 'Cinque minuti: la durata consigliata.' },
  { n: 10, title: 'Lento e profondo', kind: 'rilassante', minutes: 5, note: 'Rilassa spalle e mascella mentre respiri.' },
  { n: 11, title: 'Scarica la giornata', kind: 'sospiro', minutes: 3, note: 'Dopo il lavoro, prima di cena.' },
  { n: 12, title: '4-7-8 più a lungo', kind: '478', minutes: 4, note: 'Se gira la testa, accorcia la pausa.' },
  { n: 13, title: 'Il tuo ritmo', kind: 'coerenza', minutes: 6, note: 'Ormai il respiro lo conosci.' },
  { n: 14, title: 'Calma quadrata', kind: 'quadrato', minutes: 6, note: 'Ultima tappa: ricomincia quando vuoi.' },
]

/** Next step to do: the first not yet completed. */
export function nextStep(done: number[]): PathStep | null {
  return PATH.find((s) => !done.includes(s.n)) ?? null
}

// ---------- stats ----------

export function minutesOn(logs: { date: string; minutes: number }[], date: string) {
  return logs.filter((l) => l.date === date).reduce((s, l) => s + l.minutes, 0)
}

/** Consecutive days with at least one session, ending today (or yesterday if nothing today yet). */
export function dayStreak(dates: string[], today: string) {
  const set = new Set(dates)
  const prev = (d: string) => new Date(Date.parse(d + 'T00:00:00Z') - 86_400_000).toISOString().slice(0, 10)
  let d = set.has(today) ? today : prev(today)
  let n = 0
  while (set.has(d)) {
    n++
    d = prev(d)
  }
  return n
}

export const GROUNDING = [
  { n: 5, sense: 'cose che vedi', hint: 'Guardati intorno con calma: colori, forme, luci.' },
  { n: 4, sense: 'cose che puoi toccare', hint: 'La sedia, i vestiti, il telefono in mano.' },
  { n: 3, sense: 'suoni che senti', hint: 'Vicini e lontani, anche i più piccoli.' },
  { n: 2, sense: 'odori che percepisci', hint: 'Se non ne senti, ricordane due che ti piacciono.' },
  { n: 1, sense: 'sapore', hint: 'Quello che hai in bocca, o un sorso d’acqua.' },
]
