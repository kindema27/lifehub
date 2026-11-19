// Weekly menu generation with variety rules (NUT-07). Pure and deterministic for a given seed.
import { normalize, produceInfo, proteinGroup, type ProteinGroup } from './catalog'
import type { Meal, MenuSlot, Plan, PlanDay, PlanOption } from './types'

export interface VarietySettings {
  rotationDays: number
  targets: Partial<Record<ProteinGroup, number>> // per week; 0 or missing = no target
  avoidSameLunchDinner: boolean
  excluded: string[]
  favorites: string[]
}

export const DAY_MS = 86_400_000

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d) + n * DAY_MS)
  return dt.toISOString().slice(0, 10)
}

export function mondayOf(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = Sun
  return addDays(date, wd === 0 ? -6 : 1 - wd)
}

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS)

export function planDayFor(plan: Plan, date: string): PlanDay | undefined {
  const wd = (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7 // Mon = 0
  const id = plan.weekMap?.[wd]
  return plan.days.find((d) => d.id === id) ?? plan.days[wd % Math.max(1, plan.days.length)] ?? plan.days[0]
}

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Foods actually eaten for a slot: the picked choice of each item. */
export function pickedFoods(option: PlanOption, picks: Record<string, number>): string[] {
  return option.items.map((it) => it.choices[Math.min(picks[it.id] ?? 0, it.choices.length - 1)]?.food ?? '').filter(Boolean)
}

function optionFoods(option: PlanOption): string[] {
  return option.items.flatMap((it) => it.choices.map((c) => c.food))
}

export interface GenerateInput {
  plan: Plan
  weekStart: string // Monday
  history: MenuSlot[] // slots before weekStart (last ~7 days), for rotation
  keep?: MenuSlot[] // locked slots to keep as they are
  settings: VarietySettings
  seed: number
  onlyDates?: string[] // regenerate only these dates (others taken from keep)
}

const MEAL_ORDER: Meal[] = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']

export function generateWeek(input: GenerateInput): MenuSlot[] {
  const { plan, weekStart, settings } = input
  const rnd = mulberry32(input.seed)
  const excluded = settings.excluded.map(normalize).filter(Boolean)
  const favorites = settings.favorites.map(normalize).filter(Boolean)
  const done: MenuSlot[] = [...input.history]
  const out: MenuSlot[] = []
  const choiceUse = new Map<string, number>() // option|item|choice -> uses
  const allOptions = new Map<string, PlanOption>()
  plan.days.forEach((d) => d.slots.forEach((s) => s.options.forEach((o) => allOptions.set(o.id, o))))

  const proteinCount = (from: string): Record<string, number> => {
    const c: Record<string, number> = {}
    for (const s of done) {
      if (s.date < from || !s.optionId) continue
      const o = allOptions.get(s.optionId)
      if (!o) continue
      const groups = new Set(pickedFoods(o, s.picks).map(proteinGroup).filter(Boolean) as string[])
      groups.forEach((g) => (c[g] = (c[g] ?? 0) + 1))
    }
    return c
  }
  const colorsUsed = (from: string) => {
    const set = new Set<string>()
    for (const s of done) {
      if (s.date < from || !s.optionId) continue
      const o = allOptions.get(s.optionId)
      if (o) pickedFoods(o, s.picks).forEach((f) => { const p = produceInfo(f); if (p) set.add(p.color) })
    }
    return set
  }
  for (const s of input.history) {
    const o = s.optionId ? allOptions.get(s.optionId) : undefined
    o?.items.forEach((it) => { const k = `${o.id}|${it.id}|${s.picks[it.id] ?? 0}`; choiceUse.set(k, (choiceUse.get(k) ?? 0) + 1) })
  }

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i)
    const day = planDayFor(plan, date)
    if (!day) continue
    const month = Number(date.slice(5, 7))
    const slots = [...day.slots].sort((a, b) => MEAL_ORDER.indexOf(a.meal) - MEAL_ORDER.indexOf(b.meal))
    for (const slot of slots) {
      const kept = input.keep?.find((k) => k.date === date && k.meal === slot.meal && (k.locked || (input.onlyDates && !input.onlyDates.includes(date))))
      if (kept) {
        out.push(kept)
        done.push(kept)
        continue
      }
      if (!slot.options.length) continue
      let cands = slot.options.filter((o) => !optionFoods(o).some((f) => excluded.some((e) => normalize(f).includes(e))))
      if (!cands.length) cands = slot.options

      const pc = proteinCount(weekStart)
      const colors = colorsUsed(weekStart)
      const scored = cands.map((o) => {
        let score = rnd() * 0.8
        const reasons: string[] = []
        // rotation
        const recent = done.filter((s) => s.optionId === o.id && daysBetween(s.date, date) < settings.rotationDays)
        for (const s of recent) {
          const ago = daysBetween(s.date, date)
          score -= ago === 0 ? 8 : 6 / ago
        }
        // lunch vs dinner same day: penalize same main foods
        if (settings.avoidSameLunchDinner && (slot.meal === 'cena' || slot.meal === 'pranzo')) {
          const other = done.find((s) => s.date === date && s.meal === (slot.meal === 'cena' ? 'pranzo' : 'cena'))
          const oo = other?.optionId ? allOptions.get(other.optionId) : undefined
          if (oo) {
            const a = new Set(pickedFoods(oo, other!.picks).map(normalize))
            const shared = optionFoods(o).filter((f) => a.has(normalize(f))).length
            score -= shared * 2.5
          }
        }
        // protein targets
        const groups = new Set(optionFoods(o).map(proteinGroup).filter(Boolean) as ProteinGroup[])
        for (const g of groups) {
          const target = settings.targets[g] ?? 0
          if (!target) continue
          const have = pc[g] ?? 0
          if (have < target) {
            score += (3 * (target - have)) / target
            reasons.push(`${g}: ${have + 1} su ${target} questa settimana`)
          } else score -= 4
        }
        // season & colours
        for (const f of new Set(o.items.map((it) => it.choices[0]?.food ?? ''))) {
          const p = produceInfo(f)
          if (!p) continue
          if (p.months.includes(month)) {
            if (p.months.length < 12) { score += 0.6; reasons.push(`di stagione: ${f}`) }
          } else score -= 1.5
          if (!colors.has(p.color)) score += 0.5
        }
        if (optionFoods(o).some((f) => favorites.some((x) => normalize(f).includes(x)))) score += 1
        return { o, score, reasons }
      })
      scored.sort((a, b) => b.score - a.score)
      const best = scored[0]

      // within the option: least-used equivalent choice, season-aware
      const picks: Record<string, number> = {}
      for (const it of best.o.items) {
        if (it.choices.length <= 1) { picks[it.id] = 0; continue }
        let bi = 0
        let bs = -Infinity
        it.choices.forEach((c, ci) => {
          const uses = choiceUse.get(`${best.o.id}|${it.id}|${ci}`) ?? 0
          const p = produceInfo(c.food)
          let s = -uses * 2 + rnd() * 0.9
          if (p && !p.months.includes(month)) s -= 1.5
          if (excluded.some((e) => normalize(c.food).includes(e))) s -= 10
          if (s > bs) { bs = s; bi = ci }
        })
        picks[it.id] = bi
        const k = `${best.o.id}|${it.id}|${bi}`
        choiceUse.set(k, (choiceUse.get(k) ?? 0) + 1)
      }
      const ms: MenuSlot = { date, meal: slot.meal, dayId: day.id, optionId: best.o.id, picks, reasons: best.reasons.slice(0, 2) }
      out.push(ms)
      done.push(ms)
    }
  }
  return out
}
