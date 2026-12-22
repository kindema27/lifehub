// Charts of the Spese section, hand-drawn in SVG: month pace, calendar of the days, income vs spending
// over a year, spending areas over six months. Colors: the validated category palette (logic.ts), teal for
// income, coral for spending, one teal ramp for the calendar. Text always in the text inks.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { areasByMonth, dailySpend, flowOf, monthPace, monthlyFlow, shiftMonth } from '../../finance/charts'
import { darkTone, monthOf, prevMonth } from '../../finance/logic'
import { useDark } from '../../lib/theme'
import type { Category, Txn } from '../../finance/types'
import { dateKey } from '../../lib/calc'
import { Card } from '../../ui'

// Chart colors by role. Dark mode has its own steps (validated on the dark card surface #1f2236),
// not an inversion. The charts read these at render time; useChartTheme() switches them.
const LIGHT = {
  INK: '#1b1d33', MUTED: '#5f637a', GRID: 'rgba(44,48,84,.09)', AXIS0: 'rgba(44,48,84,.28)', WELL: 'rgba(44,48,84,.05)', RING: '#fff',
  TEAL: '#0e8f86', CORAL: '#dd5b2f', PREV: '#a3abb8', BUDGET: '#8b8da0', GOOD: '#2f8f4e', BAD: '#c2364f', FUTURE: 'rgba(95,99,122,.45)',
  RAMP: ['#d9f0ed', '#a6dcd4', '#64bfb4', '#22988c', '#0b6b63'], // calendar, little → a lot
}
const DARK: typeof LIGHT = {
  INK: '#eceef8', MUTED: '#a7abc2', GRID: 'rgba(255,255,255,.08)', AXIS0: 'rgba(255,255,255,.3)', WELL: 'rgba(255,255,255,.05)', RING: '#1f2236',
  TEAL: '#1fa898', CORAL: '#e86a3e', PREV: '#6b7389', BUDGET: '#8a8ea6', GOOD: '#3fb565', BAD: '#e8677a', FUTURE: 'rgba(167,171,194,.4)',
  RAMP: ['#1d3a40', '#1c5a56', '#1f8379', '#36ad9f', '#86dccf'],
}
let { INK, MUTED, GRID, AXIS0, WELL, RING, TEAL, CORAL, PREV, BUDGET, GOOD, BAD, FUTURE, RAMP } = LIGHT
let DARK_ON = false
function useChartTheme() {
  const dark = useDark()
  if (dark !== DARK_ON || INK !== (dark ? DARK : LIGHT).INK) {
    ({ INK, MUTED, GRID, AXIS0, WELL, RING, TEAL, CORAL, PREV, BUDGET, GOOD, BAD, FUTURE, RAMP } = dark ? DARK : LIGHT)
    DARK_ON = dark
  }
  return dark
}
/** A category's color, stepped for the current theme. */
const tone = (c: string) => (DARK_ON ? darkTone(c) : c)

const eur = (n: number) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
const short = (n: number) => (Math.abs(n) >= 1000 ? `${(n / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })}k` : Math.round(n).toLocaleString('it-IT'))
const monthName = (m: string, style: 'long' | 'short' = 'long') => new Date(m + '-15T12:00').toLocaleDateString('it-IT', { month: style })
const INITIAL = ['G', 'F', 'M', 'A', 'M', 'G', 'L', 'A', 'S', 'O', 'N', 'D']

/** Round axis top and its ticks: 0, step, 2·step… */
function nice(max: number, ticks = 3) {
  if (max <= 0) return { top: 100, step: 50 }
  const raw = max / ticks
  const p = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((s) => s >= raw)!
  return { top: Math.ceil(max / step) * step, step }
}

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(320)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => el.clientWidth > 120 && setW(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** Tooltip box inside a chart, kept within its sides. */
function Tip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const tw = 176
  const left = Math.max(0, Math.min(width - tw, x - tw / 2))
  return (
    <div className="pointer-events-none absolute z-10 rounded-[12px] bg-card px-3 py-2 text-[12.5px] leading-snug shadow-[0_10px_28px_-8px_rgba(27,29,51,.35)] ring-1 ring-black/5" style={{ left, top: y, width: tw, color: INK }}>
      {children}
    </div>
  )
}

