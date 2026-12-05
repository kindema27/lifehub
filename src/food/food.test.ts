import { describe, expect, it } from 'vitest'
import { builtinRecipes } from '../recipes/catalog'
import { FOODS } from './foods'
import { findFood, gramsOf, lineMacros, macrosOf, norm, searchFoods, sumM } from './logic'

describe('database alimenti', () => {
  it('has unique ids and plausible energy (4/4/9 rule within 25%)', () => {
    const ids = new Set(FOODS.map((f) => f.id))
    expect(ids.size).toBe(FOODS.length)
    expect(FOODS.length).toBeGreaterThan(230)
    for (const f of FOODS) {
      if (f.kcal < 30 || f.cat === 'Bevande') continue // alcohol / tiny values
      const est = f.p * 4 + f.c * 4 + f.f * 9 + (f.fib ?? 0) * 2
      expect(Math.abs(est - f.kcal) / f.kcal, f.name).toBeLessThan(0.25)
    }
  })
  it('finds foods from free text', () => {
    expect(findFood('Bistecca di pollo')?.name).toBe('Petto di pollo')
    expect(findFood('Spaghetti')?.name).toBe('Pasta')
    expect(findFood('Yogurt greco 0%')?.name).toBe('Yogurt greco 0%')
    expect(findFood('yogurt greco')?.name).toBe('Yogurt greco')
    expect(findFood('Petto di pollo alla piastra')?.name).toBe('Petto di pollo')
    expect(findFood('Fiocchi d’avena')?.name).toBe('Fiocchi d’avena')
    expect(findFood('zzz')).toBeNull()
  })
  it('converts units and computes macros', () => {
    const egg = findFood('Uova')!
    expect(gramsOf(2, 'pz', egg)).toBe(120)
    expect(gramsOf(1, 'uovo', egg)).toBe(60)
    expect(gramsOf(null, 'q.b.', egg)).toBe(0)
    expect(gramsOf(1, 'cucchiaio', findFood('Olio extravergine'))).toBe(10)
    expect(Math.round(macrosOf(egg, 120).kcal)).toBe(154)
    const meal = sumM([lineMacros('Petto di pollo', 150, 'g').m, lineMacros('Insalata', 80, 'g').m, lineMacros('Banana', 1, 'pz').m])
    expect(Math.round(meal.kcal)).toBe(150 + 14 + 107)
    expect(Math.round(meal.p)).toBe(37)
  })
  it('every ingredient of the recipe book is in the database', () => {
    const missing = new Set<string>()
    for (const r of builtinRecipes()) for (const i of r.ingredients) if (!findFood(i.food)) missing.add(i.food)
    expect([...missing]).toEqual([])
  })
  it('search ranks by name start', () => {
    expect(searchFoods('pol', FOODS).slice(0, 3).map((f) => f.name)).toContain('Polenta (farina di mais)')
    expect(searchFoods('pollo', FOODS)[0].name).toBe('Petto di pollo')
    expect(norm('Fiocchi d’avena')).toBe('fiocchi d avena')
  })
})

describe('v1.5 meals', () => {
  it('foods added to meals go into the shopping list, recipes as ingredients', async () => {
    const { buildShopping } = await import('../nutrition/shopping')
    const items = buildShopping([], null, { extra: [
      { date: '2026-12-01', food: 'Petto di pollo', qty: 150, unit: 'g' },
      { date: '2026-12-02', food: 'Petto di pollo', qty: 100, unit: 'g' },
      { date: '2026-12-02', food: 'Banana', qty: 1, unit: 'pz' },
    ], fromDate: '2026-12-02' })
    expect(items.find((i) => i.name === 'Petto di pollo')?.qty).toBe(100)
    expect(items.some((i) => i.name === 'Banana')).toBe(true)
  })
  it('every recipe has a plausible portion', async () => {
    const { portionMacros } = await import('../recipes/logic')
    for (const r of builtinRecipes()) {
      const m = portionMacros(r)
      expect(m.kcal, r.title).toBeGreaterThan(60)
      expect(m.kcal, r.title).toBeLessThan(1000)
    }
    expect(builtinRecipes().length).toBeGreaterThan(450)
  })
})

describe('v1.6 shopping range', () => {
  it('meals already eaten (date and time) are left out', async () => {
    const { isPastMeal } = await import('../nutrition/types')
    const { buildShopping } = await import('../nutrition/shopping')
    const today = '2026-12-05'
    const at1635 = 16 * 60 + 35
    expect(isPastMeal('2026-12-04', 'cena', today, at1635)).toBe(true)
    expect(isPastMeal(today, 'pranzo', today, at1635)).toBe(true)
    expect(isPastMeal(today, 'merenda', today, at1635)).toBe(false)
    expect(isPastMeal('2026-12-06', 'colazione', today, at1635)).toBe(false)
    const include = (d: string, m: string) => !isPastMeal(d, m, today, at1635) && d === today
    const items = buildShopping([], null, { include, extra: [
      { date: today, meal: 'pranzo', food: 'Riso', qty: 80, unit: 'g' },
      { date: today, meal: 'cena', food: 'Salmone', qty: 150, unit: 'g' },
      { date: '2026-12-06', meal: 'pranzo', food: 'Pasta', qty: 80, unit: 'g' },
    ] })
    expect(items.map((i) => i.name)).toEqual(['Salmone'])
  })
})
