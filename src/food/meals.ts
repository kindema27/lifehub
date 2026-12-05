// Totals of meals and days: plan picks + foods added with the picker. Pure.
import type { Recipe } from '../recipes/types'
import type { MenuSlot, Plan } from '../nutrition/types'
import type { Food } from './foods'
import { findFood, gramsOf, lineMacros, macrosOf, scaleM, sumM, ZERO, type FoodIndex, type Macros } from './logic'
import type { FoodEntry, MealLog } from './types'

export interface Ctx {
  idx: FoodIndex
  foodById: Map<string, Food>
  recipeById: Map<string, Recipe>
}

/** Macros of one portion of a recipe. */
export function recipeMacros(r: Recipe, idx?: FoodIndex): Macros {
  return sumM(r.ingredients.map((i) => lineMacros(i.food, i.qty, i.unit, idx).m))
}

export function entryGrams(e: FoodEntry, ctx: Ctx): number {
  if (e.kind === 'recipe') return 0
  const f = ctx.foodById.get(e.ref) ?? findFood(e.name, ctx.idx)
  return gramsOf(e.qty, e.unit, f)
}

export function entryMacros(e: FoodEntry, ctx: Ctx): Macros {
  if (e.kind === 'recipe') {
    const r = ctx.recipeById.get(e.ref)
    return r ? scaleM(recipeMacros(r, ctx.idx), e.qty) : ZERO
  }
  const f = ctx.foodById.get(e.ref) ?? findFood(e.name, ctx.idx)
  return macrosOf(f, gramsOf(e.qty, e.unit, f))
}

/** Foods picked from the plan for a menu slot. */
export function slotMacros(slot: MenuSlot | undefined, plan: Plan | null | undefined, idx?: FoodIndex): Macros {
  if (!slot || !plan || !slot.optionId) return ZERO
  for (const d of plan.days)
    for (const s of d.slots)
      for (const o of s.options)
        if (o.id === slot.optionId)
          return sumM(o.items.map((it) => {
            const c = it.choices[Math.min(slot.picks[it.id] ?? 0, it.choices.length - 1)]
            return c ? lineMacros(c.food, c.qty, c.unit, idx).m : ZERO
          }))
  return ZERO
}

export const logMacros = (log: MealLog | undefined, ctx: Ctx) => (log ? sumM(log.items.map((e) => entryMacros(e, ctx))) : ZERO)

/** A day: each meal = plan slot (if any) + added foods. */
export function dayMacros(date: string, slots: MenuSlot[], logs: MealLog[], plan: Plan | null | undefined, ctx: Ctx): Macros {
  const fromPlan = slots.filter((s) => s.date === date).map((s) => slotMacros(s, plan, ctx.idx))
  const added = logs.filter((l) => l.date === date).map((l) => logMacros(l, ctx))
  return sumM([...fromPlan, ...added])
}

/** Sensible default quantity for a food: one piece if it has one, else a usual portion. */
export function defaultQty(f: Food): { qty: number; unit: string } {
  if (f.pz && f.pz.g >= 20) return { qty: 1, unit: 'pz' }
  const portion: Partial<Record<Food['cat'], number>> = {
    'Carne e salumi': 120, Pesce: 150, 'Uova e latte': 125, Formaggi: 50, 'Pane e cereali': 50, 'Pasta e riso': 80,
    'Legumi e proteine vegetali': 120, Verdura: 150, Frutta: 150, 'Frutta secca e semi': 20, Condimenti: 10, 'Dolci e snack': 30, Bevande: 200, 'Erbe e spezie': 1,
  }
  if (/salumi/.test(f.cat) && f.kcal > 140) return { qty: 50, unit: 'g' }
  return { qty: portion[f.cat] ?? 100, unit: 'g' }
}

// ------------------------------------------------------------ what suits each meal

const PICKS: Record<'colazione' | 'spuntino' | 'pasto', string[]> = {
  colazione: ['latte', 'bevanda di', 'yogurt', 'skyr', 'kefir', 'fiocchi d', 'muesli', 'granola', 'cornflakes', 'fette biscottate', 'pane integrale', 'pane di segale', 'pane in cassetta', 'gallette', 'marmellata', 'miele', 'burro di arachidi', 'crema spalmabile', 'ricotta', 'uova', 'albume', 'frutti di bosco', 'banana', 'mela', 'kiwi', 'fragole', 'mirtilli', 'caffe', 'te', 'succo d', 'cornetto', 'biscotti', 'torta da forno', 'proteine in polvere', 'semi di chia', 'cacao amaro', 'avocado', 'prosciutto cotto', 'sciroppo d'],
  spuntino: ['yogurt', 'skyr', 'kefir', 'fiocchi di latte', 'mandorle', 'noci', 'nocciole', 'anacardi', 'pistacchi', 'frutta secca', 'crackers', 'gallette', 'grissini', 'barretta', 'cioccolato fondente', 'hummus', 'grana', 'parmigiano', 'bresaola', 'mela', 'banana', 'pera', 'kiwi', 'arancia', 'mandarini', 'frutti di bosco', 'fragole', 'uva', 'carote', 'edamame', 'proteine in polvere', 'te', 'caffe', 'biscotti secchi', 'pane integrale'],
  pasto: ['petto di pollo', 'fesa di tacchino', 'manzo magro', 'hamburger di manzo', 'bresaola', 'salmone', 'merluzzo', 'tonno', 'orata', 'branzino', 'gamberi', 'uova', 'mozzarella', 'ricotta', 'pasta', 'riso', 'farro', 'quinoa', 'cous cous', 'gnocchi', 'patate', 'pane integrale', 'piadina', 'lenticchie', 'ceci', 'fagioli', 'piselli', 'tofu', 'insalata mista', 'rucola', 'pomodori', 'zucchine', 'melanzane', 'peperoni', 'broccoli', 'spinaci', 'fagiolini', 'carote', 'finocchi', 'verdure miste', 'olio extravergine', 'parmigiano', 'grana'],
}
const CATS: Record<'colazione' | 'spuntino' | 'pasto', Food['cat'][]> = {
  colazione: ['Uova e latte', 'Pane e cereali', 'Frutta'],
  spuntino: ['Frutta', 'Frutta secca e semi', 'Uova e latte'],
  pasto: ['Carne e salumi', 'Pesce', 'Pasta e riso', 'Legumi e proteine vegetali', 'Verdura', 'Formaggi'],
}
const kindOf = (meal: string) => (meal === 'colazione' ? 'colazione' : meal === 'spuntino' || meal === 'merenda' ? 'spuntino' : 'pasto')
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ')

/** How well a food suits a meal: ≥2 typical (higher = more typical), 1 right category, 0 other. */
export function mealFit(f: Food, meal: string): number {
  const k = kindOf(meal)
  const n = plain(f.name)
  if (n.startsWith('latte di cocco')) return 0
  const i = PICKS[k].findIndex((p) => { const q = plain(p); return n === q || n.startsWith(q + ' ') })
  if (i >= 0) return 2 + 0.9 * (1 - i / PICKS[k].length) // typical: in the order above
  return CATS[k].includes(f.cat) ? 1 : 0
}

/** Recipe meal kinds for a meal of the day (merenda = spuntino). */
export const recipeMealKind = (meal: string) => (meal === 'merenda' ? 'spuntino' : meal)
