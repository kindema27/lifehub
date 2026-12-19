import { describe, expect, it } from 'vitest'
import { areasByMonth, dailySpend, monthPace, monthlyFlow, shiftMonth } from './charts'
import type { Category, Txn } from './types'

const cat = (id: string, type: Category['type'], parentId: string | null = null): Category => ({ id, name: id, parentId, type, color: '#000', order: 0, updatedAt: 0 })
const cats = [cat('casa', 'spesa'), cat('casa/Luce', 'spesa', 'casa'), cat('ristoranti', 'spesa'), cat('entrate', 'entrata'), cat('trasferimenti', 'trasferimento')]
let n = 0
const tx = (date: string, amount: number, categoryId: string | null = null): Txn =>
  ({ id: 't' + n++, accountId: 'a', date, amount, description: 'x', categoryId, source: 'file', hash: 'h' + n, updatedAt: 0 })
const txns = [
  tx('2026-11-03', -100, 'casa/Luce'), tx('2026-11-20', -50, 'ristoranti'), tx('2026-11-27', 1800, 'entrate'),
  tx('2026-12-01', -30, 'ristoranti'), tx('2026-12-05', -70, 'casa'), tx('2026-12-05', -20), tx('2026-12-10', -500, 'trasferimenti'),
  tx('2026-12-12', 40),
]

describe('chart numbers', () => {
  it('daily spending and the month pace against last month', () => {
    const d = dailySpend(txns, cats, '2026-12')
    expect(d.length).toBe(31)
    expect(d[0]).toBe(30)
    expect(d[4]).toBe(90) // casa + uncategorized, transfer left out
    const p = monthPace(txns, cats, '2026-12', '2026-12-19')
    expect(p.upTo).toBe(19)
    expect(p.spent).toBe(120)
    expect(p.prevSameDay).toBe(100) // by 19 November only the bill
    expect(p.prevTotal).toBe(150)
    expect(monthPace(txns, cats, '2026-11', '2026-12-19').upTo).toBe(30)
  })
  it('income and spending by month', () => {
    const f = monthlyFlow(txns, cats, '2026-12', 3)
    expect(f.map((x) => x.month)).toEqual(['2026-10', '2026-11', '2026-12'])
    expect(f[1]).toEqual({ month: '2026-11', income: 1800, expenses: 150, net: 1650 })
    expect(f[2]).toEqual({ month: '2026-12', income: 40, expenses: 120, net: -80 })
  })
  it('areas by month in the palette order, uncategorized last', () => {
    const a = areasByMonth(txns, cats, '2026-12', 2)
    expect(a.months).toEqual(['2026-11', '2026-12'])
    expect(a.series.map((s) => s.id)).toEqual(['casa', 'ristoranti', '__none'])
    expect(a.series[0].values).toEqual([100, 70])
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })
})
