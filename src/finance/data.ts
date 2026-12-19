import { getSetting } from '../settings'
import { isShown } from '../sections'
import { useLiveQuery } from 'dexie-react-hooks'
import { LocalNotifications } from '@capacitor/local-notifications'
import { alive, db, newId } from '../db'
import { dateKey } from '../lib/calc'
import { isNative } from '../lib/notify'
import { LifeHub } from '../native/plugin'
import { getClient, syncNow } from '../lib/sync'
import { CATEGORY_COLORS, OLD_CATEGORY_COLORS, DEFAULT_CATEGORIES, DEFAULT_RULES, categorize, completeDeadline, merchantKey, applyDirection, parseCsv, tableToRows, withHashes, type FileDirection } from './logic'
import type { Account, Category, Deadline, Rule, Txn } from './types'

// ---------- seed ----------

export async function ensureFinanceSeed() {
  if ((await db.categories.count()) === 0) {
    const now = Date.now()
    const rows: Category[] = []
    DEFAULT_CATEGORIES.forEach(([id, name, type, subs], i) => {
      rows.push({ id, name, parentId: null, type, color: CATEGORY_COLORS[id], order: i, updatedAt: now })
      subs.forEach((s, j) => rows.push({ id: `${id}/${s}`, name: s, parentId: id, type, color: CATEGORY_COLORS[id], order: j, updatedAt: now }))
    })
    await db.categories.bulkPut(rows)
  }
  // v1.18: new chart palette for the areas the user did not recolor
  const stale = (await db.categories.toArray()).filter((c) => {
    const macro = c.parentId ?? c.id
    return OLD_CATEGORY_COLORS[macro] && c.color === OLD_CATEGORY_COLORS[macro] && CATEGORY_COLORS[macro] !== c.color
  })
  if (stale.length) {
    const now = Date.now()
    await db.categories.bulkPut(stale.map((c) => ({ ...c, color: CATEGORY_COLORS[c.parentId ?? c.id], updatedAt: now })))
  }
  if ((await db.rules.count()) === 0) {
    const now = Date.now()
    await db.rules.bulkPut(DEFAULT_RULES.map(([contains, categoryId]) => ({ id: 'r-' + contains.trim().replace(/\W+/g, '-'), contains, categoryId, updatedAt: now })))
  }
}

// ---------- hooks ----------

export const useCategories = () => useLiveQuery(async () => alive(await db.categories.toArray()).sort((a, b) => a.order - b.order), []) ?? []
export const useTxns = () => useLiveQuery(async () => alive(await db.txns.orderBy('date').reverse().toArray()), []) ?? []
export const useAccounts = () => useLiveQuery(async () => alive(await db.accounts.toArray()), []) ?? []
export const useRules = () => useLiveQuery(async () => alive(await db.rules.toArray()).sort((a, b) => a.contains.localeCompare(b.contains)), []) ?? []
export const useBudgets = () => useLiveQuery(async () => alive(await db.budgets.toArray()), []) ?? []
export const useDeadlines = () => useLiveQuery(async () => alive(await db.deadlines.toArray()).filter((d) => !d.done).sort((a, b) => a.due.localeCompare(b.due)), []) ?? []

// ---------- accounts & import ----------

export async function ensureAccount(name = 'Intesa Sanpaolo', kind: Account['kind'] = 'conto', provider: Account['provider'] = 'file'): Promise<Account> {
  const existing = alive(await db.accounts.toArray()).find((a) => a.name === name)
  if (existing) return existing
  const a: Account = { id: newId(), name, kind, provider, updatedAt: Date.now() }
  await db.accounts.put(a)
  return a
}

/** Bank "Excel" files are often an HTML page or an Excel 2003 XML (SpreadsheetML) with an .xls name. */
export function tableFromMarkup(text: string): unknown[][] | null {
  const head = text.slice(0, 4000).toLowerCase()
  if (typeof DOMParser === 'undefined') return null
  if (head.includes('<workbook') || head.includes('urn:schemas-microsoft-com:office:spreadsheet')) {
    const doc = new DOMParser().parseFromString(text, 'application/xml')
    const rows = [...doc.getElementsByTagNameNS('*', 'Row')].map((r) =>
      [...r.getElementsByTagNameNS('*', 'Cell')].map((c) => (c.textContent ?? '').trim()))
    return rows.length ? rows : null
  }
  if (head.includes('<table')) {
    const doc = new DOMParser().parseFromString(text, 'text/html')
    const rows = [...doc.querySelectorAll('tr')].map((tr) => [...tr.querySelectorAll('th,td')].map((c) => (c.textContent ?? '').replace(/\s+/g, ' ').trim()))
    return rows.length ? rows : null
  }
  return null
}

