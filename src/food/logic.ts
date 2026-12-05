// Nutrition maths: find a food from free text, convert quantities to grams, add up macros. Pure.
import { FOODS, type Food } from './foods'

export interface Macros { kcal: number; p: number; c: number; f: number }
export const ZERO: Macros = { kcal: 0, p: 0, c: 0, f: 0 }

export const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'`]/g, ' ').replace(/[^a-z0-9%]+/g, ' ').trim()

export function buildIndex(foods: Food[]) {
  const byKey = new Map<string, Food>()
  for (const f of foods) {
    for (const k of [f.name, ...(f.aliases ?? [])]) {
      const n = norm(k)
      if (!byKey.has(n)) byKey.set(n, f)
    }
  }
  // longest keys first: "yogurt greco 0%" before "yogurt greco" before "yogurt"
  const keys = [...byKey.keys()].sort((a, b) => b.length - a.length)
  return { byKey, keys, foods }
}
export type FoodIndex = ReturnType<typeof buildIndex>

let base: FoodIndex | null = null
export const baseIndex = () => (base ??= buildIndex(FOODS))

/** Food for a free-text name ("Petto di pollo alla piastra" → Petto di pollo). */
export function findFood(name: string, idx: FoodIndex = baseIndex()): Food | null {
  const n = norm(name)
  if (!n) return null
  const exact = idx.byKey.get(n)
  if (exact) return exact
  // singular/plural and small variations: "zucchina" ~ "zucchine"
  const padded = ` ${n} `
  for (const k of idx.keys) if (padded.includes(` ${k} `)) return idx.byKey.get(k)!
  // last resort: the first word ("pomodori secchi" → pomodori)
  const first = n.split(' ')[0]
  return first.length > 3 ? idx.byKey.get(first) ?? null : null
}

const UNIT_G: Record<string, number> = {
  g: 1, gr: 1, grammi: 1, grammo: 1, ml: 1, kg: 1000, l: 1000, lt: 1000, cl: 10, dl: 100,
  cucchiaio: 10, cucchiai: 10, cucchiaino: 5, cucchiaini: 5, tazza: 200, tazzina: 30, bicchiere: 200, vasetto: 125, fetta: 30, fette: 30, manciata: 30,
}

/** Grams for a quantity in any unit; q.b. counts as 0. */
export function gramsOf(qty: number | null, unit: string, food: Food | null): number {
  if (qty == null) return 0
  const u = norm(unit || 'g')
  if (u === 'q b' || u === 'qb') return 0
  if (['pz', 'pezzi', 'pezzo', 'n', 'unita', 'porzione'].includes(u) || (food?.pz && norm(food.pz.label) === u)) return qty * (food?.pz?.g ?? 100)
  return qty * (UNIT_G[u] ?? 1)
}

export function macrosOf(food: Food | null, grams: number): Macros {
  if (!food || grams <= 0) return ZERO
  const k = grams / 100
  return { kcal: food.kcal * k, p: food.p * k, c: food.c * k, f: food.f * k }
}

export const addM = (a: Macros, b: Macros): Macros => ({ kcal: a.kcal + b.kcal, p: a.p + b.p, c: a.c + b.c, f: a.f + b.f })
export const sumM = (xs: Macros[]) => xs.reduce(addM, ZERO)
export const scaleM = (m: Macros, k: number): Macros => ({ kcal: m.kcal * k, p: m.p * k, c: m.c * k, f: m.f * k })

/** Macros of an ingredient line ("80 g Pasta integrale"). */
export function lineMacros(food: string, qty: number | null, unit: string, idx?: FoodIndex) {
  const f = findFood(food, idx)
  const g = gramsOf(qty, unit, f)
  return { food: f, grams: g, m: macrosOf(f, g) }
}

/** Search for the picker: names that start with the query first, then words, then aliases. */
/** `boost` (0–2) lifts foods that suit the meal: among equal matches they come first. */
export function searchFoods(q: string, foods: Food[], limit = 60, boost?: (f: Food) => number): Food[] {
  const n = norm(q)
  if (!n) return boost ? foods.map((f, i) => [boost(f), i, f] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, limit).map((x) => x[2]) : foods.slice(0, limit)
  const scored: [number, Food][] = []
  for (const f of foods) {
    const name = norm(f.name)
    const al = (f.aliases ?? []).map(norm)
    let s = 0
    if (name === n) s = 100
    else if (name.startsWith(n)) s = 80
    else if (name.split(' ').some((w) => w.startsWith(n))) s = 60
    else if (al.some((a) => a.startsWith(n))) s = 50
    else if (name.includes(n)) s = 40
    else if (al.some((a) => a.includes(n))) s = 30
    if (s) scored.push([s + (boost ? boost(f) * 8 : 0) - name.length / 100, f])
  }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, limit).map((x) => x[1])
}

export const fmtKcal = (m: Macros) => `${Math.round(m.kcal)} kcal`
export const r1 = (x: number) => (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString('it-IT')

/** Share of energy from each macro (4/4/9 kcal per gram). */
export function split(m: Macros) {
  const pk = m.p * 4, ck = m.c * 4, fk = m.f * 9
  const t = pk + ck + fk || 1
  return { p: pk / t, c: ck / t, f: fk / t }
}
