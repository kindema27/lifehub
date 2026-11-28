import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addSet, cancelRest, finishSession, patchSession, removeSet, scheduleRest, setSessionTimes, updateSet, useExercises, useSession, useSessions, useTemplates } from '../../gym/data'
import { exerciseTimes, fmtClock, isTimed, lastSetsFor, sportOf, suggestLoad, volume } from '../../gym/logic'
import type { WorkoutSession } from '../../gym/types'
import { newId } from '../../db'
import { useSetting } from '../../settings'
import { Button, Card, Empty, HeaderButton, Page, fmtDate } from '../../ui'
import { GC, GHEX } from './Allenamento'

/** Re-render every `ms` while `on`. */
export function useNow(on: boolean, ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [on, ms])
  return now
}

function useRestTimer() {
  const [end, setEnd] = useState<number | null>(null)
  const now = useNow(!!end, 250)
  const left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 0
  useEffect(() => {
    if (end && left === 0) {
      if ('vibrate' in navigator) navigator.vibrate?.([200, 100, 200])
      setEnd(null)
    }
  }, [left, end])
  return {
    left,
    running: !!end,
    start: (sec: number) => { setEnd(Date.now() + sec * 1000); void scheduleRest(sec) },
    add: (sec: number) => setEnd((e) => (e ? e + sec * 1000 : e)),
    stop: () => { setEnd(null); void cancelRest() },
  }
}

const hhmm = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '')

export function elapsedMs(s: WorkoutSession, now: number) {
  const end = s.endAt ? Date.parse(s.endAt) : now
  return end - Date.parse(s.startAt)
}

