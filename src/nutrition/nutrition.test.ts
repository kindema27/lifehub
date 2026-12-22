import { describe, expect, it } from 'vitest'
import { guessAisle, proteinGroup } from './catalog'
import { dayHeading, parseChoice, parseFrequency, parseLine, parsePlanText } from './parse'
import { SAMPLE_PLAN_TEXT } from './sample'
import { PLAN_TEMPLATE, planToText } from './planText'
import { buildShopping, formatQty, mergeShopping, shoppingToText } from './shopping'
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

describe('parser: nutritionist format with day columns', () => {
  const TEXT = `Martedì - 1° giorno
Colazione
Tè in tazza
Biscotti integrali: 50g
Oppure: Fette biscottate integrali (50g), Cornflakes (50g)
Spuntino Matt.
Frutta fresca: 200g
Pranzo
Riso: 100g
Oppure: Riso basmati (90g), Riso integrale (100g)
Pesci di mare: 160g
Oppure Tonno sott'olio sgocciolato: 80g
Verdure fresche

2° GIORNO
Cena
Pizza

Frequenze settimanali
ALIMENTO  FREQUENZA SETTIMANALE
Carne bianca: 2-3 volte
Carne rossa <1 volta
Pesce fresco o surgelato: 3-4 volte
Pesce in scatola sgocciolato: 1 volta

Impegnati a…
• Bere almeno 2 L di acqua al giorno
• Evitare le fritture`
  it('reads days, alternatives, frequencies and rules', () => {
    const p = parsePlanText(TEXT)
    expect(p.days.map((d) => d.label)).toEqual(['Martedì', 'Giorno 2'])
    expect(p.weekMap[1]).toBe(p.days[0].id)
    const [col, spu, pra] = p.days[0].slots
    expect(spu.meal).toBe('spuntino')
    expect(spu.options[0].items).toHaveLength(1)
    expect(col.options[0].items[1].choices.map((c) => c.food)).toEqual(['Biscotti integrali', 'Fette biscottate integrali', 'Cornflakes'])
    const items = pra.options[0].items
    expect(items[0].choices[1]).toEqual({ food: 'Riso basmati', qty: 90, unit: 'g' })
    expect(items[1].choices[1]).toEqual({ food: "Tonno sott'olio sgocciolato", qty: 80, unit: 'g' })
    expect(items[2].choices[0]).toEqual({ food: 'Verdure fresche', qty: null, unit: '' })
    expect(p.targets).toEqual({ 'carne bianca': 3, 'carne rossa': 1, pesce: 5 })
    expect(p.notes.split('\n')).toEqual(['Bere almeno 2 L di acqua al giorno', 'Evitare le fritture'])
    expect(p.skipped).toEqual([])
  })
  it('day headings and frequencies', () => {
    expect(dayHeading('MERCOLEDÌ')).toEqual({ label: 'Mercoledì', weekday: 2, weekdays: [2] })
    expect(dayHeading('3° GIORNO')).toEqual({ label: 'Giorno 3', weekday: null, weekdays: [] })
    expect(dayHeading('Lunedì, Mercoledì e Venerdì - 1° giorno (Allenamento)')).toEqual({ label: 'Allenamento', weekday: null, weekdays: [0, 2, 4] })
    expect(dayHeading('Lunedì e pesce')).toBeNull()
    expect(dayHeading('Lunedì: pasta 80 g')).toBeNull()
    expect(parseFrequency('SALUMI (Bresaola, prosciutto crudo e cotto) <1 volta')).toEqual(['salumi', 1])
    expect(parseFrequency('Legumi freschi o in scatola 3-4 volte')).toEqual(['legumi', 4])
    expect(proteinGroup('Pesci di mare')).toBe('pesce')
    expect(proteinGroup('Formaggi freschi')).toBe('formaggi')
  })
})

const shape = (p: { days: Plan['days'] }) =>
  p.days.map((d) => [d.label, d.slots.map((s) => [s.meal, s.options.map((o) => o.items.map((i) => i.choices.map((c) => `${c.food}|${c.qty}|${c.unit}`)))])])

