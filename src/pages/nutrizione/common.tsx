import type { MenuSlot, Plan, PlanOption } from '../../nutrition/types'
import { formatQty, normUnit } from '../../nutrition/shopping'

export const NC = 'var(--color-nutrizione)'
export const NHEX = 'var(--color-nutrizione)'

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

export function Tabs<T extends string>({ value, onChange, tabs, color = NHEX, small }: { value: T; onChange: (t: T) => void; tabs: { key: T; label: string }[]; color?: string; small?: boolean }) {
  return (
    <div className="sticky z-20 flex gap-1 rounded-full border border-white/70 bg-card/60 p-1 shadow-[0_8px_24px_-14px_rgba(30,30,70,.45)] backdrop-blur-xl" style={{ top: 'calc(env(safe-area-inset-top) + 10px)' }}>
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={`flex-1 whitespace-nowrap rounded-full py-2 font-semibold transition ${small ? 'px-0.5 text-[13px]' : 'text-[14px]'}`}
          style={value === t.key ? { background: 'color-mix(in srgb, var(--color-card) 90%, transparent)', color, boxShadow: '0 1px 2px rgba(30,30,70,.08), 0 4px 12px -2px rgba(30,30,70,.12)' } : { color: 'var(--color-muted)' }}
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
        <span key={r} className="rounded-full px-2 py-0.5 text-[11px]" style={{ background: '#2f8f5b17', color: NHEX }}>
          {r}
        </span>
      ))}
    </div>
  )
}
