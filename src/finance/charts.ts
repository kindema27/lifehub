// Numbers behind the charts of the Spese section. Same rules as monthReport: transfers are left out,
// income = "Entrate" area (or an uncategorized positive amount), spending = negative amounts.
import { CHART_ORDER, macroOf, monthOf, prevMonth } from './logic'
import type { Category, Txn } from './types'

const round2 = (n: number) => Math.round(n * 100) / 100

/** What a movement is for the charts: money in, money out (with its area), or nothing (transfer). */
export function flowOf(t: Txn, cats: Category[]): { kind: 'in' | 'out'; amount: number; macroId: string } | null {
  if (t.deletedAt) return null
  const macro = macroOf(t.categoryId, cats)
  if (macro?.type === 'trasferimento') return null
  if (macro?.type === 'entrata' || (!macro && t.amount > 0)) return t.amount > 0 ? { kind: 'in', amount: t.amount, macroId: macro?.id ?? '__none' } : null
  if (t.amount < 0) return { kind: 'out', amount: -t.amount, macroId: macro?.id ?? '__none' }
  return null
}

export const daysIn = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

export const shiftMonth = (month: string, n: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 15)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Spending of each day of the month (index 0 = day 1). */
export function dailySpend(txns: Txn[], cats: Category[], month: string): number[] {
  const out = new Array(daysIn(month)).fill(0)
  for (const t of txns) {
    if (monthOf(t.date) !== month) continue
    const f = flowOf(t, cats)
    if (f?.kind === 'out') out[Number(t.date.slice(8, 10)) - 1] += f.amount
  }
  return out.map(round2)
}

/** Running total of the month's spending, and last month's for comparison. `upTo`: last day to draw (today). */
export function monthPace(txns: Txn[], cats: Category[], month: string, today: string) {
  const cum = (a: number[]) => a.reduce<number[]>((acc, v) => [...acc, round2((acc.at(-1) ?? 0) + v)], [])
  const cur = cum(dailySpend(txns, cats, month))
  const prev = cum(dailySpend(txns, cats, prevMonth(month)))
  const upTo = monthOf(today) === month ? Number(today.slice(8, 10)) : today < month ? 0 : cur.length
  const spent = upTo ? cur[upTo - 1] : 0
  const prevSameDay = prev.length ? prev[Math.min(upTo, prev.length) - 1] ?? 0 : 0
  return { cur, prev, upTo, spent, prevSameDay, prevTotal: prev.at(-1) ?? 0 }
}

/** Income and spending of the `n` months ending with `end`. */
export function monthlyFlow(txns: Txn[], cats: Category[], end: string, n = 12) {
  const months = Array.from({ length: n }, (_, i) => shiftMonth(end, i - n + 1))
  const by = new Map(months.map((m) => [m, { month: m, income: 0, expenses: 0 }]))
  for (const t of txns) {
    const row = by.get(monthOf(t.date))
    if (!row) continue
    const f = flowOf(t, cats)
    if (f?.kind === 'in') row.income += f.amount
    else if (f?.kind === 'out') row.expenses += f.amount
  }
  return months.map((m) => {
    const r = by.get(m)!
    return { month: m, income: round2(r.income), expenses: round2(r.expenses), net: round2(r.income - r.expenses) }
  })
}

/** Spending by area for the `n` months ending with `end`, stacked in the palette's order. */
export function areasByMonth(txns: Txn[], cats: Category[], end: string, n = 6) {
  const months = Array.from({ length: n }, (_, i) => shiftMonth(end, i - n + 1))
  const idx = new Map(months.map((m, i) => [m, i]))
  const sums = new Map<string, number[]>()
  for (const t of txns) {
    const i = idx.get(monthOf(t.date))
    if (i === undefined) continue
    const f = flowOf(t, cats)
    if (f?.kind !== 'out') continue
    const row = sums.get(f.macroId) ?? new Array(n).fill(0)
    row[i] += f.amount
    sums.set(f.macroId, row)
  }
  const rank = (id: string) => (id === '__none' ? 999 : CHART_ORDER.indexOf(id) >= 0 ? CHART_ORDER.indexOf(id) : 100 + (cats.find((c) => c.id === id)?.order ?? 0))
  const series = [...sums.entries()]
    .map(([id, values]) => {
      const c = cats.find((x) => x.id === id)
      return { id, name: c?.name ?? 'Da smistare', color: id === '__none' ? '#a3abb8' : c?.color ?? '#8a96a5', values: values.map(round2) }
    })
    .sort((a, b) => rank(a.id) - rank(b.id))
  return { months, series }
}
