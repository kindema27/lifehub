import type { Base } from '../db'

export type Course = 'colazione' | 'primo' | 'secondo' | 'piatto unico' | 'insalata' | 'zuppa' | 'contorno' | 'spuntino' | 'dolce'
export type MealKind = 'colazione' | 'spuntino' | 'pranzo' | 'cena'
export type Tag = 'vegetariana' | 'vegana' | 'veloce' | 'proteica' | 'leggera' | 'di stagione'

export interface Ingredient {
  food: string
  qty: number | null // per 1 portion; null = q.b.
  unit: string
}

export interface Recipe {
  id: string
  title: string
  course: Course
  meals: MealKind[]
  minutes: number
  difficulty: 1 | 2 | 3
  ingredients: Ingredient[]
  steps: string[]
  months?: number[] // in season (1–12); empty = all year
  pairs?: string[] // suggested side dishes (titles)
  mine?: boolean
}

/** User-created recipe stored in the database. */
export interface MyRecipe extends Base, Omit<Recipe, 'id'> {}
