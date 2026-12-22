// Pure finance logic: file import, categorization, reports, budgets, subscriptions, deadlines.
import type { Budget, Category, Deadline, Rule, Txn } from './types'

export const normText = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim()

// ---------- default categories (from the analysis document) ----------

export const DEFAULT_CATEGORIES: [string, string, Category['type'], string[]][] = [
  ['casa', 'Casa', 'spesa', ['Affitto o mutuo', 'Luce e gas', 'Acqua', 'Internet e telefono', 'Condominio', 'Manutenzione']],
  ['alimentari', 'Alimentari', 'spesa', ['Supermercato', 'Mercato', 'Negozi']],
  ['ristoranti', 'Ristoranti e bar', 'spesa', ['Pranzi di lavoro', 'Cene', 'Bar e colazioni', 'Delivery']],
  ['trasporti', 'Trasporti', 'spesa', ['Carburante', 'Mezzi pubblici', 'Treni e voli', 'Parcheggi e pedaggi', 'Auto']],
  ['salute', 'Salute e sport', 'spesa', ['Farmacia', 'Visite', 'Palestra', 'Integratori']],
  ['shopping', 'Shopping', 'spesa', ['Abbigliamento', 'Elettronica', 'Casa e arredo']],
  ['svago', 'Svago', 'spesa', ['Abbonamenti digitali', 'Viaggi', 'Hobby', 'Regali']],
  ['finanza', 'Finanza', 'spesa', ['Commissioni', 'Tasse', 'Assicurazioni', 'Risparmio e investimenti']],
  ['entrate', 'Entrate', 'entrata', ['Stipendio', 'Rimborsi', 'Altre entrate']],
  ['trasferimenti', 'Trasferimenti', 'trasferimento', ['Giroconti']],
]

/** Colors of the macro categories: a validated categorical palette (colorblind-safe in this order,
 *  which is also the stacking order of the charts, see CHART_ORDER). */
export const CATEGORY_COLORS: Record<string, string> = {
  casa: '#257de0', ristoranti: '#f47230', trasporti: '#00b894', finanza: '#f2a600',
  shopping: '#ee7fac', alimentari: '#008a17', svago: '#6a4ce2', salute: '#ec4647',
  entrate: '#0e8f86', trasferimenti: '#8a96a5',
}
/** Colors used before v1.18, to update categories nobody recolored. */
/** The same hues stepped for the dark surface (validated together: CVD and contrast on #1f2236). */
const DARK_STEPS: Record<string, string> = {
  '#257de0': '#338ced', '#f47230': '#e76624', '#00b894': '#00a888', '#f2a600': '#d28e05',
  '#ee7fac': '#e24d8b', '#008a17': '#0aac23', '#6a4ce2': '#9887ef', '#ec4647': '#eb6263',
  '#0e8f86': '#1fa898', '#8a96a5': '#77839a',
}
export const darkTone = (hex: string) => DARK_STEPS[hex.toLowerCase()] ?? hex

export const OLD_CATEGORY_COLORS: Record<string, string> = {
  casa: '#5b4fd1', alimentari: '#2f8f5b', ristoranti: '#e07a12', trasporti: '#2b7fd4', salute: '#d0425f',
  shopping: '#b0508c', svago: '#0e8f86', finanza: '#646c78', entrate: '#2f9e44', trasferimenti: '#8a96a5',
}
/** Stacking order of spending areas in the charts (the palette's slot order). */
export const CHART_ORDER = ['casa', 'ristoranti', 'trasporti', 'finanza', 'shopping', 'alimentari', 'svago', 'salute']

