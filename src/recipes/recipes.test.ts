import { describe, expect, it } from 'vitest'
import { builtinRecipes } from './catalog'
import { filterRecipes, matchRecipes, parseRecipeText, scale, tagsOf } from './logic'

const all = builtinRecipes()
const byTitle = (t: string) => all.find((r) => r.title === t)!

describe('catalog', () => {
  it('is large, unique and well formed', () => {
    expect(all.length).toBeGreaterThan(250)
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length)
    for (const r of all) {
      expect(r.ingredients.length).toBeGreaterThan(0)
      expect(r.steps.length).toBeGreaterThan(0)
      expect(r.meals.length).toBeGreaterThan(0)
      expect(r.title).not.toMatch(/undefined/)
      r.steps.forEach((s) => expect(s).not.toMatch(/undefined|\$\{/))
    }
  })
  it('covers every meal with many options', () => {
    for (const m of ['colazione', 'spuntino', 'pranzo', 'cena'] as const) expect(all.filter((r) => r.meals.includes(m)).length).toBeGreaterThan(m === 'pranzo' || m === 'cena' ? 200 : 14)
  })
})

describe('tags', () => {
  it('vegetarian / vegan / quick', () => {
    expect(tagsOf(byTitle('Spaghetti al pomodoro e basilico'))).toEqual(expect.arrayContaining(['vegetariana', 'vegana']))
    expect(tagsOf(byTitle('Pasta integrale con zucchine e menta'))).toContain('vegetariana')
    expect(tagsOf(byTitle('Pasta integrale con zucchine e menta'))).not.toContain('vegana')
    expect(tagsOf(byTitle('Pasta integrale con tonno e pomodorini'))).not.toContain('vegetariana')
    expect(tagsOf(byTitle('Petto di pollo al curry con latte di cocco'))).toContain('proteica')
    expect(tagsOf(byTitle('Tofu al curry con latte di cocco'))).toContain('vegana')
  })
})

describe('search and matching', () => {
  it('filters by meal, course, tags and text', () => {
    const veg = filterRecipes(all, { q: 'ceci', meal: 'pranzo', course: 'tutte', tags: ['vegana'] })
    expect(veg.length).toBeGreaterThan(5)
    expect(veg.every((r) => r.meals.includes('pranzo'))).toBe(true)
    expect(filterRecipes(all, { q: '', meal: 'tutti', course: 'colazione', tags: [] }).every((r) => r.course === 'colazione')).toBe(true)
    expect(filterRecipes(all, { q: '', meal: 'tutti', course: 'tutte', tags: [], only: 'preferite', favorites: ['mela-e-mandorle'] }).map((r) => r.id)).toEqual(['mela-e-mandorle'])
  })
  it('finds recipes for the foods of a planned meal', () => {
    const m = matchRecipes(all, ['Pasta integrale', 'Lenticchie', 'Verdure di stagione', 'Olio extravergine'], 'pranzo')
    expect(m.length).toBeGreaterThan(0)
    expect(m[0].recipe.ingredients.some((i) => /lenticchie/i.test(i.food))).toBe(true)
    const fish = matchRecipes(all, ['Merluzzo', 'Patate', 'Fagiolini'], 'cena')
    expect(fish[0].recipe.title).toMatch(/Merluzzo/)
  })
  it('scales portions', () => {
    expect(scale([{ food: 'Riso', qty: 80, unit: 'g' }, { food: 'Sale', qty: null, unit: 'q.b.' }], 3)).toEqual([{ food: 'Riso', qty: 240, unit: 'g' }, { food: 'Sale', qty: null, unit: 'q.b.' }])
  })
})

describe('import', () => {
  it('parses pasted text', () => {
    const r = parseRecipeText('Torta di carote\nIngredienti\n- 200 g farina\n- 3 uova\n- 150 g carote\nPreparazione\n1. Grattugia le carote.\n2. Mescola tutto e cuoci 40 minuti.')
    expect(r.title).toBe('Torta di carote')
    expect(r.ingredients).toEqual([{ food: 'Farina', qty: 200, unit: 'g' }, { food: 'Uova', qty: 3, unit: 'pz' }, { food: 'Carote', qty: 150, unit: 'g' }])
    expect(r.steps).toHaveLength(2)
  })
})
