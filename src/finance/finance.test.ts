import { describe, expect, it } from 'vitest'
import {
  addMonths, budgetStatus, categorize, completeDeadline, deadlineState, detectRecurring, merchantKey, monthReport,
  parseAmount, parseCsv, parseDate, tableToRows, withHashes, applyDirection,
} from './logic'
import { carryOver, sortTasks, workWeek } from '../work/logic'
import type { Category, Txn } from './types'
import type { Task } from '../work/types'

const cats: Category[] = [
  { id: 'alimentari', name: 'Alimentari', parentId: null, type: 'spesa', order: 0, updatedAt: 0 },
  { id: 'alimentari/Supermercato', name: 'Supermercato', parentId: 'alimentari', type: 'spesa', order: 0, updatedAt: 0 },
  { id: 'svago', name: 'Svago', parentId: null, type: 'spesa', order: 1, updatedAt: 0 },
  { id: 'entrate', name: 'Entrate', parentId: null, type: 'entrata', order: 2, updatedAt: 0 },
  { id: 'trasferimenti', name: 'Trasferimenti', parentId: null, type: 'trasferimento', order: 3, updatedAt: 0 },
]
const tx = (date: string, amount: number, description: string, categoryId: string | null = null, extra: Partial<Txn> = {}): Txn => ({
  id: date + description + amount, accountId: 'a', date, amount, description, categoryId, source: 'file', hash: '', updatedAt: 0, ...extra,
})

describe('import', () => {
  it('parses Italian amounts and dates', () => {
    expect(parseAmount('-1.234,56')).toBe(-1234.56)
    expect(parseAmount('12,5')).toBe(12.5)
    expect(parseAmount('€ 30.00')).toBe(30)
    expect(parseAmount(-7)).toBe(-7)
    expect(parseDate('05/11/2026')).toBe('2026-11-05')
    expect(parseDate('2026-11-05')).toBe('2026-11-05')
    expect(parseDate(46000)).toBe('2025-12-09')
  })
  it('reads an Intesa-like export with header rows above the table', () => {
    const csv = 'Lista movimenti;;;\nConto;IT00 X;;\n\nData;Operazione;Dettagli;Conto o carta;Contabilizzazione;Categoria;Valuta;Importo\n' +
      '18/11/2026;Pagamento carta;ESSELUNGA MILANO;Carta;Contabilizzato;Spesa;EUR;-54,30\n' +
      '17/11/2026;Bonifico in entrata;STIPENDIO NOVEMBRE;Conto;Contabilizzato;Stipendio;EUR;2.150,00\n' +
      '17/11/2026;Pagamento carta;ESSELUNGA MILANO;Carta;Contabilizzato;Spesa;EUR;-54,30\n'
    const { rows } = tableToRows(parseCsv(csv))
    expect(rows).toHaveLength(3)
    expect(rows[0]).toMatchObject({ date: '2026-11-18', amount: -54.3, description: 'Pagamento carta · ESSELUNGA MILANO' })
    expect(rows[1].amount).toBe(2150)
    const hashed = withHashes([rows[0], rows[0]])
    expect(hashed[0].hash).not.toBe(hashed[1].hash)
  })
  it('handles separate in/out columns', () => {
    const { rows } = tableToRows([['Data contabile', 'Data valuta', 'Descrizione', 'Entrate', 'Uscite'], ['01/11/2026', '02/11/2026', 'Affitto', '', '700,00'], ['03/11/2026', '03/11/2026', 'Rimborso', '25,00', '']])
    expect(rows.map((r) => r.amount)).toEqual([-700, 25])
  })
})

describe('categorize', () => {
  it('rules first, then memory of manual choices', () => {
    const rules = [{ id: 'r', contains: 'esselunga', categoryId: 'alimentari/Supermercato', updatedAt: 0 }]
    expect(categorize(tx('2026-11-01', -10, 'POS ESSELUNGA 1234'), rules, [])).toEqual({ categoryId: 'alimentari/Supermercato', by: 'regola' })
    const hist = [tx('2026-10-01', -9, 'Pagamento carta del 01/10 PIZZERIA DA MARIO', 'svago', { categorizedBy: 'manuale' })]
    expect(merchantKey('Pagamento carta del 01/11 PIZZERIA DA MARIO')).toBe('pizzeria mario')
    expect(categorize(tx('2026-11-01', -12, 'Pagamento carta del 01/11 PIZZERIA DA MARIO'), rules, hist)).toEqual({ categoryId: 'svago', by: 'memoria' })
    expect(categorize(tx('2026-11-01', -12, 'Boh'), rules, hist)).toBeNull()
    const bar = [{ id: 'b', contains: ' bar ', categoryId: 'svago', updatedAt: 0 }]
    expect(categorize(tx('2026-11-01', -3, 'BAR SPORT'), bar, [])?.categoryId).toBe('svago')
    expect(categorize(tx('2026-11-01', -3, 'BARILLA SHOP'), bar, [])).toBeNull()
  })
})