/** Starter rules for common Italian merchants and bank wording. */
export const DEFAULT_RULES: [string, string][] = [
  ['esselunga', 'alimentari/Supermercato'], [' coop', 'alimentari/Supermercato'], ['conad', 'alimentari/Supermercato'],
  ['carrefour', 'alimentari/Supermercato'], ['lidl', 'alimentari/Supermercato'], ['eurospin', 'alimentari/Supermercato'],
  [' pam ', 'alimentari/Supermercato'], ['iper', 'alimentari/Supermercato'], ['aldi', 'alimentari/Supermercato'],
  ['deliveroo', 'ristoranti/Delivery'], ['glovo', 'ristoranti/Delivery'], ['just eat', 'ristoranti/Delivery'],
  ['mcdonald', 'ristoranti/Cene'], [' bar ', 'ristoranti/Bar e colazioni'],
  [' eni ', 'trasporti/Carburante'], ['q8', 'trasporti/Carburante'], [' ip ', 'trasporti/Carburante'], ['tamoil', 'trasporti/Carburante'],
  ['trenitalia', 'trasporti/Treni e voli'], ['italo', 'trasporti/Treni e voli'], ['ryanair', 'trasporti/Treni e voli'],
  [' atm ', 'trasporti/Mezzi pubblici'], ['telepass', 'trasporti/Parcheggi e pedaggi'], ['autostrade', 'trasporti/Parcheggi e pedaggi'],
  ['farmacia', 'salute/Farmacia'], ['palestra', 'salute/Palestra'], ['mcfit', 'salute/Palestra'], ['virgin active', 'salute/Palestra'],
  ['netflix', 'svago/Abbonamenti digitali'], ['spotify', 'svago/Abbonamenti digitali'], ['disney', 'svago/Abbonamenti digitali'],
  ['amazon prime', 'svago/Abbonamenti digitali'], ['dazn', 'svago/Abbonamenti digitali'], ['apple.com', 'svago/Abbonamenti digitali'],
  ['amazon', 'shopping/Casa e arredo'], ['zalando', 'shopping/Abbigliamento'], ['ikea', 'shopping/Casa e arredo'],
  ['enel', 'casa/Luce e gas'], ['a2a', 'casa/Luce e gas'], [' hera ', 'casa/Luce e gas'], [' iren ', 'casa/Luce e gas'],
  ['fastweb', 'casa/Internet e telefono'], ['vodafone', 'casa/Internet e telefono'], [' tim ', 'casa/Internet e telefono'],
  ['iliad', 'casa/Internet e telefono'], ['windtre', 'casa/Internet e telefono'],
  ['stipendio', 'entrate/Stipendio'], ['emolumenti', 'entrate/Stipendio'],
  ['commissioni', 'finanza/Commissioni'], ['canone', 'finanza/Commissioni'], ['imposta di bollo', 'finanza/Tasse'], ['f24', 'finanza/Tasse'],
  ['giroconto', 'trasferimenti/Giroconti'],
  ['affitto', 'casa/Affitto o mutuo'], ['mutuo', 'casa/Affitto o mutuo'], ['condominio', 'casa/Condominio'],
]

// ---------- file import ----------

export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/).find((l) => l.trim()) ?? ''
  const delim = [';', '\t', ','].map((d) => [d, first.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let q = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === delim) { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim()))
}

