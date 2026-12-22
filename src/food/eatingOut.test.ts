import { describe, expect, it } from 'vitest'
import { fitDishes } from './eatingOut'

describe('eating out', () => {
  it('puts what fits the planned meal first, closest to the budget', () => {
    const r = fitDishes('pizzeria', 700)
    expect(r[0].fits).toBe(true)
    expect(r[0].kcal).toBeLessThanOrEqual(805)
    expect(r.find((d) => d.name === 'Calzone')?.fits).toBe(false)
    expect(r[r.length - 1].fits).toBe(false)
  })
  it('without a budget lists the lighter dishes first', () => {
    const r = fitDishes('sushi', null)
    expect(r[0].name).toBe('Zuppa di miso')
  })
})
