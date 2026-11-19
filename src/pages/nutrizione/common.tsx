import type { MenuSlot, Plan, PlanOption } from '../../nutrition/types'
import { formatQty, normUnit } from '../../nutrition/shopping'

export const NC = 'var(--color-nutrizione)'
export const NHEX = '#3e8e5a'

export function optionById(plan: Plan | null | undefined, id: string | null): PlanOption | undefined {
  if (!plan || !id) return undefined
  for (const d of plan.days) for (const s of d.slots) for (const o of s.options) if (o.id === id) return o
  return undefined
}

export function slotOptions(plan: Plan, slot: MenuSlot): PlanOption[] {
  const day = plan.days.find((d) => d.id === slot.dayId) ?? plan.days[0]
  return day?.slots.find((s) => s.meal === slot.meal)?.options ?? []
}

export const choiceText = (c: { food: string; qty: number | null; unit: string }) => {
  const q = c.qty == null ? (c.unit === 'q.b.' ? 'q.b.' : '') : formatQty(c.qty, normUnit(c.unit || 'g'))
  return q ? `${c.food} ${q}` : c.food
}

export function pickedLines(option: PlanOption, picks: Record<string, number>) {
  return option.items.map((it) => {
    const idx = Math.min(picks[it.id] ?? 0, it.choices.length - 1)
    return { item: it, idx, choice: it.choices[idx] }
  })
}

export const summary = (option: PlanOption | undefined, picks: Record<string, number>) =>
  option ? pickedLines(option, picks).map((l) => l.choice?.food).filter(Boolean).join(', ') : '—'

export function Tabs<T extends string>({ value, onChange, tabs, color = NHEX }: { value: T; onChange: (t: T) => void; tabs: { key: T; label: string }[]; color?: string }) {
  return (
    <div className="flex gap-1 rounded-[16px] bg-white p-1 ring-1 ring-line">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className="flex-1 rounded-[12px] py-2 text-sm font-semibold transition"
          style={value === t.key ? { background: color, color: '#fff' } : { color: '#5e6b7a' }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Reasons({ reasons }: { reasons?: string[] }) {
  if (!reasons?.length) return null
  return (
    <div className="mt-1.5 flex flex-wrap gap-1">
      {reasons.map((r) => (
        <span key={r} className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: '#3e8e5a17', color: NHEX }}>
          {r}
        </span>
      ))}
    </div>
  )
}
