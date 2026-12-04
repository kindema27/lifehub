import type { Base } from '../db'
import type { Meal } from '../nutrition/types'
import type { FoodCat } from './foods'

/** Something eaten in a meal: a food in grams or pieces, or a recipe in portions. */
export interface FoodEntry {
  id: string
  kind: 'food' | 'recipe'
  ref: string // food id or recipe id
  name: string
  qty: number
  unit: string // 'g' | 'pz' | 'porzioni'
}

/** Foods added to a meal of a day. id = `${date}|${meal}` */
export interface MealLog extends Base {
  date: string
  meal: Meal
  items: FoodEntry[]
}

/** A food created by the user, values per 100 g. */
export interface MyFood extends Base {
  name: string
  cat: FoodCat
  kcal: number
  p: number
  c: number
  f: number
  pz?: { g: number; label: string }
}
