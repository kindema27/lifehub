// Nutrition data access and actions (Dexie).
import { useLiveQuery } from 'dexie-react-hooks'
import { db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { getSetting } from '../settings'
import { normalize } from './catalog'
import { parsePlanText } from './parse'
import { SAMPLE_PLAN_TEXT } from './sample'
import { buildShopping, itemKey, mergeShopping, sortShopping, type ExtraLine } from './shopping'
import { builtinRecipes } from '../recipes/catalog'
import { addDays, generateWeek, mondayOf } from './variety'
import { isPastMeal, type MenuSlot, type Plan, type PlanDay, type ShopItem, type ShopRange, type WeekMenu } from './types'

export const todayKey = () => dateKey()
export const thisMonday = () => mondayOf(dateKey())

export function useActivePlan(): Plan | null | undefined {
  return useLiveQuery(async () => {
    const all = (await db.plans.toArray()).filter((p) => !p.deletedAt)
    return all.find((p) => p.active) ?? all[0] ?? null
  }, [])
}

export function usePlans(): Plan[] {
  return useLiveQuery(async () => (await db.plans.toArray()).filter((p) => !p.deletedAt), []) ?? []
}

export async function activePlan(): Promise<Plan | null> {
  const all = (await db.plans.toArray()).filter((p) => !p.deletedAt)
  return all.find((p) => p.active) ?? all[0] ?? null
}

export async function savePlan(plan: Plan) {
  const now = Date.now()
  if (plan.active) {
    const others = (await db.plans.toArray()).filter((p) => p.id !== plan.id && p.active && !p.deletedAt)
    for (const o of others) await db.plans.update(o.id, { active: false, updatedAt: now })
  }
  await db.plans.put({ ...plan, updatedAt: now })
}

export async function deletePlan(id: string) {
  const now = Date.now()
  await db.plans.update(id, { deletedAt: now, updatedAt: now, active: false })
}

export function emptyDay(label = 'Giorno tipo'): PlanDay {
  return { id: newId(), label, slots: [] }
}

export function newPlan(name = 'Il mio piano', days?: PlanDay[], weekMap?: (string | null)[]): Plan {
  return {
    id: newId(),
    name,
    active: true,
    days: days ?? [emptyDay()],
    weekMap: weekMap ?? [null, null, null, null, null, null, null],
    updatedAt: Date.now(),
  }
}

export async function loadSamplePlan() {
  const p = parsePlanText(SAMPLE_PLAN_TEXT)
  const plan = newPlan('Piano di esempio', p.days, p.weekMap)
  plan.notes = 'Esempio per provare l’app: sostituiscilo con il piano del nutrizionista.'
  await savePlan(plan)
  await generateAndSaveWeek(thisMonday(), { seed: Date.now() })
  return plan
}

// ---------- week menu ----------

export function useWeekMenu(weekId: string) {
  return useLiveQuery(async () => {
    const w = await db.weekMenus.get(weekId)
    return w && !w.deletedAt ? w : null
  }, [weekId])
}

async function historyBefore(weekId: string): Promise<MenuSlot[]> {
  const prev = await db.weekMenus.get(addDays(weekId, -7))
  return prev && !prev.deletedAt ? prev.slots : []
}

export async function generateAndSaveWeek(weekId: string, opts: { seed?: number; onlyDates?: string[] } = {}) {
  const plan = await activePlan()
  if (!plan) throw new Error('Nessun piano attivo')
  const settings = await getSetting('nutrition')
  const existing = await db.weekMenus.get(weekId)
  const keep = existing && !existing.deletedAt && existing.planId === plan.id ? existing.slots : []
  const slots = generateWeek({
    plan,
    weekStart: weekId,
    history: await historyBefore(weekId),
    keep,
    onlyDates: opts.onlyDates,
    settings,
    seed: opts.seed ?? Date.now(),
  })
  const menu: WeekMenu = { id: weekId, planId: plan.id, slots, updatedAt: Date.now(), deletedAt: null }
  await db.weekMenus.put(menu)
  await refreshShopping(weekId, { onlyIfExists: true })
  return menu
}

export async function updateSlot(weekId: string, date: string, meal: string, patch: Partial<MenuSlot>) {
  const w = await db.weekMenus.get(weekId)
  if (!w) return
  const slots = w.slots.map((s) => (s.date === date && s.meal === meal ? { ...s, ...patch, reasons: patch.optionId !== undefined ? [] : s.reasons } : s))
  await db.weekMenus.put({ ...w, slots, updatedAt: Date.now() })
  await refreshShopping(weekId, { onlyIfExists: true })
}

/** Re-roll a single slot keeping everything else. */
export async function rerollSlot(weekId: string, date: string, meal: string) {
  const w = await db.weekMenus.get(weekId)
  const plan = await activePlan()
  if (!w || !plan) return
  const settings = await getSetting('nutrition')
  const others = w.slots.filter((s) => !(s.date === date && s.meal === meal)).map((s) => ({ ...s, locked: true }))
  const current = w.slots.find((s) => s.date === date && s.meal === meal)
  for (let attempt = 0; attempt < 6; attempt++) {
    const slots = generateWeek({ plan, weekStart: weekId, history: await historyBefore(weekId), keep: others, settings, seed: Date.now() + attempt * 7919 })
    const fresh = slots.find((s) => s.date === date && s.meal === meal)
    if (fresh && (fresh.optionId !== current?.optionId || JSON.stringify(fresh.picks) !== JSON.stringify(current?.picks) || attempt === 5)) {
      const merged = w.slots.map((s) => (s.date === date && s.meal === meal ? { ...fresh, locked: s.locked } : s))
      await db.weekMenus.put({ ...w, slots: merged, updatedAt: Date.now() })
      await refreshShopping(weekId, { onlyIfExists: true })
      return
    }
  }
}

// ---------- shopping ----------

export function useShopping(weekId: string) {
  return useLiveQuery(async () => {
    const l = await db.shoppingLists.get(weekId)
    return l && !l.deletedAt ? l : null
  }, [weekId])
}

async function aisleOverrides() {
  const foods = (await db.foods.toArray()).filter((f) => !f.deletedAt)
  const map = new Map(foods.map((f) => [f.id, f.aisle]))
  return (food: string) => map.get(normalize(food))
}

/** Foods and recipes added by hand to the meals of a week, as shopping lines. */
async function mealExtras(weekId: string, nDays = 7): Promise<ExtraLine[]> {
  const days = Array.from({ length: nDays }, (_, i) => addDays(weekId, i))
  const logs = (await db.mealLogs.where('date').anyOf(days).toArray()).filter((l) => !l.deletedAt)
  if (!logs.length) return []
  const mine = (await db.myRecipes.toArray()).filter((r) => !r.deletedAt)
  const recipes = new Map([...builtinRecipes(), ...mine].map((r) => [r.id, r]))
  const out: ExtraLine[] = []
  for (const l of logs)
    for (const e of l.items) {
      if (e.kind === 'food') out.push({ date: l.date, meal: l.meal, food: e.name, qty: e.qty, unit: e.unit })
      else {
        const r = recipes.get(e.ref)
        for (const i of r?.ingredients ?? []) out.push({ date: l.date, meal: l.meal, food: i.food, qty: i.qty == null ? null : Math.round(i.qty * e.qty * 10) / 10, unit: i.unit })
      }
    }
  return out
}

export async function refreshShopping(weekId: string, opts: { range?: ShopRange; onlyIfExists?: boolean; chained?: boolean } = {}) {
  const existing = await db.shoppingLists.get(weekId)
  if (opts.onlyIfExists && (!existing || existing.deletedAt)) {
    if (!opts.chained) await refreshPrevTwoWeeks(weekId)
    return
  }
  const now = new Date()
  const today = todayKey()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const isCurrent = weekId === mondayOf(today)
  let range: ShopRange = opts.range ?? existing?.range ?? 'settimana'
  if (range === 'oggi' && !isCurrent) range = 'settimana'
  const weeks = range === '2settimane' ? [weekId, addDays(weekId, 7)] : [weekId]
  const include = (date: string, meal: string) => !isPastMeal(date, meal, today, nowMin) && (range !== 'oggi' || date === today)
  const slots: MenuSlot[] = []
  let plan: Plan | null = null
  for (const w of weeks) {
    const menu = await db.weekMenus.get(w)
    if (!menu || menu.deletedAt) continue
    const p = (await db.plans.get(menu.planId)) ?? null
    if (!p) continue
    // both weeks normally use the same plan; slots of another plan are resolved with theirs
    if (!plan) plan = p
    if (p.id === plan.id) slots.push(...menu.slots)
  }
  const extra = await mealExtras(weekId, weeks.length * 7)
  const fresh = slots.length || extra.length ? buildShopping(slots, plan, { include, aisleOverride: await aisleOverrides(), extra }) : []
  const items = mergeShopping(existing && !existing.deletedAt ? existing.items : [], fresh)
  await db.shoppingLists.put({ id: weekId, items, range, generatedAt: Date.now(), updatedAt: Date.now(), deletedAt: null })
  if (opts.onlyIfExists && !opts.chained) await refreshPrevTwoWeeks(weekId)
}

/** A change in a week also changes last week's list when that one covers two weeks. */
async function refreshPrevTwoWeeks(weekId: string) {
  const prev = addDays(weekId, -7)
  const l = await db.shoppingLists.get(prev)
  if (l && !l.deletedAt && l.range === '2settimane') await refreshShopping(prev, { onlyIfExists: true, chained: true })
}

async function patchList(weekId: string, fn: (items: ShopItem[]) => ShopItem[]) {
  const l = await db.shoppingLists.get(weekId)
  const items = l && !l.deletedAt ? l.items : []
  await db.shoppingLists.put({ ...(l ?? { id: weekId }), id: weekId, items: fn(items), updatedAt: Date.now(), deletedAt: null })
}

export const toggleItem = (weekId: string, key: string) =>
  patchList(weekId, (items) => items.map((i) => (i.key === key ? { ...i, checked: !i.checked } : i)))

export const addManualItem = (weekId: string, name: string, aisle = 'Casa e altro') =>
  patchList(weekId, (items) => {
    const key = itemKey(name, '') + '|m'
    if (items.some((i) => i.key === key)) return items
    return sortShopping([...items, { id: newId(), key, name: name.trim(), qty: null, unit: '', aisle, checked: false, manual: true }])
  })

export const removeItem = (weekId: string, key: string) => patchList(weekId, (items) => items.filter((i) => i.key !== key))

export const clearChecked = (weekId: string) => patchList(weekId, (items) => items.filter((i) => !i.checked || !i.manual).map((i) => ({ ...i, checked: false })))

export async function setFoodAisle(weekId: string, food: string, aisle: string) {
  await db.foods.put({ id: normalize(food), name: food, aisle, updatedAt: Date.now() })
  await patchList(weekId, (items) => sortShopping(items.map((i) => (normalize(i.name) === normalize(food) ? { ...i, aisle } : i))))
}

export function useTodayMeals() {
  const day = todayKey()
  const weekId = mondayOf(day)
  return useLiveQuery(async () => {
    const [w, plan] = await Promise.all([db.weekMenus.get(weekId), activePlan()])
    if (!plan) return { plan: null, slots: [] as MenuSlot[], weekId }
    const slots = w && !w.deletedAt ? w.slots.filter((s) => s.date === day) : []
    return { plan, slots, weekId }
  }, [day])
}