/** Bar with rounded end away from the baseline (r = 4, as the data end). */
function barPath(x: number, y0: number, y1: number, w: number, r = 4) {
  const up = y1 < y0
  const h = Math.abs(y1 - y0)
  const rr = Math.min(r, h, w / 2)
  if (h < 0.5) return ''
  return up
    ? `M${x},${y0}V${y1 + rr}Q${x},${y1} ${x + rr},${y1}H${x + w - rr}Q${x + w},${y1} ${x + w},${y1 + rr}V${y0}Z`
    : `M${x},${y0}V${y1 - rr}Q${x},${y1} ${x + rr},${y1}H${x + w - rr}Q${x + w},${y1} ${x + w},${y1 - rr}V${y0}Z`
}

function Legend({ items }: { items: { label: string; color: string; dot?: boolean; dashed?: boolean }[] }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]" style={{ color: MUTED }}>
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          {i.dashed ? (
            <svg width="16" height="6" aria-hidden><line x1="0" y1="3" x2="16" y2="3" stroke={i.color} strokeWidth="2" strokeDasharray="4 3" /></svg>
          ) : (
            <span className={i.dot ? 'h-2 w-2 rounded-full' : 'h-2.5 w-2.5 rounded-[3px]'} style={{ background: i.color }} aria-hidden />
          )}
          {i.label}
        </span>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- month pace

/** Running total of the month against last month, with the budget as a reference line. */
export function PaceChart({ txns, cats, month, budget }: { txns: Txn[]; cats: Category[]; month: string; budget: number }) {
  useChartTheme()
  const today = dateKey()
  const p = useMemo(() => monthPace(txns, cats, month, today), [txns, cats, month, today])
  const [ref, W] = useWidth<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)
  const H = 176
  const pad = { l: 38, r: 10, t: 12, b: 22 }
  const days = Math.max(p.cur.length, p.prev.length)
  const { top, step } = nice(Math.max(p.prevTotal, p.cur[p.upTo - 1] ?? 0, budget > 0 && budget < (p.prevTotal || 1) * 1.6 ? budget : 0, 1))
  const x = (i: number) => pad.l + (i / Math.max(1, days - 1)) * (W - pad.l - pad.r)
  const y = (v: number) => pad.t + (1 - v / top) * (H - pad.t - pad.b)
  const line = (a: number[], n: number) => a.slice(0, n).map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const curPath = line(p.cur, p.upTo)
  const area = p.upTo > 1 ? `${curPath}L${x(p.upTo - 1)},${y(0)}L${x(0)},${y(0)}Z` : ''
  const live = monthOf(today) === month
  const diff = p.spent - p.prevSameDay
  const prevName = monthName(prevMonth(month))
  const showBudget = budget > 0 && budget <= top
  const pick = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect()
    const i = Math.round(((clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (days - 1))
    setHover(Math.max(0, Math.min(days - 1, i)))
  }
  if (!p.upTo && !p.prevTotal) return null
  return (
    <Card>
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[13px]" style={{ color: MUTED }}>{live ? 'Speso finora' : `Speso a ${monthName(month)}`}</div>
          <div className="display num text-[34px] font-bold leading-none" style={{ color: INK }}>{eur(p.spent)}</div>
        </div>
        {p.prevSameDay > 0 && (
          <div className="pb-1 text-right text-[13px] leading-tight" style={{ color: MUTED }}>
            <span className="num font-semibold" style={{ color: diff > 0 ? BAD : GOOD }}>{diff > 0 ? '▲' : '▼'} {eur(Math.abs(diff))}</span>
            <div>{diff > 0 ? 'in più' : 'in meno'} di {prevName}{live ? ' a oggi' : ''}</div>
          </div>
        )}
      </div>
      <div ref={ref} className="relative mt-3 touch-pan-y select-none" onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
        <svg width={W} height={H} role="img" aria-label={`Spesa cumulata del mese: ${eur(p.spent)}; ${prevName}: ${eur(p.prevTotal)}`}>
          <defs>
            <linearGradient id="pace-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={TEAL} stopOpacity="0.22" />
              <stop offset="1" stopColor={TEAL} stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: Math.round(top / step) + 1 }, (_, k) => k * step).map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10.5" fill={MUTED} className="num">{short(v)}</text>
            </g>
          ))}
          {[1, 10, 20, days].map((d) => (
            <text key={d} x={x(d - 1)} y={H - 6} textAnchor={d === 1 ? 'start' : d === days ? 'end' : 'middle'} fontSize="10.5" fill={MUTED} className="num">{d}</text>
          ))}
          {showBudget && (
            <g>
              <line x1={pad.l} x2={W - pad.r} y1={y(budget)} y2={y(budget)} stroke={INK} strokeOpacity="0.35" strokeDasharray="2 4" strokeWidth="1.5" />
              <text x={W - pad.r} y={y(budget) - 5} textAnchor="end" fontSize="10.5" fill={MUTED}>budget {eur(budget)}</text>
            </g>
          )}
          <path d={line(p.prev, p.prev.length)} fill="none" stroke={PREV} strokeWidth="2" strokeDasharray="5 4" strokeLinejoin="round" />
          {area && <path d={area} fill="url(#pace-fill)" />}
          <path d={curPath} fill="none" stroke={TEAL} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {p.upTo > 0 && <circle cx={x(p.upTo - 1)} cy={y(p.cur[p.upTo - 1])} r="5" fill={TEAL} stroke={RING} strokeWidth="2" />}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke={INK} strokeOpacity="0.25" />
              {hover < p.prev.length && <circle cx={x(hover)} cy={y(p.prev[hover])} r="4" fill={PREV} stroke={RING} strokeWidth="2" />}
              {hover < p.upTo && <circle cx={x(hover)} cy={y(p.cur[hover])} r="4.5" fill={TEAL} stroke={RING} strokeWidth="2" />}
            </g>
          )}
        </svg>
        {hover !== null && (
          <Tip x={x(hover)} y={-8} width={W}>
            <div className="font-semibold">Fino al {hover + 1} {monthName(month, 'short')}</div>
            {hover < p.upTo ? <div className="num">{eur(p.cur[hover])}</div> : <div style={{ color: MUTED }}>giorno non ancora passato</div>}
            {hover < p.prev.length && <div className="num" style={{ color: MUTED }}>{prevName}: {eur(p.prev[hover])}</div>}
          </Tip>
        )}
      </div>
      <div className="mt-2">
        <Legend items={[{ label: monthName(month), color: TEAL }, { label: prevName, color: PREV, dashed: true }, ...(showBudget ? [{ label: 'budget', color: BUDGET, dashed: true }] : [])]} />
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------- calendar

