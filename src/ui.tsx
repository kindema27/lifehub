import type { ReactNode } from 'react'

export function Page({ title, subtitle, accent, children, action, band }: {
  title: string
  subtitle?: string
  accent?: string
  children: ReactNode
  action?: ReactNode
  band?: ReactNode
}) {
  const color = accent ?? 'var(--color-ink)'
  return (
    <div className="min-h-screen">
      <header className="text-white" style={{ background: color, paddingTop: 'calc(env(safe-area-inset-top) + 18px)' }}>
        <div className="mx-auto max-w-xl px-5 pb-10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              {subtitle && <div className="text-[15px] text-white/75 first-letter:uppercase">{subtitle}</div>}
              <h1 className="display mt-0.5 text-[34px] font-bold leading-[1.05]">{title}</h1>
            </div>
            {action && <div className="shrink-0 pt-1 text-white">{action}</div>}
          </div>
          {band && <div className="mt-4">{band}</div>}
        </div>
      </header>
      <div className="relative -mt-6 rounded-t-[28px] bg-paper">
        <div className="mx-auto max-w-xl space-y-4 px-4 pb-32 pt-5">{children}</div>
      </div>
    </div>
  )
}

export function Card({ title, children, right, className = '' }: {
  title?: string
  children: ReactNode
  right?: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-[20px] bg-card p-4 shadow-[0_1px_2px_rgba(24,34,47,0.06)] ring-1 ring-line/70 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="display text-[17px] font-semibold">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function Button({ children, onClick, variant = 'primary', color, type = 'button', disabled, className = '' }: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'soft'
  color?: string
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
}) {
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-[14px] px-4 py-2.5 text-[15px] font-semibold transition active:scale-[0.97] disabled:opacity-40'
  const styles =
    variant === 'primary'
      ? { background: color ?? 'var(--color-ink)', color: '#fff' }
      : variant === 'soft'
        ? { background: color ? `${color}1a` : '#00000008', color: color ?? 'var(--color-ink)' }
        : { background: 'transparent', color: color ?? 'var(--color-ink)' }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`${base} ${className}`} style={styles}>
      {children}
    </button>
  )
}

export function Chip({ active, onClick, children, color = 'var(--color-ink)' }: {
  active?: boolean
  onClick?: () => void
  children: ReactNode
  color?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border px-3 py-1.5 text-sm transition active:scale-95"
      style={
        active
          ? { background: color, borderColor: color, color: '#fff' }
          : { borderColor: 'var(--color-line)', color: 'var(--color-ink)', background: '#fff' }
      }
    >
      {children}
    </button>
  )
}

export function Stat({ label, value, unit, hint, color }: {
  label: string
  value: ReactNode
  unit?: string
  hint?: ReactNode
  color?: string
}) {
  return (
    <div>
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="display num mt-0.5 text-[26px] font-semibold leading-tight" style={color ? { color } : undefined}>
        {value}
        {unit && <span className="ml-1 text-sm font-normal text-muted">{unit}</span>}
      </div>
      {hint && <div className="mt-0.5 text-xs text-muted">{hint}</div>}
    </div>
  )
}

export function Ring({ value, max, size = 132, stroke = 12, color, children }: {
  value: number
  max: number
  size?: number
  stroke?: number
  color: string
  children?: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = max > 0 ? Math.min(1, value / max) : 0
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`${color}22`} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-[12px] border border-line bg-white px-3 py-2.5 text-[16px] outline-none transition focus:border-ink num'

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-[12px] bg-paper px-3 py-4 text-center text-sm text-muted">{children}</div>
}

export const fmtKg = (n: number | null | undefined, d = 1) =>
  n == null ? '—' : n.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d })

export const fmtSigned = (n: number | null | undefined, d = 1, unit = 'kg') =>
  n == null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d })} ${unit}`

export const fmtL = (ml: number) => (ml / 1000).toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 2 })

export const fmtTime = (d: Date | string) =>
  new Date(d).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

export const fmtDate = (d: Date | string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(d).toLocaleDateString('it-IT', opts)
