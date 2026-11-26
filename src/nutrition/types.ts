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
  fromDate?: string
  generatedAt?: number
}

/** Per-food overrides (aisle etc.). id = normalized food name */
export interface FoodInfo extends Base {
  name: string
  aisle: string
}
