import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { photoUrl } from './art/photos'
import { SCENES, areaOfPath } from './art/scenes'
import type { ReactNode } from 'react'
import { SyncBadge } from './account/SyncBadge'
import { HelpButton } from './help'
import { AccountButtons } from './account/AccountButtons'
import { useDark, useMyColor } from './lib/theme'
import { sceneLight } from './art/light'

export function Page({ title, subtitle, children, action, band }: {
  title: string
  subtitle?: string
  accent?: string
  children: ReactNode
  action?: ReactNode
  band?: ReactNode
}) {
  const path = useLocation().pathname
  const area = areaOfPath(path)
  const helpKey = path.startsWith('/impostazioni') ? 'impostazioni' : area
  const sysDark = useDark()
  const light = useMemo(() => sceneLight(), [])
  const myColor = useMyColor()
  const sc1 = SCENES[area]
  const sc0 = area === 'oggi' && myColor ? { ...sc1, deep: myColor } : sc1
  const sc = sysDark ? { ...sc0, dark: true } : sc0
  return (
    <div
      className="page-in page-bg relative min-h-screen overflow-x-clip pb-36"
      style={{ ['--deep' as string]: sysDark ? `color-mix(in srgb, ${sc.deep} 55%, #fff)` : sc.deep, ['--bg0' as string]: sc.bg[0], ['--bg1' as string]: sc.bg[1], ['--bg2' as string]: sc.bg[2] }}
      data-area={area}
    >
      {/* the world of this section: illustrated landscape fading into the page */}
      <div className="scene-fade pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ height: `calc(env(safe-area-inset-top) + ${band ? 360 : 300}px)` }}>
                  <>
          <img src={photoUrl(area)} alt="" className="h-full w-full object-cover" style={{ objectPosition: area === 'todo' ? '20% 40%' : 'center 55%', filter: light.filter || undefined }} decoding="async" />
          {light.overlay && <div className="absolute inset-0" style={{ background: light.overlay }} />}
          {light.snow && area === 'oggi' && <Snow />}
          {/* veil at the top keeps the title readable on any photo */}
          <div className="absolute inset-0" style={{ background: sc.dark ? 'linear-gradient(180deg, rgb(10 12 40 / .45), transparent 55%)' : `linear-gradient(180deg, color-mix(in srgb, ${sc.bg[0]} 70%, transparent) 0%, color-mix(in srgb, ${sc.bg[0]} 25%, transparent) 38%, transparent 62%)` }} />
        </>
      </div>
      <div className="pointer-events-none absolute -left-24 top-[380px] h-72 w-72 rounded-full opacity-60 blur-3xl" style={{ background: sc.glow }} />
      <div className="pointer-events-none absolute -right-28 top-[720px] h-80 w-80 rounded-full opacity-40 blur-3xl" style={{ background: sc.glow }} />

      <header className="relative mx-auto max-w-xl px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 22px)' }}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {subtitle && <div className="text-[15px] font-medium first-letter:uppercase" style={{ color: sc.dark ? 'rgb(255 255 255 / .78)' : `color-mix(in srgb, ${sc.deep} 72%, transparent)` }}>{subtitle}</div>}
            <h1 className="display mt-0.5 text-[36px] font-semibold leading-[1.04]" style={{ color: sc.dark ? '#fff' : sc.deep }}>{title}</h1>
            <div className="mt-1.5 empty:hidden"><SyncBadge dark={sc.dark} /></div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
            <div className="flex items-center gap-2"><HelpButton area={helpKey} dark={sc.dark} /><AccountButtons /></div>
            {action}
          </div>
        </div>
      </header>
      {band && (
        <div className="relative mx-auto max-w-xl px-4 pt-[92px]">
          <div className="glass-band relative overflow-hidden rounded-[28px] p-5 text-white">{band}</div>
        </div>
      )}
      <div className={`relative mx-auto max-w-xl space-y-4 px-4 ${band ? 'pt-5' : 'pt-[132px]'}`}>{children}</div>
    </div>
  )
}

/** Small rounded button for the page header (top right). */
export function HeaderButton({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label?: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="surface flex h-10 min-w-10 items-center justify-center gap-1.5 rounded-full! px-3 text-sm font-semibold text-ink active:scale-95">
      {children}
    </button>
  )
}

export function Card({ title, children, right, className = '' }: {
  title?: string
  children: ReactNode
  right?: ReactNode
  className?: string
}) {
  return (
    <section className={`surface p-4 ${className}`}>
      {(title || right) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && <h2 className="display text-[18px] font-semibold">{title}</h2>}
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
  const base = 'inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[15px] font-semibold transition active:scale-[0.97] disabled:opacity-40'
  const styles =
    variant === 'primary'
      ? (!color || color === 'var(--color-ink)' ? { background: 'var(--color-solid)', color: 'var(--color-on-solid)' } : { background: color, color: '#fff' })
      : variant === 'soft'
        ? { background: color ? `color-mix(in srgb, ${color} 12%, transparent)` : 'var(--color-field)', color: color ?? 'var(--color-ink)' }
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
      className="shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95"
      style={active ? (color === 'var(--color-ink)' ? { background: 'var(--color-solid)', color: 'var(--color-on-solid)' } : { background: color, color: '#fff' }) : { color: 'var(--color-ink)', background: 'var(--color-field)' }}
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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`color-mix(in srgb, ${color} 14%, transparent)`} strokeWidth={stroke} />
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
  'w-full rounded-[14px] border border-transparent bg-field px-3.5 py-2.5 text-[16px] outline-none transition focus:border-line focus:bg-card num'

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-[16px] bg-field px-4 py-5 text-center text-sm text-muted">{children}</div>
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

/** Concentric progress rings (outer first). */
export function Rings({ rings, size = 120, stroke = 11, gap = 3 }: { rings: { value: number; max: number; color: string }[]; size?: number; stroke?: number; gap?: number }) {
  // the rings fill up when the page opens
  const [on, setOn] = useState(false)
  useEffect(() => { const h = requestAnimationFrame(() => setOn(true)); return () => cancelAnimationFrame(h) }, [])
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0" aria-hidden>
      {rings.map((r, i) => {
        const rad = size / 2 - stroke / 2 - i * (stroke + gap)
        const c = 2 * Math.PI * rad
        const pct = on && r.max > 0 ? Math.min(1, r.value / r.max) : 0
        return (
          <g key={i}>
            <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={r.color} strokeOpacity={0.22} strokeWidth={stroke} />
            <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={r.color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} style={{ transition: `stroke-dashoffset 1100ms cubic-bezier(.2,.8,.2,1) ${i * 90}ms` }} />
          </g>
        )
      })}
    </svg>
  )
}

/** A few slow snowflakes over the home photo in winter. */
function Snow() {
  return (
    <div className="absolute inset-0" aria-hidden>
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="snowflake absolute top-[-8px] rounded-full bg-white"
          style={{ left: `${(i * 41) % 100}%`, width: 2 + (i % 3), height: 2 + (i % 3), opacity: 0.5 + (i % 4) * 0.12, animationDelay: `${-(i * 0.9) % 9}s`, animationDuration: `${8 + (i % 5) * 1.6}s`, ['--sway' as string]: `${(i % 2 ? 1 : -1) * (8 + (i % 4) * 6)}px` }} />
      ))}
    </div>
  )
}