describe('reports', () => {
  const txns = [
    tx('2026-11-02', -50, 'super', 'alimentari/Supermercato'),
    tx('2026-11-03', -20, 'cinema', 'svago'),
    tx('2026-11-04', -15, '???'),
    tx('2026-11-05', 2000, 'stipendio', 'entrate'),
    tx('2026-11-06', -500, 'giroconto', 'trasferimenti'),
    tx('2026-10-02', -40, 'super', 'alimentari/Supermercato'),
  ]
  it('month report groups by macro and compares with previous month', () => {
    const r = monthReport(txns, cats, '2026-11')
    expect(r.income).toBe(2000)
    expect(r.expenses).toBe(85)
    expect(r.uncategorized).toBe(15)
    expect(r.byMacro[0]).toMatchObject({ id: 'alimentari', amount: 50, prev: 40 })
  })
  it('budget status', () => {
    const s = budgetStatus([{ id: 'alimentari', categoryId: 'alimentari', monthly: 60, updatedAt: 0 }], txns, cats, '2026-11')
    expect(s[0].spent).toBe(50)
    expect(s[0].level).toBe('warn')
  })
  it('detects monthly subscriptions', () => {
    const subs = detectRecurring([
      tx('2026-08-15', -12.99, 'NETFLIX.COM 123'), tx('2026-09-15', -12.99, 'NETFLIX.COM 456'), tx('2026-10-15', -12.99, 'NETFLIX.COM 789'),
      tx('2026-08-03', -30, 'BAR SPORT'), tx('2026-08-20', -4, 'BAR SPORT'), tx('2026-09-10', -18, 'BAR SPORT'),
    ])
    expect(subs).toHaveLength(1)
    expect(subs[0]).toMatchObject({ period: 'mensile', amount: 12.99, nextDate: '2026-11-14' })
    expect(subs[0].increase).toBeUndefined()
  })
  it('notices when a subscription costs more', () => {
    const big = detectRecurring([
      tx('2026-06-15', -12.99, 'NETFLIX.COM 1'), tx('2026-07-15', -12.99, 'NETFLIX.COM 2'), tx('2026-08-15', -12.99, 'NETFLIX.COM 3'),
      tx('2026-09-15', -15.99, 'NETFLIX.COM 4'), tx('2026-10-15', -15.99, 'NETFLIX.COM 5'),
    ])
    expect(big[0]).toMatchObject({ amount: 15.99, increase: { from: 12.99, to: 15.99, since: '2026-09-15' } })
    const small = detectRecurring([
      tx('2026-07-02', -9.99, 'SPOTIFY 1'), tx('2026-08-02', -9.99, 'SPOTIFY 2'), tx('2026-09-02', -9.99, 'SPOTIFY 3'), tx('2026-10-02', -10.99, 'SPOTIFY 4'),
    ])
    expect(small[0].increase).toEqual({ from: 9.99, to: 10.99, since: '2026-10-02' })
  })
  it('ranks the shops by money spent', async () => {
    const { topMerchants } = await import('./logic')
    const top = topMerchants([
      tx('2026-10-01', -40, 'POS ESSELUNGA MILANO'), tx('2026-10-08', -60, 'POS ESSELUNGA MILANO'), tx('2026-10-03', -30, 'POS BAR SPORT'),
      tx('2026-09-30', -500, 'POS ESSELUNGA MILANO'), tx('2026-10-05', 1000, 'STIPENDIO'),
    ], '2026-10-01', '2026-10-31')
    expect(top.map((m) => [m.total, m.count])).toEqual([[100, 2], [30, 1]])
  })
})

describe('deadlines', () => {
  it('repeating deadlines move forward', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    const d = { id: 'b', title: 'Bollo', kind: 'auto' as const, due: '2026-11-30', repeatMonths: 12, remindDays: 14, updatedAt: 0 }
    expect(completeDeadline(d).due).toBe('2027-11-30')
    expect(completeDeadline({ ...d, repeatMonths: null }).done).toBe(true)
    expect(deadlineState(d, '2026-11-19')).toBe('vicina')
    expect(deadlineState(d, '2026-12-01')).toBe('scaduta')
  })
})

describe('work', () => {
  const t = (id: string, day: string | null, done = false, priority: 1 | 2 | 3 = 2): Task => ({ id, title: id, day, priority, tag: '', done, subtasks: [], postponed: 0, updatedAt: 0 })
  it('carries over unfinished tasks', () => {
    const moved = carryOver([t('a', '2026-11-17'), t('b', '2026-11-17', true), t('c', '2026-11-19'), t('d', null)], '2026-11-19')
    expect(moved.map((x) => [x.id, x.day, x.postponed])).toEqual([['a', '2026-11-19', 1]])
  })
  it('sorts and builds the work week', () => {
    expect(sortTasks([t('x', null, true, 1), t('y', null, false, 3), t('z', null, false, 1)]).map((x) => x.id)).toEqual(['z', 'y', 'x'])
    expect(workWeek('2026-11-19')).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'])
  })
})

describe('separate files for income and expenses', () => {
  const rows = [
    { date: '2026-03-01', amount: 50, description: 'Supermercato' },
    { date: '2026-03-02', amount: 12.5, description: 'Bar' },
  ]
  it('forces the sign when the user says what the file holds', () => {
    expect(applyDirection(rows, 'uscite').map((r) => r.amount)).toEqual([-50, -12.5])
    expect(applyDirection(rows.map((r) => ({ ...r, amount: -r.amount })), 'entrate').map((r) => r.amount)).toEqual([50, 12.5])
  })
  it('in auto, trusts the file name only when every amount has the same sign', () => {
    expect(applyDirection(rows, 'auto', 'Uscite_2026.xlsx').map((r) => r.amount)).toEqual([-50, -12.5])
    expect(applyDirection(rows, 'auto', 'movimenti.xlsx').map((r) => r.amount)).toEqual([50, 12.5])
    const mixed = [...rows, { date: '2026-03-03', amount: -9, description: 'X' }]
    expect(applyDirection(mixed, 'auto', 'uscite.xlsx').map((r) => r.amount)).toEqual([50, 12.5, -9])
  })
})
