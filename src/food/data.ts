import { refreshShopping } from '../nutrition/data'
import { mondayOf } from '../nutrition/variety'
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { alive, db, newId } from '../db'
import { useAllRecipes } from '../recipes/data'
import type { Meal } from '../nutrition/types'
import { FOODS, type Food } from './foods'
import { buildIndex } from './logic'
import type { Ctx } from './meals'
import type { FoodEntry, MealLog, MyFood } from './types'

export const logId = (date: string, meal: Meal) => `${date}|${meal}`

export const useMyFoods = (): MyFood[] => useLiveQuery(async () => alive(await db.myFoods.toArray()), []) ?? []

/** Every food (database + yours), the search index and recipes by id. */
export function useFoodCtx(): Ctx & { foods: Food[] } {
  const mine = useMyFoods()
  const recipes = useAllRecipes()
  return useMemo(() => {
    const own: Food[] = mine.map((m) => ({ id: m.id, name: m.name, cat: m.cat, kcal: m.kcal, p: m.p, c: m.c, f: m.f, pz: m.pz, mine: true }))
    const foods = [...own, ...FOODS]
    return { foods, idx: buildIndex(foods), foodById: new Map(foods.map((f) => [f.id, f])), recipeById: new Map(recipes.map((r) => [r.id, r])) }
  }, [mine, recipes])
}

export function useMealLogs(dates: string[]): MealLog[] {
  const key = dates.join(',')
  return useLiveQuery(async () => alive(await db.mealLogs.where('date').anyOf(dates).toArray()), [key]) ?? []
}

async function patchLog(date: string, meal: Meal, fn: (items: FoodEntry[]) => FoodEntry[]) {
  const id = logId(date, meal)
  const cur = await db.mealLogs.get(id)
  const items = fn(cur && !cur.deletedAt ? cur.items : [])
  await db.mealLogs.put({ id, date, meal, items, updatedAt: Date.now(), deletedAt: null })
  void refreshShopping(mondayOf(date), { onlyIfExists: true })
}

export const addEntry = (date: string, meal: Meal, e: Omit<FoodEntry, 'id'>) => patchLog(date, meal, (items) => [...items, { ...e, id: newId() }])
export const updateEntry = (date: string, meal: Meal, id: string, patch: Partial<FoodEntry>) => patchLog(date, meal, (items) => items.map((x) => (x.id === id ? { ...x, ...patch } : x)))
export const removeEntry = (date: string, meal: Meal, id: string) => patchLog(date, meal, (items) => items.filter((x) => x.id !== id))

/** Copy all foods of a day's meal to another day (e.g. "same lunch tomorrow"). */
export async function copyMeal(from: string, to: string, meal: Meal) {
  const src = await db.mealLogs.get(logId(from, meal))
  if (!src || src.deletedAt || !src.items.length) return
  await patchLog(to, meal, (items) => [...items, ...src.items.map((x) => ({ ...x, id: newId() }))])
}

/** Recently used foods and recipes (most recent first, no duplicates). */
export function useRecentEntries(limit = 12): FoodEntry[] {
  return (
    useLiveQuery(async () => {
      const logs = alive(await db.mealLogs.orderBy('updatedAt').reverse().limit(40).toArray())
      const seen = new Set<string>()
      const out: FoodEntry[] = []
      for (const l of logs) for (const e of [...l.items].reverse()) {
        const k = `${e.kind}:${e.ref}`
        if (seen.has(k)) continue
        seen.add(k)
        out.push(e)
      }
      return out.slice(0, limit)
    }, [limit]) ?? []
  )
}

export async function saveMyFood(f: Omit<MyFood, 'id' | 'updatedAt'> & { id?: string }): Promise<string> {
  const id = f.id ?? 'my-' + newId()
  await db.myFoods.put({ ...f, id, updatedAt: Date.now(), deletedAt: null })
  return id
}
