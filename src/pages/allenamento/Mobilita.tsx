// Mobility breaks every N hours against sitting all day: today's breaks, routines, reminders, guided session.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addBreak, deleteBreak, refreshMobilityReminders, routineName, useBreaks } from '../../mobility/data'
import { isSeated, routineAreas, routineMinutes, sittingFor, slotStates, slotsOfDay, stepsOf, suggestRoutine, windowOf, type SlotState } from '../../mobility/logic'
import { ROUTINES, ROUTINE_BY_ID } from '../../mobility/routines'
import { ensurePermission } from '../../lib/notify'
import { buzz, chime } from '../../lib/sound'
import { dateKey } from '../../lib/calc'
import { useBackClose } from '../../lib/back'
import { setSetting, useSetting } from '../../settings'
import { fmtHM } from '../../work/schedule'
import { Card } from '../../ui'

const C = '#e07a12'
const DEEP = '#9a4a06'
const DAYS = [[1, 'L'], [2, 'M'], [3, 'M'], [4, 'G'], [5, 'V'], [6, 'S'], [0, 'D']] as const
const minOf = (ms: number) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes() }
const fmtDur = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`)

function useNowMin() {
  const [n, setN] = useState(() => minOf(Date.now()))
  useEffect(() => { const t = window.setInterval(() => setN(minOf(Date.now())), 30_000); return () => clearInterval(t) }, [])
  return n
}

const STATE_STYLE: Record<SlotState, { bg: string; fg: string; label: string }> = {
  fatta: { bg: C, fg: '#fff', label: 'fatta' },
  saltata: { bg: 'var(--color-field)', fg: 'var(--color-muted)', label: 'saltata' },
  ora: { bg: '#fff', fg: C, label: 'adesso' },
  prossima: { bg: '#fff', fg: 'var(--color-ink)', label: 'prossima' },
  dopo: { bg: 'rgb(255 255 255 / .6)', fg: 'var(--color-muted)', label: '' },
}

/** Today's breaks: slots, which are done, whether one is due now. */
function useMobilityToday() {
  const s = useSetting('mobility')
  const work = useSetting('work')
  const breaks = useBreaks(14)
  const nowMin = useNowMin()
  const today = dateKey()
  const weekday = new Date().getDay()
  const w = windowOf(s, work)
  const slots = slotsOfDay(weekday, w, s.every)
  const todays = breaks.filter((b) => b.date === today)
  const states = slotStates(slots, todays.map((b) => minOf(b.at)), nowMin, s.every)
  const doneCount = states.filter((x) => x === 'fatta').length
  const last = todays.length ? minOf(todays[todays.length - 1].at) : null
  const sitting = sittingFor(nowMin, w, weekday, last)
  const due = states.includes('ora') || (sitting != null && sitting >= s.every)
  const next = slots[states.indexOf('prossima')] as number | undefined
  return { s, work, breaks, w, slots, todays, states, doneCount, sitting, due, next }
}

/** One line for the home Sport card. */
export function MobilityRow() {
  const nav = useNavigate()
  const { s, slots, doneCount, due, next, breaks } = useMobilityToday()
  if (!s.on && !slots.length) return null
  const r = suggestRoutine(breaks)
  return (
    <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
      <button onClick={() => nav('/allenamento/mobilita')} className="min-w-0 text-left">
        <div className="text-[15px] font-semibold">Mobilità {slots.length ? <span className="num">{doneCount} di {slots.length}</span> : null}</div>
        <div className="text-sm text-muted">{due ? 'È ora di una pausa' : next != null ? `Prossima pausa alle ${fmtHM(next)}` : 'Pause finite per oggi'}</div>
      </button>
      {(due || !slots.length) && (
        <button onClick={() => nav(`/allenamento/mobilita/${r.id}`)} className="shrink-0 rounded-full px-3.5 py-2 text-[13.5px] font-semibold text-white" style={{ background: C }}>
          Inizia {routineMinutes(r)} min
        </button>
      )}
    </div>
  )
}

export default function MobilitaTab() {
  const nav = useNavigate()
  const { s, work, breaks, w, slots, todays, states, doneCount, sitting, due, next } = useMobilityToday()
  const [seated, setSeated] = useState(false)
  const suggested = suggestRoutine(breaks, { seated })
  const [open, setOpen] = useState<string | null>(null)
  const start = (id: string) => nav(`/allenamento/mobilita/${id}`)

  const save = async (patch: Partial<typeof s>) => {
    await setSetting('mobility', patch)
    if (patch.on) await ensurePermission().catch(() => false)
    await refreshMobilityReminders()
  }

  // last 7 days: breaks per day
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 6 + i)
    const k = dateKey(d)
    return { k, label: d.toLocaleDateString('it-IT', { weekday: 'narrow' }), n: breaks.filter((b) => b.date === k).length, target: slotsOfDay(d.getDay(), w, s.every).length }
  }), [breaks, w, s.every])

  return (
    <>
      <section className="surface overflow-hidden p-0">
        <div className="p-4 pb-3" style={{ background: due ? `linear-gradient(135deg, ${C}, #f0a04b)` : undefined, color: due ? '#fff' : undefined }}>
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="display text-[19px] font-semibold">{due ? 'È ora di muoverti' : 'Pause di oggi'}</h2>
            {slots.length > 0 && <span className="num text-[14px] font-semibold" style={{ opacity: 0.85 }}>{doneCount} di {slots.length}</span>}
          </div>
          <p className="mt-0.5 text-[14px]" style={{ opacity: due ? 0.9 : 1, color: due ? undefined : 'var(--color-muted)' }}>
            {sitting != null && sitting >= 20 ? `Seduto da ${fmtDur(sitting)}. ` : ''}
            {slots.length === 0 ? 'Oggi non hai pause in programma: puoi farne una quando vuoi.' : due ? 'Pochi minuti bastano a sciogliere schiena e anche.' : next != null ? `Prossima pausa alle ${fmtHM(next)}.` : doneCount === slots.length ? 'Tutte fatte, ottimo lavoro.' : 'Per oggi le pause sono finite.'}
          </p>
          {slots.length > 0 && (
            <div className="mt-3 flex gap-1.5">
              {slots.map((t, i) => {
                const st = STATE_STYLE[states[i]]
                return (
                  <div key={t} className="flex-1 rounded-[12px] px-1 py-1.5 text-center" style={{ background: due && states[i] !== 'fatta' ? 'rgb(255 255 255 / .22)' : st.bg, color: due && states[i] !== 'fatta' ? '#fff' : st.fg, boxShadow: states[i] === 'ora' || states[i] === 'prossima' ? `inset 0 0 0 1.5px ${due ? '#fff' : C}` : undefined }}>
                    <div className="num text-[14px] font-semibold">{fmtHM(t)}</div>
                    <div className="text-[11px]">{states[i] === 'fatta' ? '✓ fatta' : st.label || ' '}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
        <div className="border-t border-line p-4 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-muted">Consigliata adesso</div>
            <button onClick={() => setSeated(!seated)} className="rounded-full px-2.5 py-1 text-[12px] font-semibold" style={seated ? { background: C, color: '#fff' } : { background: 'var(--color-field)' }}>
              Senza alzarmi
            </button>
          </div>
          <div className="mt-1 display text-[20px] font-semibold">{suggested.name}</div>
          <div className="text-[13px] text-muted">{routineMinutes(suggested)} min · {routineAreas(suggested).join(', ').toLowerCase()}</div>
          <button onClick={() => start(suggested.id)} className="mt-3 h-12 w-full rounded-full text-[16px] font-semibold text-white active:scale-[0.99]" style={{ background: C }}>
            Inizia la pausa
          </button>
          <button onClick={() => addBreak('', 0, true)} className="mt-1.5 w-full py-2 text-[13.5px] font-semibold" style={{ color: DEEP }}>
            L’ho fatta per conto mio
          </button>
        </div>
      </section>

      <Card title="Routine">
        <ul className="-mx-1 space-y-1.5">
          {ROUTINES.map((r) => {
            const isOpen = open === r.id
            return (
              <li key={r.id} className="rounded-[16px] bg-field px-3 py-2.5">
                <div className="flex items-center gap-3">
                  <button onClick={() => setOpen(isOpen ? null : r.id)} className="min-w-0 flex-1 text-left">
                    <div className="text-[15.5px] font-semibold">{r.name}{isSeated(r) && <span className="ml-1.5 text-[11.5px] font-semibold" style={{ color: DEEP }}>da seduto</span>}</div>
                    <div className="text-[12.5px] text-muted">{routineMinutes(r)} min · {r.blurb}</div>
                  </button>
                  <button onClick={() => start(r.id)} aria-label={`Inizia ${r.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white" style={{ background: C }}>
                    <svg width="14" height="16" viewBox="0 0 14 16" aria-hidden><path d="M1 1.5v13l12-6.5z" fill="currentColor" /></svg>
                  </button>
                </div>
                {isOpen && (
                  <ol className="mt-2 space-y-1.5 border-t border-line pt-2">
                    {r.exercises.map((id) => {
                      const st = stepsOf({ ...r, exercises: [id] })
                      const e = st[0]?.ex
                      if (!e) return null
                      return (
                        <li key={id} className="text-[13.5px]">
                          <span className="font-semibold">{e.name}</span> <span className="text-muted">· {e.sides ? `${e.seconds} s per lato` : `${e.seconds} s`}</span>
                          <div className="text-[12.5px] text-muted">{e.how}</div>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </li>
            )
          })}
        </ul>
      </Card>

      <Card title="Promemoria">
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="block text-[15px] font-semibold">Ricordamelo</span>
            <span className="block text-[12.5px] text-muted">Tocca la notifica per iniziare. “Fatto” e “Tra 15 min” funzionano senza aprire l’app</span>
          </span>
          <input type="checkbox" className="h-6 w-6 accent-[#e07a12]" checked={s.on} onChange={(e) => save({ on: e.target.checked })} aria-label="Promemoria mobilità" />
        </label>
        <div className="mt-3 text-xs font-semibold text-muted">Ogni</div>
        <div className="mt-1 flex gap-1.5">
          {[60, 90, 120, 150].map((m) => (
            <button key={m} onClick={() => save({ every: m })} className="flex-1 rounded-full py-1.5 text-[14px] font-semibold" style={s.every === m ? { background: C, color: '#fff' } : { background: 'var(--color-field)' }}>
              {m % 60 ? `${Math.floor(m / 60)} h ½` : `${m / 60} ${m === 60 ? 'ora' : 'ore'}`}
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-1 rounded-full bg-field p-1">
          {([[true, 'Orari di lavoro'], [false, 'Orari miei']] as const).map(([v, l]) => (
            <button key={l} onClick={() => save({ useWork: v })} className="flex-1 rounded-full py-1.5 text-[13.5px] font-semibold" style={s.useWork === v ? { background: '#fff', color: DEEP } : { color: 'var(--color-muted)' }}>{l}</button>
          ))}
        </div>
        {s.useWork ? (
          <p className="mt-2 text-[12.5px] text-muted">
            Dalle {work.dayStart} alle {work.dayEnd}, {DAYS.filter(([d]) => work.workdays.includes(d)).map(([, l]) => l).join(' ')}. Li cambi in Lavoro.
            <label className="mt-1.5 flex items-center gap-2 text-ink"><input type="checkbox" className="accent-[#e07a12]" checked={s.skipLunch} onChange={(e) => save({ skipLunch: e.target.checked })} /> Nessuna pausa durante il pranzo ({work.lunchStart})</label>
          </p>
        ) : (
          <div className="mt-2 space-y-2">
            <div className="flex items-center gap-2 text-[14px]">
              Dalle <input type="time" value={s.start} onChange={(e) => save({ start: e.target.value })} className="h-9 rounded-[10px] bg-field px-2" aria-label="Inizio" />
              alle <input type="time" value={s.end} onChange={(e) => save({ end: e.target.value })} className="h-9 rounded-[10px] bg-field px-2" aria-label="Fine" />
            </div>
            <div className="flex gap-1">
              {DAYS.map(([d, l], i) => (
                <button key={i} onClick={() => save({ days: s.days.includes(d) ? s.days.filter((x) => x !== d) : [...s.days, d] })} className="h-9 flex-1 rounded-full text-[13px] font-semibold"
                  style={s.days.includes(d) ? { background: C, color: '#fff' } : { background: 'var(--color-field)' }}>{l}</button>
              ))}
            </div>
          </div>
        )}
        {slots.length > 0 && <p className="mt-2 text-[12.5px] text-muted">Oggi: {slots.map(fmtHM).join(', ')}. Se fai una pausa prima, quella notifica salta.</p>}
      </Card>

      <Card title="Ultimi 7 giorni">
        <div className="flex items-end justify-between gap-2">
          {week.map((d) => (
            <div key={d.k} className="flex flex-1 flex-col items-center gap-1">
              <div className="num text-[12px] font-semibold" style={{ color: d.n ? DEEP : 'var(--color-muted)' }}>{d.n || ''}</div>
              <div className="flex h-16 w-full items-end overflow-hidden rounded-[8px] bg-field">
                <div className="w-full rounded-[8px]" style={{ height: `${Math.min(100, (d.n / Math.max(1, d.target || 3)) * 100)}%`, background: d.target && d.n >= d.target ? C : '#f2b77a' }} />
              </div>
              <div className="text-[11.5px] text-muted">{d.label}</div>
            </div>
          ))}
        </div>
        {todays.length > 0 && (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {todays.slice().reverse().map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 py-2 text-[14px]">
                <span><span className="num font-semibold">{fmtHM(minOf(b.at))}</span> · {b.routineId ? routineName(b.routineId) : 'Pausa'}{!b.completed && <span className="text-muted"> (in parte)</span>}</span>
                <button onClick={() => deleteBreak(b.id)} className="px-1 text-muted" aria-label="Togli">✕</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  )
}

// ---------------------------------------------------------------- guided session

export function MobilitySession() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const routine = ROUTINE_BY_ID.get(id) ?? ROUTINES[0]
  const steps = useMemo(() => stepsOf(routine), [routine])
  const relax = useSetting('relax')
  const [i, setI] = useState(-1) // -1: get ready
  const [left, setLeft] = useState(3)
  const [paused, setPaused] = useState(false)
  const [done, setDone] = useState(false)
  const endAt = useRef(Date.now() + 3000)
  const spent = useRef(0)
  const lastTick = useRef(Date.now())
  const close = () => nav('/allenamento/mobilita', { replace: true })
  useBackClose(true, () => void finish(false))

  const cue = (strong: boolean) => {
    if (relax.haptics) buzz(strong ? [90, 70, 90] : 30)
    if (relax.sound) chime(strong ? 660 : 528, 0.1, strong ? 1.2 : 0.5)
  }
  const go = (n: number) => {
    if (n >= steps.length) { void finish(true); return }
    setI(n)
    const sec = steps[Math.max(0, n)].seconds
    endAt.current = Date.now() + sec * 1000
    setLeft(sec)
    cue(true)
  }
  async function finish(all: boolean) {
    if (done) return close()
    const secs = Math.round(spent.current / 1000)
    if (all || secs >= 60) { await addBreak(routine.id, secs, all); setDone(true) } else close()
  }

  useEffect(() => {
    if (paused || done) return
    lastTick.current = Date.now()
    const t = window.setInterval(() => {
      const now = Date.now()
      if (i >= 0) spent.current += now - lastTick.current
      lastTick.current = now
      const l = Math.max(0, Math.ceil((endAt.current - now) / 1000))
      setLeft((prev) => {
        if (l !== prev && l > 0 && l <= 3 && relax.haptics) buzz(12)
        return l
      })
      if (l <= 0) go(i + 1)
    }, 200)
    return () => clearInterval(t)
  }, [i, paused, done]) // eslint-disable-line react-hooks/exhaustive-deps

  const togglePause = () => {
    if (!paused) setPaused(true)
    else { endAt.current = Date.now() + left * 1000; setPaused(false) }
  }

  const step = steps[Math.max(0, i)]
  const nextStep = steps[i + 1]
  const total = i < 0 ? 3 : step.seconds
  const frac = total ? left / total : 0
  const R = 108
  const L = 2 * Math.PI * R

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: 'linear-gradient(180deg, #fff6ec, #fbe7d2)', color: 'var(--color-ink)' }} role="dialog" aria-label={routine.name}>
      <div className="flex items-center justify-between px-5 pb-2" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}>
        <div>
          <div className="text-xs font-semibold" style={{ color: DEEP }}>Pausa mobilità</div>
          <div className="display text-[20px] font-semibold">{routine.name}</div>
        </div>
        <button onClick={() => void finish(false)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-sm">{done ? 'Chiudi' : 'Fine'}</button>
      </div>
      {!done && (
        <div className="flex gap-1 px-5">
          {steps.map((_, k) => (
            <div key={k} className="h-1.5 flex-1 overflow-hidden rounded-full" style={{ background: 'rgb(224 122 18 / .18)' }}>
              <div className="h-full rounded-full" style={{ width: k < i ? '100%' : k === i ? `${(1 - frac) * 100}%` : '0%', background: C, transition: 'width .2s linear' }} />
            </div>
          ))}
        </div>
      )}
      {done ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full text-[44px] text-white" style={{ background: C }}>✓</div>
          <div className="display mt-5 text-[30px] font-bold">Pausa fatta</div>
          <p className="mt-2 text-muted">{Math.max(1, Math.round(spent.current / 60000))} minuti in movimento. Ora torna al lavoro più sciolto.</p>
          <button onClick={close} className="mt-8 rounded-full px-8 py-3 font-semibold text-white" style={{ background: C }}>Chiudi</button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="text-[13px] font-semibold" style={{ color: DEEP }}>
            {i < 0 ? 'Preparati' : `${step.ex.area}${step.side ? ` · lato ${step.side}` : ''} · ${i + 1} di ${steps.length}`}
          </div>
          <div className="display mt-1 text-[30px] font-bold leading-tight">{i < 0 ? steps[0].ex.name : step.ex.name}</div>
          <div className="relative mt-5 h-[240px] w-[240px]">
            <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90" aria-hidden>
              <circle cx="120" cy="120" r={R} fill="none" stroke="rgb(224 122 18 / .15)" strokeWidth="12" />
              <circle cx="120" cy="120" r={R} fill="none" stroke={C} strokeWidth="12" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - frac)} style={{ transition: 'stroke-dashoffset .2s linear' }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="num" style={{ font: '700 64px/1 var(--font-display, Outfit), sans-serif' }}>{left}</div>
              <div className="text-[13px] text-muted">{paused ? 'in pausa' : 'secondi'}</div>
            </div>
          </div>
          <p className="mt-5 max-w-sm text-[16px] leading-snug">{(i < 0 ? steps[0] : step).ex.how}</p>
          <p className="mt-3 h-5 text-[13px] text-muted">{nextStep ? `Poi: ${nextStep.ex.name}${nextStep.side ? ` (${nextStep.side})` : ''}` : i >= 0 ? 'Ultimo esercizio' : ''}</p>
        </div>
      )}
      {!done && (
        <div className="flex items-center justify-center gap-6 px-6 pt-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
          <button onClick={() => go(Math.max(0, i - 1))} disabled={i <= 0} className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm disabled:opacity-40" aria-label="Indietro">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M11 2 5 8l6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button onClick={togglePause} className="flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md" style={{ background: C }} aria-label={paused ? 'Riprendi' : 'Pausa'}>
            {paused ? <svg width="18" height="20" viewBox="0 0 14 16" aria-hidden><path d="M1 1.5v13l12-6.5z" fill="currentColor" /></svg>
              : <svg width="18" height="20" viewBox="0 0 18 20" aria-hidden><rect x="2" y="1" width="5" height="18" rx="1.5" fill="currentColor" /><rect x="11" y="1" width="5" height="18" rx="1.5" fill="currentColor" /></svg>}
          </button>
          <button onClick={() => go(i + 1)} className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm" aria-label="Avanti">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="m5 2 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      )}
    </div>
  )
}