/** Big chronometer + editable start / end + per-exercise timeline. */
function TempiCard({ s, name }: { s: WorkoutSession; name: (id: string) => string }) {
  const live = !s.endAt
  const now = useNow(live)
  const times = exerciseTimes(s)
  const current = live ? times.find((t) => t.done < t.total) : undefined
  return (
    <Card title="Tempi" right={live ? <span className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: GHEX }}><span className="h-2 w-2 animate-pulse rounded-full" style={{ background: GHEX }} />In corso</span> : <span className="text-sm text-muted">Concluso</span>}>
      <div className="display num text-center text-[52px] font-bold leading-none tracking-tight" aria-label="Durata">{fmtClock(elapsedMs(s, now))}</div>
      {current && <p className="mt-2 text-center text-sm text-muted">Ora: <b className="text-ink">{name(current.exerciseId)}</b> · serie {current.done + 1} di {current.total}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="rounded-[14px] bg-field px-3 py-2">
          <span className="block text-xs font-semibold text-muted">Inizio</span>
          <input type="time" value={hhmm(s.startAt)} onChange={(e) => e.target.value && setSessionTimes(s.id, { start: e.target.value })} className="num w-full bg-transparent text-[20px] font-semibold outline-none" aria-label="Ora di inizio" />
        </label>
        <label className="rounded-[14px] bg-field px-3 py-2">
          <span className="block text-xs font-semibold text-muted">Fine</span>
          {live ? (
            <span className="block py-[3px] text-[20px] font-semibold text-faint">—</span>
          ) : (
            <input type="time" value={hhmm(s.endAt)} onChange={(e) => e.target.value && setSessionTimes(s.id, { end: e.target.value })} className="num w-full bg-transparent text-[20px] font-semibold outline-none" aria-label="Ora di fine" />
          )}
        </label>
      </div>
      {times.some((t) => t.from) && (
        <ul className="mt-4 space-y-2">
          {times.map((t) => (
            <li key={t.exerciseId} className="flex items-center gap-3 text-[14px]">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.done === t.total && t.total > 0 ? GHEX : t.done ? '#f4b26b' : 'var(--color-line)' }} />
              <span className="min-w-0 flex-1 truncate">{name(t.exerciseId)}</span>
              <span className="num text-muted">{t.from ? `${hhmm(t.from)}–${hhmm(t.to)}` : '—'}</span>
              <span className="num w-14 text-right font-semibold">{t.minutes ? `${t.minutes} min` : ''}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/** Stopwatch for a timed set (cardio, plank). Saves the duration and marks the set done. */
function TimedSet({ s, setId, sec, done, live, onDone }: { s: WorkoutSession; setId: string; sec: number | null | undefined; done: boolean; live: boolean; onDone: () => void }) {
  const [start, setStart] = useState<number | null>(null)
  const now = useNow(start != null, 250)
  const shown = start != null ? (sec ?? 0) * 1000 + now - start : (sec ?? 0) * 1000
  const toggle = async () => {
    if (start == null) { setStart(Date.now()); return }
    const total = Math.round(((sec ?? 0) * 1000 + Date.now() - start) / 1000)
    setStart(null)
    await updateSet(s.id, setId, { sec: total, done: true, at: new Date().toISOString() })
    onDone()
  }
  return (
    <div className="flex flex-[2] items-center gap-2">
      <button disabled={!live} onClick={toggle} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-[12px] text-lg font-semibold num transition"
        style={start != null ? { background: GHEX, color: '#fff' } : { background: 'var(--color-field)', color: done ? GHEX : 'var(--color-ink)' }} aria-label={start != null ? 'Ferma il cronometro' : 'Avvia il cronometro'}>
        <span className="text-sm">{start != null ? '■' : '▶'}</span>{fmtClock(shown)}
      </button>
      <label className="flex w-20 items-center gap-1 rounded-[12px] bg-field px-2">
        <input className="w-full bg-transparent py-2 text-right text-lg font-semibold num outline-none" inputMode="numeric" value={sec ? Math.round(sec / 60) : ''} disabled={!live}
          onChange={(e) => updateSet(s.id, setId, { sec: e.target.value === '' ? null : Number(e.target.value) * 60 })} aria-label="Minuti" />
        <span className="text-xs text-muted">min</span>
      </label>
    </div>
  )
}

/** The current workout: times, sets with weights, rest timer. Used in the Sessione tab and in the history page. */
export function SessionView({ id, onFinished }: { id: string; onFinished?: () => void }) {
  const s = useSession(id)
  const sessions = useSessions()
  const exercises = useExercises()
  const templates = useTemplates()
  const gym = useSetting('gym')
  const timer = useRestTimer()
  const [pick, setPick] = useState('')

  const tpl = templates.find((t) => t.id === s?.templateId)
  const order = useMemo(() => {
    if (!s) return []
    const ids: string[] = []
    s.sets.forEach((x) => !ids.includes(x.exerciseId) && ids.push(x.exerciseId))
    return ids
  }, [s])

  if (s === undefined) return null
  if (!s) return <Empty>Sessione non trovata.</Empty>
  const live = !s.endAt
  const gymSport = sportOf(s) === 'Palestra'
  const name = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? 'Esercizio'
  const matches = pick.trim() ? exercises.filter((e) => e.name.toLowerCase().includes(pick.toLowerCase())).slice(0, 6) : []
  const doneSets = s.sets.filter((x) => x.done).length

  return (
    <>
      {s.source === 'watch' && <Card><p className="text-sm text-muted">Attività importata dal Google Watch tramite Health Connect.</p></Card>}
      <TempiCard s={s} name={name} />

      {gymSport && s.sets.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="surface px-4 py-3"><div className="display num text-[26px] font-bold leading-none">{doneSets}<span className="text-base text-muted">/{s.sets.length}</span></div><div className="text-sm text-muted">serie fatte</div></div>
          <div className="surface px-4 py-3"><div className="display num text-[26px] font-bold leading-none">{Math.round(volume(s.sets)).toLocaleString('it-IT')}</div><div className="text-sm text-muted">kg sollevati</div></div>
        </div>
      )}

      {order.map((eid) => {
        const te = tpl?.exercises.find((x) => x.exerciseId === eid)
        const ex = exercises.find((e) => e.id === eid)
        const timed = isTimed(ex?.kind, te?.reps)
        const sug = te && !timed ? suggestLoad(te, lastSetsFor(eid, sessions, s.id), gym.incrementKg) : null
        const last = lastSetsFor(eid, sessions, s.id)
        return (
          <Card key={eid} title={name(eid)} right={te ? <span className="num text-sm text-muted">{te.sets}×{te.reps}</span> : undefined}>
            {live && sug?.reason && <p className="mb-2 rounded-[10px] px-3 py-2 text-sm" style={{ background: '#e07a1214', color: '#9a5408' }}>{sug.reason}</p>}
            {last.length > 0 && (
              <p className="mb-2 text-xs text-muted">Ultima volta: {timed ? last.map((x) => fmtClock((x.sec ?? 0) * 1000)).join(', ') : `${last.map((x) => `${x.reps ?? '–'}×${x.kg ?? 0}`).join(', ')} kg`}</p>
            )}
            <div className="space-y-1.5">
              {s.sets.filter((x) => x.exerciseId === eid).map((set, i) => (
                <div key={set.id} className="flex items-center gap-2">
                  <span className="w-6 text-center text-sm text-muted num">{i + 1}</span>
                  {timed ? (
                    <TimedSet s={s} setId={set.id} sec={set.sec} done={set.done} live={live} onDone={() => timer.start(te?.restSec ?? gym.defaultRestSec)} />
                  ) : (
                    <>
                      <label className="flex flex-1 items-center gap-1 rounded-[12px] bg-field px-2">
                        <input className="w-full bg-transparent py-2 text-right text-lg font-semibold num outline-none" inputMode="numeric" value={set.reps ?? ''} disabled={!live}
                          onChange={(e) => updateSet(s.id, set.id, { reps: e.target.value === '' ? null : Number(e.target.value) })} aria-label="Ripetizioni" />
                        <span className="text-xs text-muted">rip</span>
                      </label>
                      <label className="flex flex-1 items-center gap-1 rounded-[12px] bg-field px-2">
                        <input className="w-full bg-transparent py-2 text-right text-lg font-semibold num outline-none" inputMode="decimal" value={set.kg ?? ''} disabled={!live}
                          onChange={(e) => updateSet(s.id, set.id, { kg: e.target.value === '' ? null : Number(e.target.value.replace(',', '.')) })} aria-label="Chili" />
                        <span className="text-xs text-muted">kg</span>
                      </label>
                    </>
                  )}
                  <button
                    disabled={!live}
                    onClick={() => {
                      const done = !set.done
                      void updateSet(s.id, set.id, { done, at: done ? new Date().toISOString() : null })
                      if (done) timer.start(te?.restSec ?? gym.defaultRestSec)
                    }}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border-2 transition"
                    style={set.done ? { background: GHEX, borderColor: GHEX, color: '#fff' } : { borderColor: '#c5cdd8', color: '#c5cdd8' }}
                    aria-label={set.done ? 'Serie fatta' : 'Segna serie fatta'}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24"><path d="M5 12l5 5L19 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                  </button>
                  {live && <button className="px-1 text-muted" onClick={() => removeSet(s.id, set.id)} aria-label="Elimina serie">✕</button>}
                </div>
              ))}
            </div>
            {set0Time(s, eid) && <p className="mt-2 text-xs text-muted">{set0Time(s, eid)}</p>}
            {live && <button className="mt-2 text-sm font-semibold" style={{ color: GHEX }} onClick={() => addSet(s.id, eid)}>+ serie</button>}
          </Card>
        )
      })}

      {live && gymSport && (
        <Card title={order.length ? 'Aggiungi esercizio' : 'Primo esercizio'}>
          <div className="relative">
            <input className="w-full rounded-[12px] bg-field px-3 py-2.5 outline-none" placeholder="Cerca: panca, squat, tapis roulant…" value={pick} onChange={(e) => setPick(e.target.value)} />
            {matches.length > 0 && (
              <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-[12px] bg-white shadow-lg ring-1 ring-line">
                {matches.map((e) => (
                  <button key={e.id} className="block w-full px-3 py-2 text-left text-sm hover:bg-paper" onClick={async () => {
                    await patchSession(s.id, (cur) => ({ ...cur, sets: [...cur.sets, { id: newId(), exerciseId: e.id, reps: null, kg: null, done: false }] }))
                    setPick('')
                  }}>{e.name}</button>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}

      {live && !gymSport && (
        <Card title="Note">
          <textarea className="w-full rounded-[12px] bg-field px-3 py-2.5 outline-none" rows={2} placeholder="Percorso, km, sensazioni…" defaultValue={s.notes ?? ''} onBlur={(e) => patchSession(s.id, (cur) => ({ ...cur, notes: e.target.value }))} />
        </Card>
      )}

      {live && (
        <Button color={GC} className="w-full py-3.5" onClick={async () => { timer.stop(); await finishSession(s.id); onFinished?.() }}>
          Termina allenamento
        </Button>
      )}

      {timer.running && (
        <div className="fixed inset-x-3 z-30 mx-auto flex max-w-xl items-center justify-between rounded-[18px] px-4 py-3 shadow-xl" style={{ background: GHEX, color: '#fff', bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
          <div>
            <div className="text-sm opacity-80">Recupero</div>
            <div className="display num text-3xl font-bold leading-none">{Math.floor(timer.left / 60)}:{String(timer.left % 60).padStart(2, '0')}</div>
          </div>
          <div className="flex gap-2">
            <button className="rounded-[12px] bg-white/20 px-3 py-2 text-sm font-semibold" onClick={() => timer.add(15)}>+15 s</button>
            <button className="rounded-[12px] bg-white px-3 py-2 text-sm font-semibold" style={{ color: GHEX }} onClick={timer.stop}>Salta</button>
          </div>
        </div>
      )}
    </>
  )
}

function set0Time(s: WorkoutSession, eid: string) {
  const ats = s.sets.filter((x) => x.exerciseId === eid && x.done && x.at).map((x) => x.at!).sort()
  if (ats.length < 2) return ''
  const gaps = ats.slice(1).map((a, i) => (Date.parse(a) - Date.parse(ats[i])) / 1000)
  const avg = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length)
  return `Una serie ogni ${fmtClock(avg * 1000)} circa`
}

/** History page for one session (opened from "Ultimi allenamenti"). */
export default function Sessione() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const s = useSession(id)
  const now = useNow(!!s && !s.endAt)
  if (s === undefined) return null
  if (!s) return <Page title="Sport" accent={GC}><Empty>Sessione non trovata.</Empty></Page>
  return (
    <Page
      title={s.kind}
      subtitle={fmtDate(s.date + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })}
      accent={GC}
      action={<HeaderButton onClick={() => nav(s.endAt ? '/allenamento/oggi' : '/allenamento/sessione')}>Chiudi</HeaderButton>}
      band={
        <div className="flex gap-8">
          <div><div className="display num text-[32px] font-bold leading-none">{fmtClock(elapsedMs(s, now))}</div><div className="text-sm text-white/80">{s.endAt ? 'durata' : 'in corso'}</div></div>
          <div><div className="display num text-[32px] font-bold leading-none">{hhmm(s.startAt)}{s.endAt ? `–${hhmm(s.endAt)}` : ''}</div><div className="text-sm text-white/80">{sportOf(s)}</div></div>
        </div>
      }
    >
      <SessionView id={id} onFinished={() => nav('/allenamento/oggi')} />
    </Page>
  )
}
