// Shopping list from the weekly menu (NUT-04/05). Pure.
import { guessAisle, normalize, AISLES } from './catalog'
import type { MenuSlot, Plan, PlanOption, ShopItem } from './types'

export const UNIT_ALIASES: Record<string, string> = {
  gr: 'g', grammi: 'g', grammo: 'g', g: 'g',
  kg: 'kg', ml: 'ml', l: 'l', lt: 'l', cl: 'cl',
  pz: 'pz', pezzi: 'pz', pezzo: 'pz', 'n': 'pz',
}

export const normUnit = (u: string) => UNIT_ALIASES[u.toLowerCase().replace('.', '')] ?? u.toLowerCase()

/** Convert to a base unit so 1 kg + 200 g add up. */
function toBase(qty: number, unit: string): [number, string] {
  if (unit === 'kg') return [qty * 1000, 'g']
  if (unit === 'l') return [qty * 1000, 'ml']
  if (unit === 'cl') return [qty * 10, 'ml']
  return [qty, unit]
}

export function itemKey(food: string, unit: string) {
  return `${normalize(food)}|${unit}`
}

export function buildShopping(
  slots: MenuSlot[],
  plan: Plan,
  opts: { fromDate?: string; aisleOverride?: (food: string) => string | undefined } = {},
): ShopItem[] {
  const options = new Map<string, PlanOption>()
  plan.days.forEach((d) => d.slots.forEach((s) => s.options.forEach((o) => options.set(o.id, o))))
  const agg = new Map<string, ShopItem>()
  for (const s of slots) {
    if (opts.fromDate && s.date < opts.fromDate) continue
    const o = s.optionId ? options.get(s.optionId) : undefined
    if (!o) continue
    for (const it of o.items) {
      const c = it.choices[Math.min(s.picks[it.id] ?? 0, it.choices.length - 1)]
      if (!c?.food) continue
      const unit0 = c.qty == null ? 'q.b.' : normUnit(c.unit || 'g')
      const [qty, unit] = c.qty == null ? [null, unit0] : toBase(c.qty, unit0)
      const key = itemKey(c.food, unit)
      const cur = agg.get(key)
      if (cur) {
        cur.qty = cur.qty == null || qty == null ? cur.qty ?? qty : cur.qty + qty
      } else {
        agg.set(key, {
          id: key,
          key,
          name: c.food.trim(),
          qty,
          unit,
          aisle: opts.aisleOverride?.(c.food) ?? guessAisle(c.food),
          checked: false,
          manual: false,
        })
      }
    }
  }
  return sortShopping([...agg.values()])
}

export function sortShopping(items: ShopItem[]): ShopItem[] {
  const order = (a: string) => {
    const i = (AISLES as readonly string[]).indexOf(a)
    return i < 0 ? 99 : i
  }
  return [...items].sort((a, b) => order(a.aisle) - order(b.aisle) || a.name.localeCompare(b.name, 'it'))
}

/** Keep manual items and checked state when regenerating from the menu. */
export function mergeShopping(old: ShopItem[], fresh: ShopItem[]): ShopItem[] {
  const checked = new Set(old.filter((i) => i.checked).map((i) => i.key))
  const merged = fresh.map((i) => ({ ...i, checked: checked.has(i.key) }))
  const manual = old.filter((i) => i.manual && !merged.some((m) => m.key === i.key))
  return sortShopping([...merged, ...manual])
}

export function formatQty(qty: number | null, unit: string): string {
  if (qty == null) return unit === 'q.b.' ? 'q.b.' : ''
  if (unit === 'g' && qty >= 1000) return `${(qty / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })} kg`
  if (unit === 'ml' && qty >= 1000) return `${(qty / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })} l`
  return `${qty.toLocaleString('it-IT', { maximumFractionDigits: 1 })} ${unit}`
}