async function readTable(file: File): Promise<unknown[][]> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.xlsx') || file.type.includes('spreadsheetml')) {
    const { readSheet } = await import('read-excel-file/browser')
    return (await readSheet(file)) as unknown[][]
  }
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    // a ZIP: an .xlsx with another name or type
    const { readSheet } = await import('read-excel-file/browser')
    return (await readSheet(file)) as unknown[][]
  }
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
    throw new Error(`${file.name}: è un Excel vecchio (.xls). Aprilo e salvalo come .xlsx o CSV, poi caricalo di nuovo.`)
  }
  const text = await file.text()
  const table = tableFromMarkup(text)
  if (table) return table
  if (/\.(pdf|png|jpe?g|docx?)$/i.test(name)) throw new Error(`${file.name}: serve l'estratto conto in Excel o CSV, non ${name.split('.').pop()?.toUpperCase()}.`)
  return parseCsv(text)
}

export interface ImportResult {
  added: number
  duplicates: number
  categorized: number
}

export async function importBankFile(file: File, accountId: string, dir: FileDirection = 'auto'): Promise<ImportResult> {
  const table = await readTable(file)
  const rows = applyDirection(tableToRows(table).rows, dir, file.name)
  if (!rows.length) throw new Error('Nessun movimento trovato nel file.')
  const hashed = withHashes(rows)
  const rules = alive(await db.rules.toArray())
  const history = alive(await db.txns.toArray())
  const existing = new Set(history.filter((t) => t.accountId === accountId).map((t) => t.hash))
  const now = Date.now()
  const fresh: Txn[] = []
  let categorized = 0
  for (const r of hashed) {
    if (existing.has(r.hash)) continue
    const c = categorize({ description: r.description, amount: r.amount }, rules, history)
    if (c) categorized++
    fresh.push({
      id: newId(), accountId, date: r.date, amount: r.amount, description: r.description, categoryId: c?.categoryId ?? null,
      categorizedBy: c?.by ?? null, source: 'file', hash: r.hash, updatedAt: now,
    })
  }
  await db.txns.bulkPut(fresh)
  return { added: fresh.length, duplicates: hashed.length - fresh.length, categorized }
}

/** Removes movements (kept as deleted, so the cancellation reaches the online copy and the other phones).
 *  'importati' = from files and from the bank; 'tutti' = also cash and those typed by hand.
 *  Categories, rules and budgets stay. The same files can be imported again afterwards. */
export async function deleteTxns(which: 'importati' | 'tutti'): Promise<number> {
  const rows = alive(await db.txns.toArray()).filter((t) => which === 'tutti' || t.source !== 'manuale')
  const now = Date.now()
  await db.txns.bulkPut(rows.map((t) => ({ ...t, deletedAt: now, updatedAt: now })))
  return rows.length
}

export async function addManualTxn(p: { date: string; amount: number; description: string; categoryId: string | null }) {
  const acc = await ensureAccount('Contanti', 'contanti', 'manuale')
  await db.txns.put({ id: newId(), accountId: acc.id, ...p, categorizedBy: p.categoryId ? 'manuale' : null, source: 'manuale', hash: `m-${newId()}`, updatedAt: Date.now() })
}

/** Categorize uncategorized movements (after an import or a bank sync). */
export async function recategorizePending() {
  const rules = alive(await db.rules.toArray())
  const all = alive(await db.txns.toArray())
  const now = Date.now()
  const changed: Txn[] = []
  for (const t of all) {
    if (t.categoryId) continue
    const c = categorize(t, rules, all)
    if (c) changed.push({ ...t, categoryId: c.categoryId, categorizedBy: c.by, updatedAt: now })
  }
  if (changed.length) await db.txns.bulkPut(changed)
  return changed.length
}

