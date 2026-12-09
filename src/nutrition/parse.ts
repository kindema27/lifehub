// Turn the text of a nutrition plan (typed, pasted, from a PDF or OCR) into a draft plan (NUT-12).
// Heuristic: the result is always reviewed by the user in the editor before saving.
import { normalize, PROTEIN_GROUPS, proteinGroup } from './catalog'
import type { Choice, Meal, PlanDay, PlanItem, PlanOption, PlanSlot } from './types'

let seq = 0
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`

const DAY_RE = /^\s*(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica|giorno\s*(?:tipo|\d+))(?=$|[\s:.,-])[\s:.-]*/i
const WEEKDAYS = ['lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica']
const MEAL_RE = /^\s*(prima\s+colazione|colazione|spuntino(?:\s+di\s+met[aà]\s+mattina|\s+mattutino|\s+pomeridiano|\s+matt(?:ina)?\.?|\s+pom\.?)?|merenda|pranzo|cena)(?=$|[\s:.,-])[\s:.-]*/i
const OPTION_RE = /^\s*(?:opzione|alternativa|variante|scelta)\s*\d*\s*[:.)-]?\s*|^\s*oppure\s*[:]?\s*$/i
const QTY_RE = /(\d+(?:[.,]\d+)?)\s*(kg|gr|grammi|g|ml|cl|lt|l|pz|pezzi|pezzo|cucchiai(?:ni|no|o)?|fette|fetta|vasett[oi]|bicchier[ei]|tazz[ae])\b\.?/i
const LEADING_COUNT_RE = /^(\d+)\s+(?!g\b|gr\b|ml\b)/i

function mealOf(word: string): Meal {
  const w = word.toLowerCase()
  if (w.includes('colazione')) return 'colazione'
  if (w.includes('pom') || w.includes('merenda')) return 'merenda'
  if (w.includes('spuntino')) return 'spuntino'
  if (w.includes('pranzo')) return 'pranzo'
  return 'cena'
}

export function parseChoice(raw: string): Choice | null {
  let s = raw.replace(/^[\s•·*\-–—>]+/, '').replace(/\s+/g, ' ').trim()
  if (!s) return null
  const qb = /\bq\.?\s*b\.?/i.test(s)
  s = s.replace(/\bq\.?\s*b\.?/i, '').trim()
  let qty: number | null = null
  let unit = qb ? 'q.b.' : ''
  const m = s.match(QTY_RE)
  if (m) {
    qty = Number(m[1].replace(',', '.'))
    unit = m[2].toLowerCase()
    s = (s.slice(0, m.index) + ' ' + s.slice((m.index ?? 0) + m[0].length)).trim()
  } else {
    const c = s.match(LEADING_COUNT_RE)
    const t = s.match(/\s(\d+)\s*$/)
    if (c) {
      qty = Number(c[1])
      unit = 'pz'
      s = s.slice(c[0].length)
    } else if (t) {
      qty = Number(t[1])
      unit = 'pz'
      s = s.slice(0, t.index)
    }
  }
  const food = s.replace(/\(\s*\)/g, ' ').replace(/^(di|d')\s*/i, '').replace(/\s*[(:,;.-]+\s*$/, '').replace(/\s+/g, ' ').trim()
  if (!food) return null
  return { food: food.charAt(0).toUpperCase() + food.slice(1), qty, unit: unit || (qty != null ? 'g' : '') }
}

/** A line may hold one item with equivalents ("80 g pasta oppure 100 g riso") or several items separated by , ; + */
export function parseLine(line: string): PlanItem[] {
  const parts = line.split(/\s*[;,]\s*|\s+\+\s+|\s+e\s+(?=\d)/).filter((p) => p.trim())
  const withQty = parts.filter((p) => QTY_RE.test(p) || /q\.?\s*b/i.test(p))
  const groups = withQty.length > 1 ? parts : [line]
  const items: PlanItem[] = []
  for (const g of groups) {
    const alts = g.split(/\s+(?:oppure|o in alternativa|in alternativa|o)\s+(?=\d|[a-zà-ù])|\s+\/\s+/i)
    const choices = alts.map(parseChoice).filter(Boolean) as Choice[]
    if (choices.length) items.push({ id: uid('i'), choices })
  }
  return items
}

export interface ParsedPlan {
  days: PlanDay[]
  weekMap: (string | null)[]
  skipped: string[]
  /** times per week for each protein source, from a "Frequenze"/"Sostituzioni" section */
  targets: Record<string, number>
  /** rules from a "Regole"/"Note"/"Impegnati a"/"Ricorda" section */
  notes: string
}

const WEEKDAY_WORD = /(?<![a-zà-ù])(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica)(?![a-zà-ù])/i
const DAY_NUM = /\b(\d{1,2})\s*[°ºo^]?\s*giorno\b|\bgiorno\s*(\d{1,2})\b/i

const unaccent = (w: string) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/** A line that is only a day heading: "1° GIORNO", "Giorno 2", "Martedì", "Martedì - 1° giorno",
 *  "Lunedì, Giovedì - 2° giorno" (same day on more weekdays), "1° giorno (Giorno tipo)" (own name). */
export function dayHeading(line: string): { label: string; weekday: number | null; weekdays: number[] } | null {
  let custom: string | null = null
  const named = line.match(/^(.*?)\s*\(([^()]+)\)\s*$/)
  if (named && DAY_NUM.test(named[1])) { custom = named[2].trim(); line = named[1] }
  const all = new RegExp(WEEKDAY_WORD.source, 'gi')
  const wds = [...line.matchAll(all)].map((m) => m[1])
  const num = line.match(DAY_NUM)
  if (!wds.length && !num) return null
  const rest = line.replace(all, '').replace(DAY_NUM, '').replace(/(?<![a-z])e(?![a-z])/gi, '').replace(/[\s\-–—:.,()°º|/]+/g, '')
  if (rest) return null
  const weekdays = wds.map((w) => WEEKDAYS.indexOf(unaccent(w))).filter((i) => i >= 0)
  const first = wds[0]?.toLowerCase()
  const label = custom ?? (wds.length === 1 ? first.charAt(0).toUpperCase() + first.slice(1) : `Giorno ${num ? (num[1] ?? num[2]) : 1}`)
  return { label, weekday: weekdays.length === 1 ? weekdays[0] : null, weekdays }
}

const FREQ_HEAD = /^\s*(frequenz[ae]|sostituzioni|secondi\s+piatti)\b/i
const NOTES_HEAD = /^\s*(regole|note|indicazioni|consigli|impegnati\s+a|ricorda(?:\s+che)?)\b[\s:.…]*$/i

/** "Carne bianca: 2-3 volte" → ['carne bianca', 3]; "<1 volta" counts as 1. */
export function parseFrequency(line: string): [string, number] | null {
  const n = normalize(line)
  const group = PROTEIN_GROUPS.find((g) => n.includes(g)) ??
    (n.includes('carne') && n.includes('bianc') ? 'carne bianca' : null) ??
    (n.includes('carne') && n.includes('ross') ? 'carne rossa' : null) ??
    (n.includes('formagg') ? 'formaggi' : null) ??
    proteinGroup(line)
  const m = n.match(/(\d+)(?:\s*-\s*(\d+))?\s*(?:volt|x)/)
  if (!group || !m) return null
  return [group, Number(m[2] ?? m[1])]
}

export function parsePlanText(text: string): ParsedPlan {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const days: PlanDay[] = []
  const weekMap: (string | null)[] = [null, null, null, null, null, null, null]
  const skipped: string[] = []
  const targets: Record<string, number> = {}
  const notes: string[] = []
  let section: 'plan' | 'freq' | 'notes' = 'plan'
  let day: PlanDay | null = null
  let slot: PlanSlot | null = null
  let option: PlanOption | null = null

  const ensureDay = () => {
    if (!day) {
      day = { id: uid('d'), label: 'Giorno tipo', slots: [] }
      days.push(day)
    }
    return day
  }
  const startOption = () => {
    if (!slot) return
    option = { id: uid('o'), label: `Opzione ${slot.options.length + 1}`, items: [] }
    slot.options.push(option)
  }

  for (const raw of lines) {
    if (!raw || raw.startsWith('#') || raw.startsWith('//')) continue // comments (template instructions)
    let line = raw
    if (FREQ_HEAD.test(line)) { section = 'freq'; continue }
    if (NOTES_HEAD.test(line)) { section = 'notes'; continue }
    const h = dayHeading(line)
    if (h) {
      section = 'plan'
      day = { id: uid('d'), label: h.label, slots: [] }
      days.push(day)
      for (const wd of h.weekdays) weekMap[wd] = day.id
      slot = null
      option = null
      continue
    }
    if (section === 'freq' && !MEAL_RE.test(line)) {
      const f = parseFrequency(line)
      if (f) targets[f[0]] = (targets[f[0]] ?? 0) + f[1]
      else if (!/alimento|frequenza/i.test(line)) skipped.push(raw)
      continue
    }
    if (section === 'notes' && !MEAL_RE.test(line)) {
      notes.push(line.replace(/^[\s•·*\-–—>]+/, ''))
      continue
    }
    section = 'plan'
    const alt = line.match(/^\s*oppure\b[\s:]*(\S.*)$/i)
    if (alt && option && (option as PlanOption).items.length) {
      // "Oppure: riso basmati (90g), riso integrale (100g)" = more equivalents of the item above
      const items = (option as PlanOption).items
      const extra = alt[1].split(/\s*[;,]\s*/).map(parseChoice).filter(Boolean) as Choice[]
      if (extra.length) { items[items.length - 1].choices.push(...extra); continue }
    }
    const d = line.match(DAY_RE)
    if (d) {
      const label = d[1].charAt(0).toUpperCase() + d[1].slice(1).toLowerCase()
      day = { id: uid('d'), label, slots: [] }
      days.push(day)
      const wd = WEEKDAYS.indexOf(d[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''))
      if (wd >= 0) weekMap[wd] = day.id
      slot = null
      option = null
      line = line.slice(d[0].length)
      if (!line.trim()) continue
    }
    const m = line.match(MEAL_RE)
    if (m) {
      const meal = mealOf(m[1])
      const dd = ensureDay()
      slot = dd.slots.find((s) => s.meal === meal) ?? null
      if (!slot) {
        slot = { meal, options: [] }
        dd.slots.push(slot)
      }
      startOption()
      line = line.slice(m[0].length)
      if (!line.trim()) continue
    }
    if (OPTION_RE.test(line)) {
      if (option && (option as PlanOption).items.length) startOption()
      line = line.replace(OPTION_RE, '')
      if (!line.trim()) continue
    }
    if (!slot || !option) {
      skipped.push(raw)
      continue
    }
    const items = parseLine(line)
    if (items.length) (option as PlanOption).items.push(...items)
    else skipped.push(raw)
  }
  // drop empty options/slots
  for (const dd of days) {
    dd.slots = dd.slots
      .map((s) => ({ ...s, options: s.options.filter((o) => o.items.length) }))
      .filter((s) => s.options.length)
  }
  const kept = days.filter((dd) => dd.slots.length)
  for (let i = 0; i < 7; i++) if (weekMap[i] && !kept.some((dd) => dd.id === weekMap[i])) weekMap[i] = null
  // "Giorno N" headings with no weekday: map in order Mon..Sun
  if (kept.length && !weekMap.some((w) => w !== null)) kept.forEach((dd, i) => { if (i < 7) weekMap[i] = dd.id })
  return { days: kept, weekMap, skipped, targets, notes: notes.join('\n') }
}
