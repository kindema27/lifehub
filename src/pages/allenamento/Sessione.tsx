import { useBackClose } from '../../lib/back'
import { GuideLink, GuideThumb, showGuide } from './Guide'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams } from 'react-router-dom'
import {
  addExercise, addRest, addSet, endSet, finishSession, patchSession, removeExercise, removeSet, resetSet, saveCardFromSession, saveExercise,
  setExerciseMeta, setKg, setSessionTimes, startSet, stopRest, updateSet, useExercises, useSession, useSessions, useTemplates,
} from '../../gym/data'
import {
  differsFromTemplate, exerciseOrder, exerciseTimes, fmtClock, isTimed, lastSetsFor, nextSet, nextTemplateName, restFor, runningSet, setPosition, sportOf, suggestLoad, volume,
} from '../../gym/logic'
import type { Exercise, WorkoutSession, WorkoutTemplate } from '../../gym/types'
import { buzz, chime } from '../../lib/sound'
import { dateKey } from '../../lib/calc'
import { setSetting, useSetting } from '../../settings'
import { Button, Card, Empty, HeaderButton, Page, fmtDate } from '../../ui'
import { GC, GHEX } from './Allenamento'

/** Re-render every `ms` while `on`. */
export function useNow(on: boolean, ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!on) return
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [on, ms])
  return now
}

const hhmm = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) : '')

export function elapsedMs(s: WorkoutSession, now: number) {
  const end = s.endAt ? Date.parse(s.endAt) : now
  return end - Date.parse(s.startAt)
}

function Stepper({ value, onChange, min = 15, max = 600, step = 15, label }: { value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; label: string }) {
  const btn = 'flex h-8 w-8 items-center justify-center rounded-full bg-field text-lg font-semibold active:scale-90 disabled:opacity-30'
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button className={btn} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label={`${label}: meno ${step} secondi`}>−</button>
      <span className="num w-12 text-center text-[16px] font-semibold">{fmtClock(value * 1000)}</span>
      <button className={btn} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} aria-label={`${label}: più ${step} secondi`}>+</button>
    </div>
  )
}

/** Session chronometer, editable start / end, standard rest. */
function TempiCard({ s }: { s: WorkoutSession }) {
  const live = !s.endAt
  const now = useNow(live)
  const gym = useSetting('gym')
  const gymSport = sportOf(s) === 'Palestra'
  return (
    <Card title="Tempi" right={live ? <span className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: GHEX }}><span className="h-2 w-2 animate-pulse rounded-full" style={{ background: GHEX }} />In corso</span> : <span className="text-sm text-muted">Concluso</span>}>
      <div className="display num text-center text-[52px] font-bold leading-none tracking-tight" aria-label="Durata">{fmtClock(elapsedMs(s, now))}</div>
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
      {live && gymSport && (
        <div className="mt-3 flex items-center justify-between">
          <div>
            <div className="text-[15px] font-semibold">Recupero standard</div>
            <div className="text-xs text-muted">Parte da solo a fine serie</div>
          </div>
          <Stepper label="Recupero standard" value={gym.defaultRestSec} onChange={(v) => setSetting('gym', { defaultRestSec: v })} />
        </div>
      )}
    </Card>
  )
}

