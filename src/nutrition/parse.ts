// Turn the text of a nutrition plan (typed, pasted, from a PDF or OCR) into a draft plan (NUT-12).
// Heuristic: the result is always reviewed by the user in the editor before saving.
import type { Choice, Meal, PlanDay, PlanItem, PlanOption, PlanSlot } from './types'

let seq = 0
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`

const DAY_RE = /^\s*(luned[iì]|marted[iì]|mercoled[iì]|gioved[iì]|venerd[iì]|sabato|domenica|giorno\s*(?:tipo|\d+))(?=$|[\s:.,-])[\s:.-]*/i
const WEEKDAYS = ['lunedi', 'martedi', 'mercoledi', 'giovedi', 'venerdi', 'sabato', 'domenica']
const MEAL_RE = /^\s*(prima\s+colazione|colazione|spuntino(?:\s+di\s+met[aà]\s+mattina|\s+mattutino|\s+pomeridiano)?|merenda|pranzo|cena)(?=$|[\s:.,-])[\s:.-]*/i
const OPTION_RE = /^\s*(?:opzione|alternativa|variante|scelta)\s*\d*\s*[:.)-]?\s*|^\s*oppure\s*[:]?\s*$/i
const QTY_RE = /(\d+(?:[.,]\d+)?)\s*(kg|gr|grammi|g|ml|cl|lt|l|pz|pezzi|pezzo|cucchiai(?:ni|no|o)?|fette|fetta|vasett[oi]|bicchier[ei]|tazz[ae])\b\.?/i
const LEADING_COUNT_RE = /^(\d+)\s+(?!g\b|gr\b|ml\b)/i

function mealOf(word: string): Meal {
  const w = word.toLowerCase()
  if (w.includes('colazione')) return 'colazione'
  if (w.includes('pomeridian') || w.includes('merenda')) return 'merenda'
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
  const food = s.replace(/^(di|d')\s*/i, '').replace(/\s*[(:,;.-]+\s*$/, '').replace(/\s+/g, ' ').trim()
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
}

export function parsePlanText(text: string): ParsedPlan {
  const lines = text.split(/\r?\n/).map((l) => l.trim())
  const days: PlanDay[] = []
  const weekMap: (string | null)[] = [null, null, null, null, null, null, null]
  const skipped: string[] = []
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
    if (!raw) continue
    let line = raw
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
  // "Giorno N" headings with no weekday: map in order Mon..Sun
  if (kept.length && !weekMap.some((w) => w !== null)) kept.forEach((dd, i) => { if (i < 7) weekMap[i] = dd.id })
  return { days: kept, weekMap, skipped }
}