/** Set a category by hand; optionally apply it to similar uncategorized movements and create a rule. */
export async function setCategory(t: Txn, categoryId: string | null, opts: { similar?: boolean; rule?: string } = {}) {
  const now = Date.now()
  await db.txns.update(t.id, { categoryId, categorizedBy: categoryId ? 'manuale' : null, updatedAt: now })
  let n = 0
  if (categoryId && opts.similar) {
    const key = merchantKey(t.description)
    const others = alive(await db.txns.toArray()).filter((x) => x.id !== t.id && !x.categoryId && key && merchantKey(x.description) === key)
    await db.txns.bulkPut(others.map((x) => ({ ...x, categoryId, categorizedBy: 'memoria' as const, updatedAt: now })))
    n = others.length
  }
  if (categoryId && opts.rule?.trim()) {
    const r: Rule = { id: newId(), contains: opts.rule.trim().toLowerCase(), categoryId, updatedAt: now }
    await db.rules.put(r)
    n += await recategorizePending()
  }
  return n
}

export async function deleteRule(id: string) {
  const now = Date.now()
  await db.rules.update(id, { deletedAt: now, updatedAt: now })
}

export async function setBudget(categoryId: string, monthly: number) {
  await db.budgets.put({ id: categoryId, categoryId, monthly, updatedAt: Date.now(), deletedAt: monthly > 0 ? null : Date.now() })
}

// ---------- bank (Enable Banking through the Supabase function) ----------

async function callBank(path: 'start' | 'sync', body: Record<string, unknown> = {}) {
  const c = await getClient()
  if (!c) throw new Error('Prima configura la sincronizzazione Supabase in Impostazioni.')
  const { data: s } = await c.auth.getSession()
  if (!s.session) throw new Error('Accedi a Supabase in Impostazioni.')
  const { data, error } = await c.functions.invoke(`bank/${path}`, { body })
  if (error) throw new Error(error.message)
  return data as { url?: string; added?: number; validUntil?: string }
}

export async function connectBank(bankName: string) {
  const r = await callBank('start', { bank: bankName, country: 'IT' })
  if (!r.url) throw new Error('La banca non ha restituito un link di accesso.')
  if (isNative()) {
    const { Browser } = await import('@capacitor/browser')
    await Browser.open({ url: r.url })
  } else window.open(r.url, '_blank')
}

export async function syncBank() {
  const r = await callBank('sync')
  await syncNow()
  await recategorizePending()
  return r
}

// ---------- deadlines ----------

export async function saveDeadline(d: Omit<Deadline, 'id' | 'updatedAt'> & { id?: string }) {
  await db.deadlines.put({ ...d, id: d.id ?? newId(), updatedAt: Date.now() } as Deadline)
  await scheduleDeadlineReminders()
}

export async function doneDeadline(d: Deadline) {
  await db.deadlines.put({ ...completeDeadline(d), updatedAt: Date.now() })
  await scheduleDeadlineReminders()
}

export async function deleteDeadline(id: string) {
  const now = Date.now()
  await db.deadlines.update(id, { deletedAt: now, updatedAt: now })
  await scheduleDeadlineReminders()
}

const DL_BASE = 3000
export async function scheduleDeadlineReminders() {
  if (!isNative()) return
  // versions before 0.8 used the notifications plugin: clear those
  await LocalNotifications.cancel({ notifications: Array.from({ length: 100 }, (_, i) => ({ id: DL_BASE + i })) }).catch(() => undefined)
  const hiddenVita = !isShown((await getSetting('sections')).hidden, 'vita')
  const list = hiddenVita ? [] : alive(await db.deadlines.toArray()).filter((d) => !d.done)
  const today = dateKey()
  const items = list
    .map((d, i) => {
      const at = new Date(d.due + 'T09:00:00')
      at.setDate(at.getDate() - d.remindDays)
      if (at.getTime() < Date.now()) at.setTime(Date.now() + 60_000 * (i + 1))
      return {
        id: DL_BASE + i,
        at: at.getTime(),
        title: d.due < today ? `Scaduto: ${d.title}` : `Scadenza: ${d.title}`,
        body: `Entro il ${new Date(d.due + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`,
        type: 'deadline' as const,
        ref: d.id,
        route: 'vita',
      }
    })
    .slice(0, 100)
  await LifeHub.schedule({ group: 'deadline', items })
}
