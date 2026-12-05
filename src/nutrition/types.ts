import type { Base } from '../db'

export type Meal = 'colazione' | 'spuntino' | 'pranzo' | 'merenda' | 'cena'

export const MEALS: { key: Meal; label: string }[] = [
  { key: 'colazione', label: 'Colazione' },
  { key: 'spuntino', label: 'Spuntino' },
  { key: 'pranzo', label: 'Pranzo' },
  { key: 'merenda', label: 'Merenda' },
  { key: 'cena', label: 'Cena' },
]

export const mealLabel = (m: Meal) => MEALS.find((x) => x.key === m)?.label ?? m

/** When a meal is over (minutes from midnight): after this it no longer counts for the shopping list. */
export const MEAL_END: Record<Meal, number> = { colazione: 10 * 60, spuntino: 11 * 60 + 30, pranzo: 14 * 60 + 30, merenda: 17 * 60 + 30, cena: 21 * 60 + 30 }

/** Meal already eaten (date in the past, or today and its time is over). `today` is YYYY-MM-DD. */
export function isPastMeal(date: string, meal: string, today: string, nowMin: number): boolean {
  if (date < today) return true
  if (date > today) return false
  return nowMin >= (MEAL_END[meal as Meal] ?? 24 * 60)
}

/** Which meals the shopping list covers: today only, the rest of the week, or the rest of the week plus the next. */
export type ShopRange = 'oggi' | 'settimana' | '2settimane'

/** One food with its quantity, e.g. 80 g pasta. qty null = q.b. */
export interface Choice {
  food: string
  qty: number | null
  unit: string
}

/** An item is a group of equivalent choices: "80 g pasta OR 100 g riso OR 160 g pane". */
export interface PlanItem {
  id: string
  choices: Choice[]
}

export interface PlanOption {
  id: string
  label: string
  items: PlanItem[]
}

export interface PlanSlot {
  meal: Meal
  options: PlanOption[]
}

export interface PlanDay {
  id: string
  label: string
  slots: PlanSlot[]
}

export interface Plan extends Base {
  name: string
  active: boolean
  days: PlanDay[]
  /** Plan day used on each weekday, Monday..Sunday. null = first day. */
  weekMap: (string | null)[]
  notes?: string
}

export interface MenuSlot {
  date: string // YYYY-MM-DD
  meal: Meal
  dayId: string
  optionId: string | null
  /** chosen choice index for each item of the option, by item id */
  picks: Record<string, number>
  locked?: boolean
  reasons?: string[]
  recipeId?: string | null
}

/** id = Monday of the week (YYYY-MM-DD) */
export interface WeekMenu extends Base {
  planId: string
  slots: MenuSlot[]
}

export interface ShopItem {
  id: string
  key: string // normalized food|unit
  name: string
  qty: number | null
  unit: string
  aisle: string
  checked: boolean
  manual: boolean
}

/** id = Monday of the week */
export interface ShoppingList extends Base {
  items: ShopItem[]
  fromDate?: string // legacy (v≤1.5)
  range?: ShopRange
  generatedAt?: number
}

/** Per-food overrides (aisle etc.). id = normalized food name */
export interface FoodInfo extends Base {
  name: string
  aisle: string
}
