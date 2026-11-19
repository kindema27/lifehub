import { describe, expect, it } from 'vitest'
import { guessAisle, proteinGroup } from './catalog'
import { parseChoice, parseLine, parsePlanText } from './parse'
import { SAMPLE_PLAN_TEXT } from './sample'
import { buildShopping, formatQty, mergeShopping } from './shopping'
import { addDays, generateWeek, mondayOf, type VarietySettings } from './variety'
import type { Plan } from './types'

const settings: VarietySettings = {
  rotationDays: 3,
  targets: { pesce: 3, legumi: 3, 'carne bianca': 2 },
  avoidSameLunchDinner: true,
  excluded: [],
  favorites: [],
}

function samplePlan(): Plan {
  const p = parsePlanText(SAMPLE_PLAN_TEXT)
  return { id: 'p1', name: 'Esempio', active: true, days: p.days, weekMap: p.weekMap, updatedAt: 0 }
}

describe('catalog', () => {
  it('aisles without keyword collisions', () => {
    expect(guessAisle('Peperoni')).toBe('Frutta e verdura')
    expect(guessAisle('Carote')).toBe('Frutta e verdura')
    expect(guessAisle('Melanzane')).toBe('Frutta e verdura')
    expect(guessAisle('Pasta integrale')).toBe('Pane e cereali')
    expect(guessAisle('Burro di arachidi')).toBe('Dispensa')
    expect(guessAisle('Latte parzialmente scremato')).toBe('Latticini e uova')
    expect(guessAisle('Tonno al naturale')).toBe('Legumi e conserve')
    expect(guessAisle('Salmone')).toBe('Pesce')
    expect(guessAisle('Fagiolini')).toBe('Frutta e verdura')
  })
  it('protein groups', () => {
    expect(proteinGroup('Lenticchie rosse')).toBe('legumi')
    expect(proteinGroup('Petto di pollo')).toBe('carne bianca')
    expect(proteinGroup('Bresaola')).toBe('salumi')
    expect(proteinGroup('Pesche')).toBeNull()
    expect(proteinGroup('Fagiolini')).toBeNull()
  })
})

describe('parser', () => {
  it('parses quantity and units', () => {
    expect(parseChoice('- 80 g di pasta integrale')).toEqual({ food: 'Pasta integrale', qty: 80, unit: 'g' })
    expect(parseChoice('Olio extravergine q.b.')).toEqual({ food: 'Olio extravergine', qty: null, unit: 'q.b.' })
    expect(parseChoice('uova 2')).toEqual({ food: 'Uova', qty: 2, unit: 'pz' })
    expect(parseChoice('2 uova')).toEqual({ food: 'Uova', qty: 2, unit: 'pz' })
  })
  it('splits equivalents and items', () => {
    const items = parseLine('pasta 80 g oppure riso 80 g, ceci 150 g')
    expect(items).toHaveLength(2)
    expect(items[0].choices.map((c) => c.food)).toEqual(['Pasta', 'Riso'])
    expect(items[1].choices[0]).toEqual({ food: 'Ceci', qty: 150, unit: 'g' })
  })
  it('parses the sample plan', () => {
    const p = parsePlanText(SAMPLE_PLAN_TEXT)
    expect(p.days).toHaveLength(1)
    const meals = p.days[0].slots.map((s) => [s.meal, s.options.length])
    expect(meals).toEqual([['colazione', 3], ['spuntino', 3], ['pranzo', 4], ['merenda', 2], ['cena', 5]])
    expect(p.skipped).toEqual([])
  })
  it('parses weekdays and meals on the same line', () => {
    const p = parsePlanText('Lunedì\nPranzo: riso 80 g, pollo 150 g\nCena: merluzzo 200 g\nMartedì\nPranzo: pasta 80 g')
    expect(p.days.map((d) => d.label)).toEqual(['Lunedì', 'Martedì'])
    expect(p.weekMap[0]).toBe(p.days[0].id)
    expect(p.weekMap[1]).toBe(p.days[1].id)
    expect(p.days[0].slots[0].options[0].items).toHaveLength(2)
  })
})

describe('variety', () => {
  it('week helpers', () => {
    expect(mondayOf('2026-11-19')).toBe('2026-11-16')
    expect(mondayOf('2026-11-22')).toBe('2026-11-16')
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01')
  })

  it('fills every meal of every day and is deterministic', () => {
    const plan = samplePlan()
    const a = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings, seed: 7 })
    const b = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings, seed: 7 })
    expect(a).toHaveLength(35)
    expect(a).toEqual(b)
  })

  it('does not repeat the same lunch on consecutive days', () => {
    const plan = samplePlan()
    const w = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings, seed: 3 })
    const lunches = w.filter((s) => s.meal === 'pranzo').map((s) => s.optionId)
    for (let i = 1; i < lunches.length; i++) expect(lunches[i]).not.toBe(lunches[i - 1])
    const dinners = w.filter((s) => s.meal === 'cena').map((s) => s.optionId)
    for (let i = 1; i < dinners.length; i++) expect(dinners[i]).not.toBe(dinners[i - 1])
  })

  it('respects excluded foods', () => {
    const plan = samplePlan()
    const w = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings: { ...settings, excluded: ['salmone', 'merluzzo'] }, seed: 1 })
    const lunchOpt4 = plan.days[0].slots.find((s) => s.meal === 'pranzo')!.options[3].id
    expect(w.some((s) => s.optionId === lunchOpt4)).toBe(false)
  })

  it('keeps locked slots', () => {
    const plan = samplePlan()
    const first = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings, seed: 1 })
    const locked = { ...first[2], locked: true }
    const again = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings, seed: 99, keep: [locked] })
    expect(again[2]).toEqual(locked)
  })
})

describe('shopping', () => {
  it('aggregates by food and unit, keeps manual and checked items', () => {
    const plan = samplePlan()
    const w = generateWeek({ plan, weekStart: '2026-11-16', history: [], settings, seed: 5 })
    const list = buildShopping(w, plan)
    const oil = list.find((i) => i.name === 'Olio extravergine')!
    const oilUses = w.filter((s) => (s.meal === 'pranzo' || s.meal === 'cena')).length
    expect(oil.qty).toBe(oilUses * 10)
    expect(list[0].aisle).toBe('Frutta e verdura')
    const merged = mergeShopping(
      [{ ...oil, checked: true }, { id: 'm', key: 'detersivo|', name: 'Detersivo', qty: null, unit: '', aisle: 'Casa e altro', checked: false, manual: true }],
      list,
    )
    expect(merged.find((i) => i.key === oil.key)?.checked).toBe(true)
    expect(merged.some((i) => i.name === 'Detersivo')).toBe(true)
  })
  it('formats quantities', () => {
    expect(formatQty(1400, 'g')).toBe('1,4 kg')
    expect(formatQty(200, 'ml')).toBe('200 ml')
    expect(formatQty(null, 'q.b.')).toBe('q.b.')
  })
})