describe('plan as text', () => {
  it('the template parses into one example day and empty goals', () => {
    const p = parsePlanText(PLAN_TEMPLATE)
    expect(p.skipped).toEqual([])
    expect(p.days.map((d) => d.label)).toEqual(['Lunedì'])
    expect(p.weekMap).toEqual([p.days[0].id, null, null, null, null, null, null])
    const [col, , pra] = p.days[0].slots
    expect(col.options).toHaveLength(2)
    expect(col.options[0].items[0].choices[0]).toEqual({ food: 'Latte parzialmente scremato', qty: 200, unit: 'ml' })
    expect(pra.options[0].items[0].choices.map((c) => c.food)).toEqual(['Pasta di semola', 'Riso', 'Farro'])
    expect(Object.values(p.targets)).toEqual([0, 0, 0, 0, 0, 0, 0])
    expect(p.notes).toBe('')
  })
  it('export and re-import give back the same plan', () => {
    for (const text of [SAMPLE_PLAN_TEXT, PLAN_TEMPLATE]) {
      const a = parsePlanText(text)
      const plan: Plan = { id: 'x', name: 'Prova', active: true, days: a.days, weekMap: a.weekMap, notes: 'Bere 2 L di acqua\nNiente fritture', updatedAt: 0 }
      const b = parsePlanText(planToText(plan, { pesce: 4, 'carne bianca': 3, uova: 0 }))
      expect(shape(b)).toEqual(shape(a))
      expect(b.weekMap.map((id) => b.days.findIndex((d) => d.id === id))).toEqual(a.weekMap.map((id) => a.days.findIndex((d) => d.id === id)))
      expect(b.targets).toEqual({ pesce: 4, 'carne bianca': 3 })
      expect(b.notes).toBe('Bere 2 L di acqua\nNiente fritture')
      expect(b.skipped).toEqual([])
    }
  })
  it('keeps own day names and a day used on more weekdays', () => {
    const a = parsePlanText(SAMPLE_PLAN_TEXT)
    const A = { ...a.days[0], id: 'A', label: 'Allenamento' }
    const B = { ...a.days[0], id: 'B', label: 'Riposo' }
    const plan: Plan = { id: 'x', name: 'Due giorni', active: true, days: [A, B], weekMap: ['A', 'B', 'A', 'B', 'A', 'B', 'B'], updatedAt: 0 }
    const text = planToText(plan)
    expect(text).toContain('Lunedì, Mercoledì, Venerdì - 1° giorno (Allenamento)')
    const b = parsePlanText(text)
    expect(b.days.map((d) => d.label)).toEqual(['Allenamento', 'Riposo'])
    expect(b.weekMap.map((id) => b.days.findIndex((d) => d.id === id))).toEqual([0, 1, 0, 1, 0, 1, 1])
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

describe('shopping list as text', () => {
  it('lists what is left to buy, by aisle', () => {
    const t = shoppingToText([
      { name: 'Frutta fresca', qty: 2400, unit: 'g', aisle: 'Frutta e verdura', checked: false },
      { name: 'Verdure fresche', qty: null, unit: '', aisle: 'Frutta e verdura', checked: false },
      { name: 'Yogurt greco', qty: 650, unit: 'g', aisle: 'Latticini e uova', checked: true },
      { name: 'Olio', qty: null, unit: 'q.b.', aisle: 'Dispensa', checked: false },
    ], 'Lista della spesa – oggi')
    expect(t).toBe(['Lista della spesa – oggi', '', 'FRUTTA E VERDURA', '• Frutta fresca – 2,4 kg', '• Verdure fresche', '', 'DISPENSA', '• Olio – q.b.', '', '3 voci (1 già presa, non in lista)'].join('\n'))
  })
})

describe('aisle order of my supermarket', () => {
  it('puts my aisles first, the rest after in the standard order', async () => {
    const { aisleSequence, inAisleOrder } = await import('./shopping')
    const seq = aisleSequence(['Casa e altro', 'Bevande', 'Frutta e verdura', 'Reparto inventato'])
    expect(seq.slice(0, 4)).toEqual(['Casa e altro', 'Bevande', 'Frutta e verdura', 'Pane e cereali'])
    expect(seq).toHaveLength(11)
    const items = [{ aisle: 'Frutta e verdura', n: 1 }, { aisle: 'Casa e altro', n: 2 }, { aisle: 'Frutta e verdura', n: 3 }]
    expect(inAisleOrder(items, ['Casa e altro']).map((i) => i.n)).toEqual([2, 1, 3])
  })
})