/** One exercise: weight, reps, notes, start / end of every set, rest. */
function ExerciseCard({ s, exerciseId, ex, tpl, standard, increment, history }: { s: WorkoutSession; exerciseId: string; ex?: Exercise; tpl?: WorkoutTemplate; standard: number; increment: number; history: WorkoutSession[] }) {
  const live = !s.endAt
  const sets = s.sets.filter((x) => x.exerciseId === exerciseId)
  const running = runningSet(s)
  const busy = !!running
  const now = useNow(!!running && running.exerciseId === exerciseId, 500)
  const te = tpl?.exercises.find((x) => x.exerciseId === exerciseId)
  const timed = isTimed(ex?.kind, te?.reps)
  const last = lastSetsFor(exerciseId, history, s.id)
  const sug = te && !timed && live ? suggestLoad(te, last, increment) : null
  const meta = s.ex?.find((e) => e.exerciseId === exerciseId)
  const rest = restFor(s, exerciseId, tpl, standard)
  const time = exerciseTimes({ ...s, sets }).find((t) => t.exerciseId === exerciseId)
  const allDone = sets.length > 0 && sets.every((x) => x.done)
  const active = running?.exerciseId === exerciseId
  const field = 'flex min-w-0 flex-1 items-center gap-1 rounded-[12px] bg-field px-2'
  const input = 'w-full min-w-0 bg-transparent py-2 text-right text-lg font-semibold num outline-none'

  return (
    <section className="surface p-4 transition" style={active ? { boxShadow: `0 0 0 2px ${GHEX}, 0 8px 24px -10px rgba(224,122,18,.5)` } : undefined}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="display text-[18px] font-semibold leading-tight">{ex ? <GuideLink name={ex.name} /> : 'Esercizio'}</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            {time?.from ? <>Inizio <b className="num text-ink">{hhmm(time.from)}</b>{allDone && time.to ? <> · fine <b className="num text-ink">{hhmm(time.to)}</b> · {time.minutes} min</> : active ? ' · in corso' : ''}</> : 'Non ancora iniziato'}
            {te && <> · scheda {te.sets}×{te.reps}</>}
          </p>
        </div>
        {live && !sets.some((x) => x.done) && <button className="text-sm text-muted" onClick={() => removeExercise(s.id, exerciseId)} aria-label="Togli esercizio">Togli</button>}
      </div>

      {sug?.reason && <p className="mt-2 rounded-[10px] px-3 py-2 text-sm" style={{ background: '#e07a1214', color: '#9a5408' }}>{sug.reason}</p>}
      {last.length > 0 && <p className="mt-2 text-xs text-muted">Ultima volta: {timed ? last.map((x) => fmtClock((x.sec ?? 0) * 1000)).join(', ') : `${last.map((x) => `${x.reps ?? '–'}×${x.kg ?? 0}`).join(', ')} kg`}</p>}

      <div className="mt-3 space-y-1.5">
        {sets.map((set, i) => {
          const isRunning = running?.id === set.id
          const dur = isRunning ? now - Date.parse(set.startAt!) : (set.sec ?? 0) * 1000
          return (
            <div key={set.id} className="flex items-center gap-2">
              <span className="w-5 shrink-0 text-center text-sm text-muted num">{i + 1}</span>
              {timed ? (
                <div className={field + ' justify-end py-2'}><span className="num text-lg font-semibold">{set.done || isRunning ? fmtClock(dur) : '—'}</span></div>
              ) : (
                <>
                  <label className={field}>
                    <input className={input} inputMode="numeric" value={set.reps ?? ''} disabled={!live} onChange={(e) => updateSet(s.id, set.id, { reps: e.target.value === '' ? null : Number(e.target.value) })} aria-label={`Ripetizioni serie ${i + 1}`} />
                    <span className="text-xs text-muted">rip</span>
                  </label>
                  <label className={field}>
                    <input className={input} inputMode="decimal" value={set.kg ?? ''} disabled={!live} onChange={(e) => setKg(s.id, set.id, e.target.value === '' ? null : Number(e.target.value.replace(',', '.')))} aria-label={`Peso serie ${i + 1}`} />
                    <span className="text-xs text-muted">kg</span>
                  </label>
                </>
              )}
              <span className="num w-12 shrink-0 text-right text-[13px]" style={{ color: isRunning ? GHEX : 'var(--color-muted)', fontWeight: isRunning ? 700 : 400 }}>
                {timed ? (set.at ? hhmm(set.at) : '') : isRunning || set.done ? fmtClock(dur) : ''}
              </span>
              {!live ? (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]" style={{ background: set.done ? GHEX : 'var(--color-field)', color: '#fff' }}>{set.done ? '✓' : ''}</span>
              ) : isRunning ? (
                <button onClick={() => endSet(s.id, set.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px]" style={{ background: GHEX, color: '#fff' }} aria-label={`Fine serie ${i + 1}`}>■</button>
              ) : set.done ? (
                <button onClick={() => resetSet(s.id, set.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-lg font-bold" style={{ background: GHEX, color: '#fff' }} aria-label={`Serie ${i + 1} fatta, tocca per annullare`}>✓</button>
              ) : (
                <button disabled={busy} onClick={() => startSet(s.id, set.id)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border-2 text-sm transition disabled:opacity-30" style={{ borderColor: GHEX, color: GHEX }} aria-label={`Inizia serie ${i + 1}`}>▶</button>
              )}
              {live && (!set.done && !isRunning && sets.length > 1 ? <button className="w-4 shrink-0 text-muted" onClick={() => removeSet(s.id, set.id)} aria-label={`Elimina serie ${i + 1}`}>✕</button> : <span className="w-4 shrink-0" aria-hidden />)}
            </div>
          )
        })}
      </div>

      {live && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <button className="text-sm font-semibold" style={{ color: GHEX }} onClick={() => addSet(s.id, exerciseId)}>+ serie</button>
          <div className="flex items-center gap-2 text-sm text-muted">Recupero <Stepper label={`Recupero ${ex?.name ?? ''}`} value={rest} onChange={(v) => setExerciseMeta(s.id, exerciseId, { restSec: v })} /></div>
        </div>
      )}
      <textarea
        key={meta?.notes ?? ''}
        rows={1}
        disabled={!live && !meta?.notes}
        placeholder="Note: sedile, presa, sensazioni…"
        defaultValue={meta?.notes ?? ''}
        onBlur={(e) => e.target.value !== (meta?.notes ?? '') && setExerciseMeta(s.id, exerciseId, { notes: e.target.value })}
        className="mt-3 w-full resize-none rounded-[12px] bg-field px-3 py-2 text-[14px] outline-none"
        aria-label={`Note ${ex?.name ?? ''}`}
      />
    </section>
  )
}

/** Full-screen exercise picker: search, by muscle group, or create a new one. */
function ExercisePicker({ s, onClose }: { s: WorkoutSession; onClose: () => void }) {
  const exercises = useExercises()
  const [q, setQ] = useState('')
  useBackClose(true, onClose)
  const inSession = new Set(exerciseOrder(s))
  const list = exercises.filter((e) => !q.trim() || `${e.name} ${e.muscle}`.toLowerCase().includes(q.trim().toLowerCase()))
  const groups = [...new Set(list.map((e) => e.muscle))]
  const exact = exercises.some((e) => e.name.toLowerCase() === q.trim().toLowerCase())
  const add = async (id: string) => { await addExercise(s.id, id); onClose() }
  const CREATE = (
          <button className="surface mb-3 flex w-full items-center justify-between p-4 text-left" onClick={async () => {
            const id = await saveExercise({ name: q.trim().charAt(0).toUpperCase() + q.trim().slice(1), muscle: 'Altro', kind: 'pesi' })
            await add(id)
          }}>
            <span><span className="block font-semibold">Crea “{q.trim()}”</span><span className="text-sm text-muted">Nuovo esercizio, lo trovi anche nelle prossime schede</span></span>
            <span className="text-2xl" style={{ color: GHEX }}>+</span>
          </button>
  )
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f6eee9] sheet-bg" role="dialog" aria-label="Aggiungi esercizio">
      <div className="flex items-center gap-2 px-4 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca un esercizio" className="h-11 min-w-0 flex-1 rounded-full bg-card px-4 text-[16px] shadow-sm outline-none ring-1 ring-line" />
        <button onClick={onClose} className="px-2 text-[15px] font-semibold text-muted">Chiudi</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-10">
        {q.trim() && !exact && !list.length && CREATE}
        {groups.map((g) => (
          <div key={g} className="mb-3">
            <div className="mb-1 px-1 text-xs font-semibold text-muted">{g}</div>
            <div className="surface divide-y divide-line overflow-hidden">
              {list.filter((e) => e.muscle === g).map((e) => (
                <div key={e.id} className="flex w-full items-center gap-2 px-2 py-1.5">
                  <button onClick={() => showGuide(e.name, e.notes)} aria-label={`Come si fa: ${e.name}`} className="rounded-[12px]"><GuideThumb name={e.name} size={44} /></button>
                  <button onClick={() => add(e.id)} className="flex min-w-0 flex-1 items-center justify-between gap-2 py-1.5 pr-2 text-left active:opacity-70">
                    <span className="truncate text-[15px]">{e.name}</span>
                    <span className="shrink-0 text-sm" style={{ color: inSession.has(e.id) ? 'var(--color-muted)' : GHEX }}>{inSession.has(e.id) ? 'già presente' : 'Aggiungi'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
        {q.trim() && !exact && list.length > 0 && CREATE}
        {!list.length && !q.trim() && <Empty>Nessun esercizio. Scrivi il nome per crearne uno.</Empty>}
      </div>
    </div>
  )
}

/** Bottom bar always within reach: start / end the set, rest countdown, what comes next. */
function NowBar({ s, name, onAdd, onFinish }: { s: WorkoutSession; name: (id: string) => string; onAdd: () => void; onFinish: () => void }) {
  const running = runningSet(s)
  const next = nextSet(s)
  const resting = !!s.restUntil && s.restUntil > Date.now()
  const now = useNow(true, 250)
  const pos = (id: string) => setPosition(s, id)
  let body: ReactNode
  if (running) {
    const p = pos(running.id)
    body = (
      <>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] opacity-85">{name(running.exerciseId)} · serie {p.n} di {p.of}{running.kg ? ` · ${String(running.kg).replace('.', ',')} kg` : ''}</div>
          <div className="display num text-[30px] font-bold leading-none">{fmtClock(now - Date.parse(running.startAt!))}</div>
        </div>
        <button onClick={() => endSet(s.id, running.id)} className="h-12 shrink-0 rounded-full bg-card px-5 text-[16px] font-bold" style={{ color: GHEX }}>Fine serie</button>
      </>
    )
  } else if (resting) {
    const left = Math.max(0, s.restUntil! - now)
    const len = (s.restLen ?? 90) * 1000
    body = (
      <>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] opacity-85">Recupero{next ? ` · poi ${name(next.exerciseId)} ${pos(next.id).n}/${pos(next.id).of}` : ''}</div>
          <div className="display num text-[30px] font-bold leading-none">{fmtClock(left + 999)}</div>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-card" style={{ width: `${Math.max(0, Math.min(100, (left / len) * 100))}%` }} /></div>
        </div>
        <button onClick={() => addRest(s.id, 15)} className="h-11 shrink-0 rounded-full bg-white/20 px-3 text-[14px] font-semibold">+15 s</button>
        <button onClick={() => (next ? startSet(s.id, next.id) : stopRest(s.id))} className="h-11 shrink-0 rounded-full bg-card px-4 text-[14px] font-bold" style={{ color: GHEX }}>{next ? 'Inizia ora' : 'Salta'}</button>
      </>
    )
  } else if (next) {
    const p = pos(next.id)
    body = (
      <>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] opacity-85">Prossimo</div>
          <div className="truncate text-[18px] font-bold leading-tight">{name(next.exerciseId)} · {p.n} di {p.of}</div>
        </div>
        <button onClick={() => startSet(s.id, next.id)} className="h-12 shrink-0 rounded-full bg-card px-5 text-[16px] font-bold" style={{ color: GHEX }}>▶ Inizia</button>
      </>
    )
  } else {
    const any = s.sets.length > 0
    body = (
      <>
        <div className="min-w-0 flex-1 text-[15px] font-semibold">{any ? 'Tutte le serie fatte' : 'Scegli il primo esercizio'}</div>
        {any && <button onClick={onAdd} className="h-11 shrink-0 rounded-full bg-white/20 px-3 text-[14px] font-semibold">+ Esercizio</button>}
        <button onClick={any ? onFinish : onAdd} className="h-12 shrink-0 rounded-full bg-card px-5 text-[15px] font-bold" style={{ color: GHEX }}>{any ? 'Termina' : '+ Esercizio'}</button>
      </>
    )
  }
  return (
    <div className="fixed inset-x-3 z-30 mx-auto flex max-w-xl items-center gap-2 rounded-[22px] px-4 py-3 shadow-[0_14px_30px_-12px_rgba(160,80,0,.6)]" style={{ background: GHEX, color: '#fff', bottom: 'calc(env(safe-area-inset-bottom) + 90px)' }}>
      {body}
    </div>
  )
}

/** End of the workout: save the card you built, update the one you used, or leave it. */
function FinishSheet({ s, tpl, onCancel, onDone }: { s: WorkoutSession; tpl?: WorkoutTemplate; onCancel: () => void; onDone: () => void }) {
  const templates = useTemplates()
  const gym = useSetting('gym')
  useBackClose(true, onCancel)
  const [name, setName] = useState(() => nextTemplateName(templates.map((t) => t.name)))
  const [busy, setBusy] = useState(false)
  const now = useNow(true)
  const done = s.sets.filter((x) => x.done).length
  const left = s.sets.length - done
  const changed = tpl ? differsFromTemplate(s, tpl, gym.defaultRestSec) : false
  const hasEx = s.sets.length > 0
  const finish = async (card?: { newName: string } | 'update') => {
    setBusy(true)
    if (card) await saveCardFromSession(s.id, card)
    await finishSession(s.id)
    onDone()
  }
  const big = 'w-full rounded-full py-3.5 text-[16px] font-semibold disabled:opacity-40'
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-[#0b0c18]/45" onClick={onCancel}>
      <div className="mx-auto w-full max-w-xl rounded-t-[28px] bg-card p-5" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
        <div className="display text-[22px] font-bold">Fine allenamento</div>
        <p className="mt-1 text-sm text-muted">
          {fmtClock(elapsedMs(s, now))} · {done} serie · {Math.round(volume(s.sets)).toLocaleString('it-IT')} kg sollevati
          {left > 0 && ` · ${left} ${left === 1 ? 'serie non fatta verrà tolta' : 'serie non fatte verranno tolte'}`}
        </p>

        {hasEx && !tpl && (
          <div className="mt-4 rounded-[18px] bg-field p-4">
            <div className="font-semibold">Vuoi salvare questa scheda?</div>
            <p className="mb-3 text-sm text-muted">Esercizi, serie, pesi e recuperi di oggi diventano una scheda da riusare.</p>
            <input value={name} onChange={(e) => setName(e.target.value)} className="h-11 w-full rounded-[12px] bg-card px-3 text-[16px] font-semibold outline-none" aria-label="Nome della scheda" />
            <div className="mt-3 space-y-2">
              <button disabled={busy || !name.trim()} onClick={() => finish({ newName: name })} className={big} style={{ background: GHEX, color: '#fff' }}>Salva la scheda e termina</button>
              <button disabled={busy} onClick={() => finish()} className={big + ' bg-card'}>Termina senza salvarla</button>
            </div>
          </div>
        )}

        {hasEx && tpl && changed && (
          <div className="mt-4 rounded-[18px] bg-field p-4">
            <div className="font-semibold">Hai cambiato “{tpl.name}”</div>
            <p className="mb-3 text-sm text-muted">Esercizi, numero di serie o recuperi sono diversi dalla scheda.</p>
            <div className="space-y-2">
              <button disabled={busy} onClick={() => finish('update')} className={big} style={{ background: GHEX, color: '#fff' }}>Aggiorna “{tpl.name}”</button>
              <div className="flex gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} className="h-12 min-w-0 flex-1 rounded-full bg-card px-4 text-[15px] outline-none" aria-label="Nome della nuova scheda" />
                <button disabled={busy || !name.trim()} onClick={() => finish({ newName: name })} className="shrink-0 rounded-full bg-card px-4 text-[15px] font-semibold disabled:opacity-40">Salva come nuova</button>
              </div>
              <button disabled={busy} onClick={() => finish()} className={big + ' bg-card'}>Lascia la scheda com'è</button>
            </div>
          </div>
        )}

        {(!hasEx || (tpl && !changed)) && (
          <button disabled={busy} onClick={() => finish()} className={big + ' mt-4'} style={{ background: GHEX, color: '#fff' }}>Termina</button>
        )}
        <button onClick={onCancel} className="mt-2 w-full py-3 text-[15px] font-semibold text-muted">Continua l'allenamento</button>
      </div>
    </div>
  )
}

/** When the rest is over: vibrate, a soft chime, and the bar shows the next set. */
function useRestAlarm(s: WorkoutSession | null | undefined) {
  const until = s?.restUntil ?? null
  const id = s?.id
  useEffect(() => {
    if (!until || !id) return
    const ms = until - Date.now()
    const t = setTimeout(() => {
      if (ms > -5000) {
        buzz([500, 200, 500, 200, 800])
        chime(660, 0.07, 1.6)
      }
      void stopRest(id)
    }, Math.max(0, ms))
    return () => clearTimeout(t)
  }, [until, id])
}

/** The current workout. Used in the Sessione tab and in the history page. */
export function SessionView({ id, onFinished, onResume }: { id: string; onFinished?: () => void; onResume?: () => void }) {
  const s = useSession(id)
  const sessions = useSessions()
  const exercises = useExercises()
  const templates = useTemplates()
  const gym = useSetting('gym')
  const [picker, setPicker] = useState(false)
  const [finishing, setFinishing] = useState(false)
  useRestAlarm(s)
  const order = useMemo(() => (s ? exerciseOrder(s) : []), [s])

  if (s === undefined) return null
  if (!s) return <Empty>Sessione non trovata.</Empty>
  const live = !s.endAt
  const gymSport = sportOf(s) === 'Palestra'
  const tpl = templates.find((t) => t.id === s.templateId)
  const name = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? 'Esercizio'

  return (
    <>
      {s.source === 'watch' && <Card><p className="text-sm text-muted">Attività importata dal Google Watch tramite Health Connect.</p></Card>}
      {!live && onResume && s.source === 'app' && s.date === dateKey() && (
        <button onClick={onResume} className="flex w-full items-center justify-center gap-2 rounded-[20px] py-3.5 text-[16px] font-semibold" style={{ background: GHEX, color: '#fff' }}>
          ▶ Riprendi l'allenamento
        </button>
      )}
      <TempiCard s={s} />

      {order.map((eid) => (
        <ExerciseCard key={eid} s={s} exerciseId={eid} ex={exercises.find((e) => e.id === eid)} tpl={tpl} standard={gym.defaultRestSec} increment={gym.incrementKg} history={sessions} />
      ))}

      {live && gymSport && (
        <button onClick={() => setPicker(true)} className="surface flex w-full items-center justify-center gap-2 py-4 text-[16px] font-semibold" style={{ color: GHEX }}>
          <span className="text-xl leading-none">+</span> {order.length ? 'Aggiungi esercizio' : 'Aggiungi il primo esercizio'}
        </button>
      )}

      {live && !gymSport && (
        <Card title="Note">
          <textarea className="w-full rounded-[12px] bg-field px-3 py-2.5 outline-none" rows={2} placeholder="Percorso, km, sensazioni…" defaultValue={s.notes ?? ''} onBlur={(e) => patchSession(s.id, (cur) => ({ ...cur, notes: e.target.value }))} />
        </Card>
      )}

      {live && (
        <Button color={GC} variant={gymSport ? 'soft' : 'primary'} className="w-full py-3.5" onClick={() => (gymSport ? setFinishing(true) : finishSession(s.id).then(() => onFinished?.()))}>
          Termina allenamento
        </Button>
      )}
      {live && gymSport && <div className="h-24" aria-hidden />}

      {live && gymSport && !picker && !finishing && <NowBar s={s} name={name} onAdd={() => setPicker(true)} onFinish={() => setFinishing(true)} />}
      {/* portals: the page's fade-in creates a stacking context that would keep these under the bottom bar */}
      {picker && createPortal(<ExercisePicker s={s} onClose={() => setPicker(false)} />, document.body)}
      {finishing && createPortal(<FinishSheet s={s} tpl={tpl} onCancel={() => setFinishing(false)} onDone={() => { setFinishing(false); onFinished?.() }} />, document.body)}
    </>
  )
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