export function parseAmount(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (typeof v !== 'string') return null
  let s = v.replace(/[€\s]|EUR/gi, '').trim()
  if (!s) return null
  const neg = /^\(.*\)$/.test(s) || /-$/.test(s)
  s = s.replace(/[()]/g, '').replace(/-$/, '')
  if (/,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.')
  else s = s.replace(/,/g, '')
  const n = Number(s)
  if (!Number.isFinite(n)) return null
  return neg ? -Math.abs(n) : n
}

export function parseDate(v: unknown): string | null {
  if (v instanceof Date && !isNaN(v.getTime())) {
    return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`
  }
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    // Excel serial date
    return new Date(Date.UTC(1899, 11, 30) + v * 86_400_000).toISOString().slice(0, 10)
  }
  if (typeof v !== 'string') return null
  const s = v.trim()
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/)
  if (m) {
    const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null
}

const has = (h: string, ...words: string[]) => words.some((w) => h.includes(w))

export interface ImportedRow {
  date: string
  amount: number
  description: string
  bankCategory?: string
}

/** Detect the header row and columns of a bank export (CSV or Excel), return the movements. */
export function tableToRows(table: unknown[][]): { rows: ImportedRow[]; columns: string[] } {
  const str = (x: unknown) => (x == null ? '' : x instanceof Date ? x.toISOString() : String(x))
  let hi = -1
  for (let i = 0; i < Math.min(table.length, 40); i++) {
    const h = table[i].map((c) => normText(str(c)))
    if (h.some((c) => c.startsWith('data')) && h.some((c) => has(c, 'importo', 'entrate', 'uscite', 'dare', 'avere', 'addebit', 'accredit'))) {
      hi = i
      break
    }
  }
  if (hi < 0) throw new Error('Non trovo le colonne: servono almeno "Data" e "Importo" (o "Entrate"/"Uscite").')
  const header = table[hi].map((c) => normText(str(c)))
  const find = (pred: (h: string) => boolean) => header.findIndex(pred)
  const dateCol = [find((h) => h === 'data' || h === 'data contabile' || h === 'data operazione'), find((h) => h.startsWith('data') && !h.includes('valuta')), find((h) => h.startsWith('data'))].find((i) => i >= 0)!
  const amountCol = find((h) => h === 'importo' || h.startsWith('importo'))
  const inCol = find((h) => has(h, 'entrate', 'avere', 'accredit'))
  const outCol = find((h) => has(h, 'uscite', 'dare', 'addebit'))
  const descCols = header
    .map((h, i) => [h, i] as const)
    .filter(([h]) => has(h, 'operazione', 'descrizione', 'dettagli', 'causale', 'beneficiario', 'esercente', 'controparte'))
    .filter(([h]) => !h.startsWith('data'))
    .map(([, i]) => i)
  const catCol = find((h) => h === 'categoria')

  const rows: ImportedRow[] = []
  for (const r of table.slice(hi + 1)) {
    const date = parseDate(r[dateCol])
    let amount: number | null = null
    if (amountCol >= 0) amount = parseAmount(r[amountCol])
    else {
      const a = inCol >= 0 ? parseAmount(r[inCol]) : null
      const b = outCol >= 0 ? parseAmount(r[outCol]) : null
      if (a) amount = Math.abs(a)
      else if (b) amount = -Math.abs(b)
    }
    if (!date || amount == null || amount === 0) continue
    const description = descCols.map((i) => str(r[i]).trim()).filter(Boolean).join(' · ').replace(/\s+/g, ' ')
    rows.push({ date, amount, description: description || '(senza descrizione)', bankCategory: catCol >= 0 ? str(r[catCol]) : undefined })
  }
  return { rows, columns: header }
}

/** What a bank file holds: both directions (signed amounts), or only income / only expenses. */
export type FileDirection = 'auto' | 'entrate' | 'uscite'

/** Gives the right sign to files exported separately for income and expenses, whose amounts are often all
 *  positive. 'auto' only acts when every amount has the same sign and the file name says which list it is. */
export function applyDirection<T extends ImportedRow>(rows: T[], dir: FileDirection, fileName = ''): T[] {
  let d = dir
  if (d === 'auto') {
    const n = normText(fileName)
    const allPos = rows.every((r) => r.amount > 0)
    const allNeg = rows.every((r) => r.amount < 0)
    if (allPos && /uscit|addebit|spes|pagament/.test(n)) d = 'uscite'
    else if (allNeg && /entrat|accredit|incass/.test(n)) d = 'entrate'
    else return rows
  }
  return rows.map((r) => ({ ...r, amount: d === 'entrate' ? Math.abs(r.amount) : -Math.abs(r.amount) }))
}

/** Stable dedup key; the occurrence index separates identical movements on the same day. */
export function txnHash(r: { date: string; amount: number; description: string }, occurrence = 0): string {
  return `${r.date}|${r.amount.toFixed(2)}|${normText(r.description).slice(0, 60)}|${occurrence}`
}

export function withHashes<T extends ImportedRow>(rows: T[]): (T & { hash: string })[] {
  const seen = new Map<string, number>()
  return rows.map((r) => {
    const base = txnHash(r)
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    return { ...r, hash: txnHash(r, n) }
  })
}

// ---------- categorization ----------

/** A short key that identifies the merchant/counterparty across movements. */
export function merchantKey(desc: string): string {
  return normText(desc)
    .replace(/\b(pagamento|pos|carta|n\.?|nr|del|ore|op|operazione|addebito|acquisto|presso|c\/o|bonifico|sepa|sdd|disposizione|a favore di|da|di)\b/g, ' ')
    .replace(/[0-9*/:.,#-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((w) => w.length > 1)
    .slice(0, 3)
    .join(' ')
}

export function categorize(
  t: Pick<Txn, 'description' | 'counterparty' | 'amount'>,
  rules: Rule[],
  history: Pick<Txn, 'description' | 'categoryId' | 'categorizedBy'>[],
): { categoryId: string; by: 'regola' | 'memoria' } | null {
  const text = ' ' + normText(`${t.description} ${t.counterparty ?? ''}`) + ' '
  const needle = (r: Rule) => r.contains.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const hit = rules
    .filter((r) => !r.deletedAt && r.contains.trim() && text.includes(needle(r)))
    .sort((a, b) => b.contains.length - a.contains.length)[0]
  if (hit) return { categoryId: hit.categoryId, by: 'regola' }
  const key = merchantKey(t.description)
  if (key) {
    const prev = history.find((h) => h.categoryId && h.categorizedBy === 'manuale' && merchantKey(h.description) === key)
    if (prev?.categoryId) return { categoryId: prev.categoryId, by: 'memoria' }
  }
  return null
}

// ---------- reports ----------

export const monthOf = (date: string) => date.slice(0, 7)
export function prevMonth(m: string) {
  const [y, mm] = m.split('-').map(Number)
  return mm === 1 ? `${y - 1}-12` : `${y}-${String(mm - 1).padStart(2, '0')}`
}

export function macroOf(catId: string | null, cats: Category[]): Category | null {
  if (!catId) return null
  const c = cats.find((x) => x.id === catId)
  if (!c) return null
  return c.parentId ? cats.find((x) => x.id === c.parentId) ?? c : c
}

export interface MonthReport {
  month: string
  income: number
  expenses: number // positive number
  byMacro: { id: string; name: string; color?: string; amount: number; prev: number }[]
  uncategorized: number
}

export function monthReport(txns: Txn[], cats: Category[], month: string): MonthReport {
  const prev = prevMonth(month)
  const by = new Map<string, { amount: number; prev: number }>()
  let income = 0
  let expenses = 0
  let uncategorized = 0
  for (const t of txns) {
    if (t.deletedAt) continue
    const m = monthOf(t.date)
    if (m !== month && m !== prev) continue
    const macro = macroOf(t.categoryId, cats)
    if (macro?.type === 'trasferimento') continue
    if (m === month) {
      if (macro?.type === 'entrata' || (!macro && t.amount > 0)) { income += t.amount; continue }
      if (t.amount < 0) {
        expenses += -t.amount
        if (!macro) uncategorized += -t.amount
      }
    }
    if (t.amount >= 0 || macro?.type === 'entrata') continue
    const key = macro?.id ?? '__none'
    const e = by.get(key) ?? { amount: 0, prev: 0 }
    if (m === month) e.amount += -t.amount
    else e.prev += -t.amount
    by.set(key, e)
  }
  const byMacro = [...by.entries()]
    .map(([id, v]) => {
      const c = cats.find((x) => x.id === id)
      return { id, name: c?.name ?? 'Da smistare', color: c?.color, amount: round2(v.amount), prev: round2(v.prev) }
    })
    .filter((x) => x.amount > 0 || (x.prev > 0 && x.id !== '__none'))
    .sort((a, b) => b.amount - a.amount)
  return { month, income: round2(income), expenses: round2(expenses), byMacro, uncategorized: round2(uncategorized) }
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function budgetStatus(budgets: Budget[], txns: Txn[], cats: Category[], month: string) {
  return budgets
    .filter((b) => !b.deletedAt && b.monthly > 0)
    .map((b) => {
      const spent = txns
        .filter((t) => !t.deletedAt && monthOf(t.date) === month && t.amount < 0 && t.categoryId)
        .filter((t) => t.categoryId === b.categoryId || cats.find((c) => c.id === t.categoryId)?.parentId === b.categoryId)
        .reduce((s, t) => s - t.amount, 0)
      const pct = spent / b.monthly
      return { budget: b, spent: round2(spent), pct, level: pct >= 1 ? 'over' : pct >= 0.8 ? 'warn' : 'ok' as 'over' | 'warn' | 'ok' }
    })
}

// ---------- recurring expenses / subscriptions ----------

export interface Recurring {
  key: string
  name: string
  amount: number
  period: 'mensile' | 'annuale'
  lastDate: string
  nextDate: string
  yearly: number
  count: number
  /** the price went up: from → to, since the date of the first payment at the new price */
  increase?: { from: number; to: number; since: string }
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000)
const addDaysIso = (d: string, n: number) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86_400_000).toISOString().slice(0, 10)

export function detectRecurring(txns: Txn[]): Recurring[] {
  const groups = new Map<string, Txn[]>()
  for (const t of txns) {
    if (t.deletedAt || t.amount >= 0) continue
    const k = merchantKey(t.description)
    if (!k) continue
    ;(groups.get(k) ?? groups.set(k, []).get(k)!).push(t)
  }
  const out: Recurring[] = []
  for (const [key, list] of groups) {
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date))
    // one per month at most (take the first of each month)
    const perMonth = new Map<string, Txn>()
    sorted.forEach((t) => !perMonth.has(monthOf(t.date)) && perMonth.set(monthOf(t.date), t))
    const items = [...perMonth.values()]
    const amounts = items.map((t) => -t.amount)
    const mean = (xs: number[]) => xs.reduce((s, a) => s + a, 0) / xs.length
    const steady = (xs: number[]) => xs.length > 0 && xs.every((a) => Math.abs(a - mean(xs)) <= Math.max(1, mean(xs) * 0.1))
    // stable price, or stable before and after one price change (a subscription that went up)
    let cut = 0
    if (!steady(amounts)) {
      cut = amounts.findIndex((_, k) => k >= 2 && steady(amounts.slice(0, k)) && steady(amounts.slice(k)))
      if (cut < 0) continue
    }
    const before = cut ? amounts.slice(0, cut) : amounts.slice(0, -1)
    const after = cut ? amounts.slice(cut) : amounts.slice(-1)
    const avg = cut ? mean(after) : mean(amounts)
    const from = before.length ? round2(before[before.length - 1]) : 0
    const to = round2(after[0])
    const increase = from && to > from * 1.02 && to - from >= 0.3 && after.every((a) => a >= to - 0.01)
      ? { from, to, since: items[cut || items.length - after.length].date }
      : undefined
    const gaps = items.slice(1).map((t, i) => daysBetween(items[i].date, t.date))
    let period: Recurring['period'] | null = null
    if (items.length >= 3 && gaps.every((g) => g >= 25 && g <= 35)) period = 'mensile'
    else if (items.length >= 2 && gaps.every((g) => g >= 350 && g <= 380)) period = 'annuale'
    if (!period) continue
    const last = items[items.length - 1]
    out.push({
      key,
      name: key.replace(/\b\w/g, (c) => c.toUpperCase()),
      amount: round2(avg),
      period,
      lastDate: last.date,
      nextDate: addDaysIso(last.date, period === 'mensile' ? 30 : 365),
      yearly: round2(period === 'mensile' ? avg * 12 : avg),
      count: list.length,
      increase,
    })
  }
  return out.sort((a, b) => b.yearly - a.yearly)
}

// ---------- deadlines ----------

export function addMonths(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1 + n, 1))
  const last = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate()
  dt.setUTCDate(Math.min(d, last))
  return dt.toISOString().slice(0, 10)
}

/** Mark a deadline as done: a repeating one moves to its next date, a one-off is closed. */
export function completeDeadline(dl: Deadline): Deadline {
  if (dl.repeatMonths) return { ...dl, due: addMonths(dl.due, dl.repeatMonths) }
  return { ...dl, done: true }
}

export function deadlineState(dl: Deadline, today: string): 'scaduta' | 'vicina' | 'ok' {
  const d = daysBetween(today, dl.due)
  if (d < 0) return 'scaduta'
  if (d <= dl.remindDays) return 'vicina'
  return 'ok'
}

/** Where the money goes: shops and payees by total spent in [from, to] (dates YYYY-MM-DD, inclusive). */
export function topMerchants(txns: Txn[], from: string, to: string, limit = 10) {
  const m = new Map<string, { key: string; name: string; total: number; count: number }>()
  for (const t of txns) {
    if (t.deletedAt || t.amount >= 0 || t.date < from || t.date > to) continue
    const key = merchantKey(t.description)
    if (!key) continue
    const r = m.get(key) ?? { key, name: key.replace(/\b\w/g, (c) => c.toUpperCase()), total: 0, count: 0 }
    r.total += -t.amount
    r.count++
    m.set(key, r)
  }
  return [...m.values()].map((r) => ({ ...r, total: round2(r.total), avg: round2(r.total / r.count) })).sort((a, b) => b.total - a.total).slice(0, limit)
}