/** Calendar of the month: each day as dark as what you spent, tap a day to see its movements. */
export function CalendarChart({ txns, cats, month }: { txns: Txn[]; cats: Category[]; month: string }) {
  useChartTheme()
  const days = useMemo(() => dailySpend(txns, cats, month), [txns, cats, month])
  const [sel, setSel] = useState<number | null>(null)
  useEffect(() => setSel(null), [month])
  const today = dateKey()
  const nz = days.filter((v) => v > 0).sort((a, b) => a - b)
  if (!nz.length) return null
  const q = (f: number) => nz[Math.min(nz.length - 1, Math.floor(f * nz.length))]
  const cuts = [q(0.2), q(0.4), q(0.6), q(0.8)]
  const bin = (v: number) => (v <= 0 ? -1 : cuts.filter((c) => v > c).length)
  const first = (new Date(month + '-01T12:00').getDay() + 6) % 7 // Monday = 0
  const maxDay = days.indexOf(Math.max(...days))
  const passed = days.filter((_, i) => `${month}-${String(i + 1).padStart(2, '0')}` <= today).length
  const free = days.slice(0, passed).filter((v) => v === 0).length
  const selDate = sel !== null ? `${month}-${String(sel + 1).padStart(2, '0')}` : null
  const selTx = selDate
    ? txns.filter((t) => t.date === selDate && flowOf(t, cats)?.kind === 'out').sort((a, b) => a.amount - b.amount).slice(0, 4)
    : []
  return (
    <Card title="Giorni di spesa" right={<span className="text-xs" style={{ color: MUTED }}>tocca un giorno</span>}>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold" style={{ color: MUTED }}>
        {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1.5" role="grid" aria-label="Spesa per giorno">
        {Array.from({ length: first }, (_, i) => <div key={'e' + i} />)}
        {days.map((v, i) => {
          const b = bin(v)
          const date = `${month}-${String(i + 1).padStart(2, '0')}`
          const future = date > today
          return (
            <button
              key={i}
              onClick={() => setSel(sel === i ? null : i)}
              aria-label={`${i + 1} ${monthName(month)}: ${future ? 'non ancora' : eur(v)}`}
              className="num relative flex aspect-square items-center justify-center rounded-[9px] text-[12.5px] font-semibold transition active:scale-95"
              style={{
                background: b < 0 ? WELL : RAMP[b],
                color: b >= 3 ? (DARK_ON ? '#0e1020' : '#fff') : future ? FUTURE : INK,
                boxShadow: sel === i ? `0 0 0 2px ${RING}, 0 0 0 4px ${INK}` : date === today ? `inset 0 0 0 2px ${INK}` : undefined,
              }}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      {sel !== null ? (
        <div className="mt-3 rounded-[14px] px-3 py-2.5" style={{ background: WELL }}>
          <div className="flex items-baseline justify-between text-[14px]">
            <span className="font-semibold capitalize">{new Date(selDate + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
            <span className="num font-bold">{eur(days[sel])}</span>
          </div>
          {selTx.length ? (
            <ul className="mt-1 space-y-0.5 text-[13px]" style={{ color: MUTED }}>
              {selTx.map((t) => (
                <li key={t.id} className="flex justify-between gap-3"><span className="truncate">{t.description}</span><span className="num shrink-0">{eur(-t.amount)}</span></li>
              ))}
            </ul>
          ) : <div className="text-[13px]" style={{ color: MUTED }}>Nessuna spesa.</div>}
        </div>
      ) : (
        <div className="mt-3 text-[12.5px]" style={{ color: MUTED }}>
          <div>{free} {free === 1 ? 'giorno' : 'giorni'} senza spese · il più caro: <b className="num" style={{ color: INK }}>{maxDay + 1} {monthName(month, 'short')}, {eur(days[maxDay])}</b></div>
          <div className="mt-1.5 flex items-center justify-end gap-1">meno {RAMP.map((c) => <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: c }} />)} più</div>
        </div>
      )}
    </Card>
  )
}

// ---------------------------------------------------------------- income vs spending, 12 months

/** Twelve months: income up, spending down, the balance as a dot. Tap a month to open it. */
export function FlowChart({ txns, cats, month, onPick }: { txns: Txn[]; cats: Category[]; month: string; onPick: (m: string) => void }) {
  useChartTheme()
  const rows = useMemo(() => {
    const cur = monthOf(dateKey())
    return monthlyFlow(txns, cats, month < shiftMonth(cur, -11) ? month : cur, 12) // the last 12 months, or up to an older month you opened
  }, [txns, cats, month])
  const [ref, W] = useWidth<HTMLDivElement>()
  const [tip, setTip] = useState<number | null>(null)
  const used = rows.filter((r) => r.income || r.expenses)
  if (used.length < 2) return null
  const H = 210
  const pad = { l: 38, r: 6, t: 10, b: 30 }
  const up = nice(Math.max(...rows.map((r) => Math.max(r.income, r.net))), 3)
  const down = nice(Math.max(...rows.map((r) => Math.max(r.expenses, -r.net))), 3)
  const span = up.top + down.top
  const plotH = H - pad.t - pad.b
  const y = (v: number) => pad.t + ((up.top - v) / span) * plotH
  const slot = (W - pad.l - pad.r) / rows.length
  const bw = Math.min(22, slot * 0.58)
  const cx = (i: number) => pad.l + slot * i + slot / 2
  const avg = used.reduce((s, r) => s + r.net, 0) / used.length
  const ticks = [...Array.from({ length: Math.round(up.top / up.step) + 1 }, (_, k) => k * up.step), ...Array.from({ length: Math.round(down.top / down.step) }, (_, k) => -(k + 1) * down.step)]
  const r = tip !== null ? rows[tip] : null
  return (
    <Card title="Entrate e uscite" right={<span className="text-xs" style={{ color: MUTED }}>ultimi 12 mesi</span>}>
      <div className="mb-2 text-[13px]" style={{ color: MUTED }}>
        Saldo medio <b className="num" style={{ color: avg >= 0 ? GOOD : BAD }}>{avg >= 0 ? '+' : '−'}{eur(Math.abs(avg))}</b> al mese
        {used.length < 12 ? ` (${used.length} mesi con movimenti)` : ''}
      </div>
      <div ref={ref} className="relative select-none" onPointerLeave={() => setTip(null)}>
        <svg width={W} height={H} role="img" aria-label="Entrate e uscite degli ultimi 12 mesi">
          {ticks.map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={v === 0 ? AXIS0 : GRID} />
              <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10.5" fill={MUTED} className="num">{v === 0 ? '0' : (v > 0 ? '+' : '−') + short(Math.abs(v))}</text>
            </g>
          ))}
          {rows.map((row, i) => {
            const on = row.month === month
            const dim = tip !== null ? tip !== i : !on
            const m = Number(row.month.slice(5)) - 1
            return (
              <g key={row.month} opacity={dim ? 0.55 : 1} style={{ transition: 'opacity .2s' }}>
                <path d={barPath(cx(i) - bw / 2, y(0) - 1, y(row.income), bw)} fill={TEAL} />
                <path d={barPath(cx(i) - bw / 2, y(0) + 1, y(-row.expenses), bw)} fill={CORAL} />
                {(row.income || row.expenses) > 0 && <circle cx={cx(i)} cy={y(row.net)} r="3.6" fill={INK} stroke={RING} strokeWidth="2" />}
                <text x={cx(i)} y={H - 15} textAnchor="middle" fontSize="11" fontWeight={on ? 700 : 500} fill={on ? INK : MUTED}>{INITIAL[m]}</text>
                {(m === 0 || i === 0) && <text x={cx(i)} y={H - 2} textAnchor="middle" fontSize="9.5" fill={MUTED} className="num">{row.month.slice(0, 4)}</text>}
                <rect
                  x={pad.l + slot * i} y={0} width={slot} height={H} fill="transparent"
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setTip(i)}
                  onClick={() => { setTip(i); onPick(row.month) }}
                  style={{ cursor: 'pointer' }}
                >
                  <title>{monthName(row.month)}</title>
                </rect>
              </g>
            )
          })}
        </svg>
        {r && tip !== null && (
          <Tip x={cx(tip)} y={4} width={W}>
            <div className="font-semibold capitalize">{monthName(r.month)} {r.month.slice(0, 4)}</div>
            <div className="num flex justify-between"><span style={{ color: MUTED }}>Entrate</span>{eur(r.income)}</div>
            <div className="num flex justify-between"><span style={{ color: MUTED }}>Uscite</span>{eur(r.expenses)}</div>
            <div className="num flex justify-between font-semibold"><span>Saldo</span><span style={{ color: r.net >= 0 ? GOOD : BAD }}>{r.net >= 0 ? '+' : '−'}{eur(Math.abs(r.net))}</span></div>
          </Tip>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <Legend items={[{ label: 'Entrate', color: TEAL }, { label: 'Uscite', color: CORAL }, { label: 'Saldo', color: INK, dot: true }]} />
        <span className="text-[11.5px]" style={{ color: MUTED }}>tocca per aprire il mese</span>
      </div>
      <TableView
        head={['Mese', 'Entrate', 'Uscite', 'Saldo']}
        rows={rows.filter((x) => x.income || x.expenses).reverse().map((x) => [`${monthName(x.month, 'short')} ${x.month.slice(2, 4)}`, eur(x.income), eur(x.expenses), (x.net >= 0 ? '+' : '−') + eur(Math.abs(x.net))])}
      />
    </Card>
  )
}

// ---------------------------------------------------------------- areas over six months

/** Six months of spending, stacked by area: where the money goes, and how that moves. */
export function AreasChart({ txns, cats, month, onPick }: { txns: Txn[]; cats: Category[]; month: string; onPick: (m: string) => void }) {
  useChartTheme()
  const data = useMemo(() => areasByMonth(txns, cats, month, 6), [txns, cats, month])
  const [ref, W] = useWidth<HTMLDivElement>()
  const [tip, setTip] = useState<number | null>(null)
  useEffect(() => setTip(null), [month])
  const totals = data.months.map((_, i) => data.series.reduce((s, x) => s + x.values[i], 0))
  if (totals.filter((t) => t > 0).length < 2) return null
  const H = 200
  const pad = { l: 38, r: 6, t: 18, b: 22 }
  const { top, step } = nice(Math.max(...totals), 3)
  const y = (v: number) => pad.t + (1 - v / top) * (H - pad.t - pad.b)
  const slot = (W - pad.l - pad.r) / data.months.length
  const bw = Math.min(40, slot * 0.6)
  const GAP = 2
  const sel = tip ?? data.months.indexOf(month)
  return (
    <Card title="Dove vanno i soldi" right={<span className="text-xs" style={{ color: MUTED }}>6 mesi per area</span>}>
      <div ref={ref} className="relative select-none" onPointerLeave={() => setTip(null)}>
        <svg width={W} height={H} role="img" aria-label="Spese per area negli ultimi sei mesi">
          {Array.from({ length: Math.round(top / step) + 1 }, (_, k) => k * step).map((v) => (
            <g key={v}>
              <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke={GRID} />
              <text x={pad.l - 6} y={y(v) + 3.5} textAnchor="end" fontSize="10.5" fill={MUTED} className="num">{short(v)}</text>
            </g>
          ))}
          {data.months.map((m, i) => {
            const x0 = pad.l + slot * i + (slot - bw) / 2
            let acc = 0
            const segs = data.series.filter((s) => s.values[i] > 0)
            return (
              <g key={m} opacity={sel >= 0 && sel !== i ? 0.5 : 1} style={{ transition: 'opacity .2s' }}>
                {segs.map((s, k) => {
                  const v0 = acc
                  acc += s.values[i]
                  const yb = y(v0) - (k ? GAP / 2 : 0)
                  const yt = y(acc) + (k < segs.length - 1 ? GAP / 2 : 0)
                  return k === segs.length - 1
                    ? <path key={s.id} d={barPath(x0, yb, yt, bw)} fill={tone(s.color)} />
                    : <rect key={s.id} x={x0} y={yt} width={bw} height={Math.max(0, yb - yt)} fill={tone(s.color)} />
                })}
                {totals[i] > 0 && <text x={x0 + bw / 2} y={y(totals[i]) - 5} textAnchor="middle" fontSize="10.5" fontWeight="600" fill={INK} className="num">{short(totals[i])}</text>}
                <text x={x0 + bw / 2} y={H - 6} textAnchor="middle" fontSize="11" fontWeight={m === month ? 700 : 500} fill={m === month ? INK : MUTED} className="capitalize">{monthName(m, 'short').replace('.', '')}</text>
                <rect x={pad.l + slot * i} y={0} width={slot} height={H} fill="transparent" style={{ cursor: 'pointer' }}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && setTip(i)}
                  onClick={() => { setTip(i); onPick(m) }} />
              </g>
            )
          })}
        </svg>
      </div>
      {sel >= 0 && (
        <div className="mt-2 rounded-[14px] px-3 py-2.5" style={{ background: WELL }}>
          <div className="mb-1 flex items-baseline justify-between text-[14px]">
            <span className="font-semibold capitalize">{monthName(data.months[sel])}</span>
            <span className="num font-bold">{eur(totals[sel])}</span>
          </div>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[12.5px]">
            {data.series.filter((s) => s.values[sel] > 0).sort((a, b) => b.values[sel] - a.values[sel]).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5" style={{ color: MUTED }}><span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: tone(s.color) }} /><span className="truncate">{s.name}</span></span>
                <span className="num shrink-0" style={{ color: INK }}>{eur(s.values[sel])}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-2">
        <Legend items={data.series.map((s) => ({ label: s.name, color: tone(s.color) }))} />
      </div>
    </Card>
  )
}

/** The numbers of a chart as a table, folded (for reading them exactly, or without colors). */
function TableView({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <details className="mt-2 text-[12.5px]">
      <summary className="cursor-pointer select-none" style={{ color: MUTED }}>Vedi i numeri</summary>
      <table className="num mt-2 w-full">
        <thead><tr style={{ color: MUTED }}>{head.map((h, i) => <th key={h} className={`py-1 font-medium ${i ? 'text-right' : 'text-left'}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, i) => <td key={i} className={`py-1 ${i ? 'text-right' : 'capitalize'}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </details>
  )
}
