import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { alive, db, newId } from '../db'
import { normalize, guessAisle } from '../nutrition/catalog'
import { itemKey, normUnit, sortShopping } from '../nutrition/shopping'
import { getSetting, setSetting, useSetting } from '../settings'
import { builtinRecipes } from './catalog'
import { scale } from './logic'
import type { MyRecipe, Recipe } from './types'

export function useMyRecipes(): Recipe[] {
  return useLiveQuery(async () => alive(await db.myRecipes.toArray()).map((r) => ({ ...r, mine: true })), []) ?? []
}

export function useAllRecipes(): Recipe[] {
  const mine = useMyRecipes()
  return useMemo(() => [...mine, ...builtinRecipes()], [mine])
}

export function useRecipe(id: string): Recipe | null | undefined {
  const builtin = builtinRecipes().find((r) => r.id === id)
  const mine = useLiveQuery(async () => (builtin ? null : (await db.myRecipes.get(id)) ?? null), [id])
  if (builtin) return builtin
  if (mine === undefined) return undefined
  return mine && !mine.deletedAt ? { ...mine, mine: true } : null
}

export function useFavorites() {
  return useSetting('recipes').favorites
}

export async function toggleFavorite(id: string) {
  const s = await getSetting('recipes')
  const favorites = s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id]
  await setSetting('recipes', { favorites })
}

export async function saveMyRecipe(r: Omit<MyRecipe, 'id' | 'updatedAt'> & { id?: string }) {
  const id = r.id ?? newId()
  await db.myRecipes.put({ ...r, id, mine: true, updatedAt: Date.now() } as MyRecipe)
  return id
}

export async function deleteMyRecipe(id: string) {
  const now = Date.now()
  await db.myRecipes.update(id, { deletedAt: now, updatedAt: now })
}

/** Add a recipe's ingredients (scaled) to the shopping list of a week, summing with what's there. */
export async function addRecipeToShopping(weekId: string, r: Recipe, portions: number) {
  const l = await db.shoppingLists.get(weekId)
  const items = l && !l.deletedAt ? [...l.items] : []
  const foods = alive(await db.foods.toArray())
  for (const i of scale(r.ingredients, portions)) {
    if (/^sale|^pepe|^acqua/i.test(i.food)) continue
    const unit = i.qty == null ? 'q.b.' : normUnit(i.unit || 'g')
    const key = itemKey(i.food, unit)
    const cur = items.find((x) => x.key === key)
    if (cur) {
      if (cur.qty != null && i.qty != null) cur.qty = Math.round((cur.qty + i.qty) * 10) / 10
      cur.checked = false
    } else {
      const aisle = foods.find((f) => f.id === normalize(i.food))?.aisle ?? guessAisle(i.food)
      items.push({ id: newId(), key, name: i.food, qty: i.qty, unit, aisle, checked: false, manual: true })
    }
  }
  await db.shoppingLists.put({ ...(l ?? { id: weekId }), id: weekId, items: sortShopping(items), updatedAt: Date.now(), deletedAt: null })
}
