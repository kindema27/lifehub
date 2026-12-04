// Recipe helpers: tags, search, plan matching, scaling, text import. Pure; covered by recipes.test.ts.
import { normalize, proteinGroup } from '../nutrition/catalog'
import { parseChoice } from '../nutrition/parse'
import type { Course, Ingredient, MealKind, Recipe, Tag } from './types'
import { baseIndex, lineMacros, sumM, type Macros } from '../food/logic'

const macroCache = new Map<string, Macros>()
/** Macros of one portion (built-in foods table; cached by recipe content). */
export function portionMacros(r: Recipe): Macros {
  const key = r.id + '|' + r.ingredients.map((i) => `${i.food}:${i.qty}:${i.unit}`).join(',')
  let m = macroCache.get(key)
  if (!m) { m = sumM(r.ingredients.map((i) => lineMacros(i.food, i.qty, i.unit, baseIndex()).m)); macroCache.set(key, m) }
  return m
}

const MEAT_FISH = ['pollo', 'tacchino', 'manzo', 'maiale', 'lonza', 'vitello', 'bresaola', 'prosciutto', 'speck', 'salmone', 'merluzzo', 'orata', 'branzino', 'gamberi', 'tonno', 'acciughe', 'cozze', 'sgombro', 'pesce', 'macinato', 'carne']
const ANIMAL = ['latte', 'yogurt', 'skyr', 'kefir', 'uova', 'uovo', 'parmigiano', 'grana', 'pecorino', 'ricotta', 'mozzarella', 'feta', 'emmental', 'stracchino', 'formaggio', 'miele', 'burro ']

const has = (food: string, words: string[]) => {
  const n = ` ${normalize(food)} `
  return words.some((w) => n.includes(w))
}
const isPlantMilk = (food: string) => /latte di (cocco|soia|mandorl|avena|riso)|burro di arachidi/i.test(food)

export function tagsOf(r: Recipe, month = new Date().getMonth() + 1): Tag[] {
  const t: Tag[] = []
  const veg = !r.ingredients.some((i) => has(i.food, MEAT_FISH))
  if (veg) t.push('vegetariana')
  if (veg && !r.ingredients.some((i) => !isPlantMilk(i.food) && has(i.food, ANIMAL))) t.push('vegana')
  if (r.minutes <= 15) t.push('veloce')
  const m = portionMacros(r)
  if (m.p >= 25 || (!m.kcal && r.ingredients.some((i) => proteinGroup(i.food) && (i.qty ?? 0) >= 60))) t.push('proteica')
  if (m.kcal > 0 && m.kcal <= 450 && r.course !== 'contorno' && r.course !== 'spuntino' && r.course !== 'dolce') t.push('leggera')
  if (r.months?.length && r.months.includes(month)) t.push('di stagione')
  return t
}

export function inSeason(r: Recipe, month: number) {
  return !r.months?.length || r.months.includes(month)
}

export const COURSE_LABEL: Record<Course, string> = {
  colazione: 'Colazione', primo: 'Primo', secondo: 'Secondo', 'piatto unico': 'Piatto unico', insalata: 'Insalata e bowl',
  zuppa: 'Zuppa', contorno: 'Contorno', spuntino: 'Spuntino', dolce: 'Dolce',
}

export interface Filter {
  q: string
  meal: MealKind | 'tutti'
  course: Course | 'tutte'
  tags: Tag[]
  only?: 'preferite' | 'mie' | null
  favorites?: string[]
}

export function filterRecipes(all: Recipe[], f: Filter, month = new Date().getMonth() + 1): Recipe[] {
  const words = normalize(f.q).split(' ').filter(Boolean)
  const out = all.filter((r) => {
    if (f.meal !== 'tutti' && !r.meals.includes(f.meal)) return false
    if (f.course !== 'tutte' && r.course !== f.course) return false
    if (f.only === 'preferite' && !f.favorites?.includes(r.id)) return false
    if (f.only === 'mie' && !r.mine) return false
    if (f.tags.length) {
      const t = tagsOf(r, month)
      if (!f.tags.every((x) => t.includes(x))) return false
    }
    if (words.length) {
      const hay = normalize(`${r.title} ${r.ingredients.map((i) => i.food).join(' ')}`)
      if (!words.every((w) => hay.includes(w))) return false
    }
    return true
  })
  // seasonal first, then quicker; keep a stable, varied order otherwise
  return out.sort((a, b) => Number(inSeason(b, month)) - Number(inSeason(a, month)) || Number(!!b.mine) - Number(!!a.mine))
}

/** Main words of a food name ("Pasta integrale" -> ["pasta"]) used to match plan foods with recipes. */
function key(food: string) {
  const n = normalize(food).replace(/\b(di|del|della|al|alla|con|e|cotti|cotte|secchi|secche|surgelati|fresco|fresca|filetti|petto|fesa|integrale|integrali|parzialmente|scremato|naturale|extravergine|perlato|in|a|fette)\b/g, ' ')
  return n.split(' ').filter((w) => w.length > 2).map((w) => w.replace(/[ie]$/, ''))
}

/**
 * Recipes that fit the foods of a meal in the plan.
 * Score = share of the meal's non-trivial foods found among the recipe ingredients.
 */
export function matchRecipes(all: Recipe[], foods: string[], meal: MealKind | null, limit = 6, month = new Date().getMonth() + 1): { recipe: Recipe; score: number }[] {
  const kept = foods.filter((f) => !/olio|sale|pepe|acqua/i.test(f))
  const wanted = kept.map(key)
  const weight = kept.map((f) => (proteinGroup(f) ? 2 : 1))
  const total = weight.reduce((a, b) => a + b, 0)
  if (!wanted.some((k) => k.length)) return []
  const scored = all
    .filter((r) => !meal || r.meals.includes(meal))
    .map((r) => {
      const ing = r.ingredients.map((i) => key(i.food).join(' '))
      const hits = wanted.reduce((sum, ws, i) => sum + (ws.length && ws.some((w) => ing.some((x) => x.includes(w))) ? weight[i] : 0), 0)
      return { recipe: r, score: hits / total + (inSeason(r, month) ? 0.05 : 0) }
    })
    .filter((x) => x.score >= 0.34)
  return scored.sort((a, b) => b.score - a.score || a.recipe.minutes - b.recipe.minutes).slice(0, limit)
}

export function scale(ing: Ingredient[], portions: number): Ingredient[] {
  return ing.map((i) => (i.qty == null ? i : { ...i, qty: Math.round(i.qty * portions * 10) / 10 }))
}

export function fmtIngredient(i: Ingredient) {
  if (i.qty == null) return { name: i.food, qty: 'q.b.' }
  const u = i.unit === 'pz' ? '' : ` ${i.unit}`
  return { name: i.food, qty: `${i.qty.toLocaleString('it-IT', { maximumFractionDigits: 1 })}${u}` }
}

/** Turn pasted text (from a site, a book, a note) into a draft recipe. */
export function parseRecipeText(text: string): { title: string; ingredients: Ingredient[]; steps: string[]; minutes: number | null } {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const title = (lines.find((l) => !/^ingredienti|^preparazione|^procedimento/i.test(l)) ?? 'Nuova ricetta').replace(/[:#*]+/g, '').trim()
  const ingredients: Ingredient[] = []
  const steps: string[] = []
  let mode: 'auto' | 'ing' | 'steps' = 'auto'
  let minutes: number | null = null
  for (const raw of lines.slice(1)) {
    const l = raw.replace(/^[-•*·\d]+[.)]?\s+/, '').trim()
    if (/^ingredienti/i.test(raw)) { mode = 'ing'; continue }
    if (/^(preparazione|procedimento|istruzioni|metodo)/i.test(raw)) { mode = 'steps'; continue }
    const tm = raw.match(/(\d+)\s*(min|minuti)\b/i)
    if (/tempo|preparazione:|cottura:/i.test(raw) && tm) { minutes = (minutes ?? 0) + Number(tm[1]); continue }
    const looksIng = /\d+\s*(g|gr|kg|ml|l|cucchia|pz|fett)|q\.?\s*b/i.test(l) && l.length < 70
    if (mode === 'ing' || (mode === 'auto' && looksIng)) {
      const c = parseChoice(l)
      if (c) { ingredients.push({ food: c.food, qty: c.qty, unit: c.unit || (c.qty == null ? 'q.b.' : 'g') }); continue }
    }
    if (l.length > 3) steps.push(l.charAt(0).toUpperCase() + l.slice(1))
  }
  return { title, ingredients, steps, minutes }
}
