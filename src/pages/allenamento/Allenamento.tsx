import MobilitaTab from './Mobilita'
import { GuideLink, GuideThumb, showGuide } from './Guide'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { deleteSession, ensureExercises, newTemplate, saveExercise, saveTemplate, deleteTemplate, startSession, useExercises, useSessions, useTemplates, addManualSession, resumeSession } from '../../gym/data'
import { DEFAULT_SPORT, SPORTS, heatmap, nextTemplateName, progressSeries, sportOf, typicalMinutes, weekCount, weeklyStreak } from '../../gym/logic'
import { cardFromParsed, matchExercise, parseCards, templateToText } from '../../gym/share'
import { ExercisePicker } from './Picker'
import { createPortal } from 'react-dom'
import { useBackClose } from '../../lib/back'
import { shareText } from '../../lib/files'
import { SessionView } from './Sessione'
import type { Exercise, TemplateExercise, WorkoutTemplate } from '../../gym/types'
import { dateKey } from '../../lib/calc'
import { newId } from '../../db'
import { setSetting, useSetting } from '../../settings'
import { useHealthToday } from '../../health'
import { Button, Card, Empty, Field, Page, Stat, fmtDate, inputCls } from '../../ui'
import { Tabs } from '../nutrizione/common'
import { toast, withUndo } from '../../lib/toast'

export const GC = 'var(--color-allenamento)'
export const GHEX = '#e07a12'

type Tab = 'oggi' | 'sessione' | 'mobilita' | 'schede' | 'progressi' | 'esercizi'

function Heatmap({ dates }: { dates: string[] }) {
  const today = dateKey()
  const cols = heatmap(dates, today, 18)
  return (
    <div>
      <div className="flex gap-[3px]">
        {cols.map((col, i) => (
          <div key={i} className="flex flex-1 flex-col gap-[3px]">
            {col.map((c) => (
              <div
                key={c.date}
                title={`${fmtDate(c.date + 'T12:00', { day: 'numeric', month: 'short' })}${c.count ? ' · allenamento' : ''}`}
                className="aspect-square rounded-[3px]"
                style={{ background: c.future ? 'transparent' : c.count ? GHEX : '#e3e8ef', outline: c.date === today ? `1.5px solid ${GHEX}` : undefined }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted">
        <span>{fmtDate(cols[0][0].date + 'T12:00', { day: 'numeric', month: 'short' })}</span>
        <span>oggi</span>
      </div>
    </div>
  )
}

function OggiTab() {
  const sessions = useSessions()
  const templates = useTemplates()
  const nav = useNavigate()
  const gym = useSetting('gym')
  const active = sessions.find((s) => !s.endAt && s.source === 'app' && s.sets.length >= 0 && s.date === dateKey())
  const dates = sessions.map((s) => s.date)
  const health = useHealthToday()
  const [sport, setSport] = useState<string>(DEFAULT_SPORT)
  const [manual, setManual] = useState(false)
  const [mins, setMins] = useState<number | null>(null)
  const isGym = sport === DEFAULT_SPORT
  const usual = typicalMinutes(sessions, sport)
  const go = async (templateId: string | null) => nav(`/allenamento/sessione`, { state: await startSession(templateId, sport) })

  return (
    <>
      {active ? (
        <Card title="Allenamento in corso">
          <p className="mb-3 text-sm text-muted">{active.kind} · iniziato alle {new Date(active.startAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
          <Button color={GC} className="w-full" onClick={() => nav('/allenamento/sessione')}>Vai alla sessione</Button>
        </Card>
      ) : (
        <Card title="Inizia">
          <div className="no-scrollbar -mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1">
            {SPORTS.map((sp) => (
              <button key={sp} onClick={() => { setSport(sp); setMins(null) }} className="shrink-0 rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition"
                style={sport === sp ? { background: GHEX, color: '#fff' } : { background: 'var(--color-field)', color: 'var(--color-ink)' }}>{sp}</button>
            ))}
          </div>
          {isGym && (templates.length === 0 ? (
            <Empty>Non hai ancora schede: inizia con "Nuova scheda", aggiungi gli esercizi mentre ti alleni e alla fine salvala.</Empty>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {templates.map((t) => (
                <button key={t.id} onClick={() => go(t.id)} className="rounded-[14px] p-3 text-left active:scale-[0.98]" style={{ background: GHEX, color: '#fff' }}>
                  <div className="display text-lg font-semibold">{t.name}</div>
                  <div className="text-xs opacity-80">{t.exercises.length} esercizi</div>
                </button>
              ))}
            </div>
          ))}
          {!isGym && <Button color={GC} className="w-full py-3" onClick={() => go(null)}>Inizia {sport.toLowerCase()} adesso</Button>}
          <div className="mt-3 flex flex-wrap gap-2">
            {isGym && <Button variant="soft" color={GC} onClick={() => go(null)}>+ Nuova scheda</Button>}
            <Button variant="ghost" onClick={() => setManual(!manual)}>Segna come già fatto</Button>
          </div>
          {manual && (
            <div className="mt-3 rounded-[14px] bg-field p-3">
              <div className="mb-2 text-sm text-muted">{sport} di oggi, finito adesso. Quanto è durato?</div>
              <div className="flex flex-wrap gap-1.5">
                {[...new Set([30, 45, 60, 75, 90, usual])].sort((x, y) => x - y).map((m) => (
                  <button key={m} onClick={() => setMins(m)} className="rounded-full px-3 py-1.5 text-[14px] font-semibold" style={(mins ?? usual) === m ? { background: GHEX, color: '#fff' } : { background: 'var(--color-card)' }}>{m} min</button>
                ))}
              </div>
              <Button color={GC} className="mt-3 w-full" onClick={async () => { await addManualSession(dateKey(), sport, mins ?? usual); setManual(false); setMins(null) }}>Salva</Button>
            </div>
          )}
        </Card>
      )}

      <Card title="Presenze" right={<span className="text-sm text-muted">obiettivo {gym.weeklyTarget}/settimana</span>}>
        <Heatmap dates={dates} />
      </Card>

      {health && (health.steps != null || health.sleepMin != null) && (
        <Card title="Dal Google Watch">
          <div className="grid grid-cols-2 gap-4">
            <Stat label="Passi oggi" value={(health.steps ?? 0).toLocaleString('it-IT')} />
            <Stat label="Sonno stanotte" value={health.sleepMin ? `${Math.floor(health.sleepMin / 60)} h ${health.sleepMin % 60}` : '—'} />
          </div>
        </Card>
      )}

      <Card title="Ultimi allenamenti">
        {sessions.length === 0 ? (
          <Empty>Ancora nessun allenamento registrato.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {sessions.slice(0, 12).map((s) => (
              <li key={s.id} className="flex items-center justify-between py-2.5">
                <Link to={`/allenamento/sessione/${s.id}`} className="min-w-0 flex-1">
                  <div className="font-medium">{s.kind}{s.source === 'watch' && <span className="ml-2 text-xs text-muted">dal watch</span>}</div>
                  <div className="text-sm text-muted">{sportOf(s) !== s.kind ? `${sportOf(s)} · ` : ''}{fmtDate(s.date + 'T12:00', { weekday: 'short', day: 'numeric', month: 'short' })} · {new Date(s.startAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} · {s.durationMin ?? '—'} min{s.sets.length ? ` · ${s.sets.filter((x) => x.done).length} serie` : ''}</div>
                </Link>
                <button className="text-xs text-muted underline" onClick={() => deleteSession(s.id)}>elimina</button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Impostazioni allenamento">
        <div className="grid grid-cols-3 gap-3">
          <Field label="Volte a settimana">
            <input className={inputCls} inputMode="numeric" defaultValue={gym.weeklyTarget} key={gym.weeklyTarget} onBlur={(e) => { const n = Number(e.target.value); if (n >= 1 && n <= 7) void setSetting('gym', { weeklyTarget: n }) }} />
          </Field>
          <Field label="Incremento kg">
            <input className={inputCls} inputMode="decimal" defaultValue={gym.incrementKg} key={gym.incrementKg} onBlur={(e) => { const n = Number(e.target.value.replace(',', '.')); if (n > 0 && n <= 20) void setSetting('gym', { incrementKg: n }) }} />
          </Field>
          <Field label="Recupero (s)">
            <input className={inputCls} inputMode="numeric" defaultValue={gym.defaultRestSec} key={gym.defaultRestSec} onBlur={(e) => { const n = Number(e.target.value); if (n >= 15 && n <= 600) void setSetting('gym', { defaultRestSec: n }) }} />
          </Field>
        </div>
      </Card>
    </>
  )
}

const hm = (iso: string) => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })

function SessioneTab({ viewId }: { viewId?: string }) {
  const sessions = useSessions()
  const templates = useTemplates()
  const nav = useNavigate()
  const loc = useLocation()
  const justStarted = (loc.state as string | null) ?? null
  const active = sessions.find((s) => !s.endAt && s.source === 'app') ?? (justStarted ? sessions.find((s) => s.id === justStarted) : undefined)
  const doneToday = sessions.filter((s) => s.endAt && s.date === dateKey() && s.source === 'app')
  const resume = async (id: string) => { if (await resumeSession(id)) nav('/allenamento/sessione', { replace: true }) }
  // a past session opened from the list: shown here, under the same tabs
  if (viewId && viewId !== active?.id) {
    const v = sessions.find((s) => s.id === viewId)
    return (
      <>
        <div className="flex items-center justify-between px-1">
          <button onClick={() => nav(-1)} className="text-[15px] font-semibold" style={{ color: GHEX }}>‹ Indietro</button>
          {v && <span className="text-sm text-muted">{v.kind} · {fmtDate(v.date + 'T12:00', { weekday: 'short', day: 'numeric', month: 'short' })}</span>}
        </div>
        <SessionView id={viewId} onResume={active ? undefined : () => resume(viewId)} />
      </>
    )
  }
  if (active) return <SessionView id={active.id} onFinished={() => nav('/allenamento/oggi', { replace: true })} />
  return (
    <>
      <Card title="Inizia la sessione">
        <p className="mb-3 text-sm text-muted">Scegli una scheda o creane una nuova mentre ti alleni: per ogni esercizio segni peso, note, inizio e fine; il recupero parte da solo.</p>
        <div className="grid grid-cols-2 gap-2">
          {templates.map((t) => (
            <button key={t.id} onClick={async () => nav('/allenamento/sessione', { state: await startSession(t.id), replace: true })} className="rounded-[14px] p-3 text-left active:scale-[0.98]" style={{ background: GHEX, color: '#fff' }}>
              <div className="display text-lg font-semibold">{t.name}</div>
              <div className="text-xs opacity-80">Palestra · {t.exercises.length} esercizi</div>
            </button>
          ))}
          <button onClick={async () => nav('/allenamento/sessione', { state: await startSession(null), replace: true })} className="rounded-[14px] p-3 text-left active:scale-[0.98]" style={{ background: 'color-mix(in srgb, #e07a12 12%, #fff)', color: '#9a5408' }}>
            <div className="display text-lg font-semibold">+ Nuova scheda</div>
            <div className="text-xs opacity-80">Alla fine la salvi o la scarti</div>
          </button>
        </div>
        <button className="mt-3 text-sm font-semibold" style={{ color: GHEX }} onClick={() => nav('/allenamento/oggi')}>Altri sport</button>
      </Card>
      {doneToday.length > 0 && (
        <Card title="Oggi hai già fatto">
          <ul className="divide-y divide-line">
            {doneToday.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5">
                <Link to={`/allenamento/sessione/${s.id}`} className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{s.kind}</span>
                  <span className="num text-sm text-muted">{hm(s.startAt)}–{hm(s.endAt!)} · {s.durationMin} min</span>
                </Link>
                <button onClick={() => resume(s.id)} className="shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold" style={{ background: GHEX, color: '#fff' }}>Riprendi</button>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-muted">Riprendendo, il cronometro continua dall'ora di inizio: puoi aggiungere esercizi e serie e terminare di nuovo.</p>
        </Card>
      )}
    </>
  )
}

function NumStep({ value, onChange, min, max, step, label, unit }: { value: number; onChange: (v: number) => void; min: number; max: number; step: number; label: string; unit?: string }) {
  return (
    <div className="flex items-center rounded-[12px] bg-field">
      <button className="h-9 w-8 text-lg text-muted disabled:opacity-30" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label={`Meno ${label}`}>−</button>
      <span className="num min-w-[2.2rem] text-center text-[15px] font-semibold">{value}{unit && <span className="text-[11px] font-normal text-muted">{unit}</span>}</span>
      <button className="h-9 w-8 text-lg text-muted disabled:opacity-30" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} aria-label={`Più ${label}`}>+</button>
    </div>
  )
}

/** The whole card on one screen: name, exercises with sets/reps/kg/rest, add with search, new exercises on the fly. */
function TemplateEditor({ t, exercises, onClose }: { t: WorkoutTemplate; exercises: Exercise[]; onClose: () => void }) {
  const [d, setD] = useState<WorkoutTemplate>(() => JSON.parse(JSON.stringify(t)))
  const [picker, setPicker] = useState(false)
  const gym = useSetting('gym')
  const nav = useNavigate()
  const exOf = (id: string) => exercises.find((e) => e.id === id)
  const set = (id: string, patch: Partial<TemplateExercise>) => setD((x) => ({ ...x, exercises: x.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))
  const move = (i: number, dir: -1 | 1) => {
    const ex = [...d.exercises]
    const j = i + dir
    if (j < 0 || j >= ex.length) return
    ;[ex[i], ex[j]] = [ex[j], ex[i]]
    setD({ ...d, exercises: ex })
  }
  const add = (exerciseId: string) => {
    const e = exOf(exerciseId)
    const cardio = e?.kind === 'cardio'
    setD((x) => ({ ...x, exercises: [...x.exercises, { id: newId(), exerciseId, sets: cardio ? 1 : 3, reps: cardio ? '20 min' : '8-10', kg: null, restSec: gym.defaultRestSec }] }))
  }
  const small = 'text-[11px] text-muted'
  return (
    <Card title={t.exercises.length ? 'Modifica scheda' : 'Nuova scheda'}>
      <input className={inputCls + ' display text-lg font-semibold'} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} aria-label="Nome della scheda" />
      <div className="mt-3 space-y-2">
        {d.exercises.map((te, i) => {
          const e = exOf(te.exerciseId)
          const weights = e?.kind !== 'cardio'
          return (
            <div key={te.id} className="rounded-[16px] bg-paper p-3">
              <div className="flex items-center gap-2">
                <button onClick={() => e && showGuide(e.name, e.notes)} className="shrink-0 rounded-[10px]" aria-label={`Come si fa: ${e?.name ?? ''}`}><GuideThumb name={e?.name ?? ''} size={36} /></button>
                <span className="min-w-0 flex-1 truncate font-semibold">{e?.name ?? 'Esercizio'}</span>
                <span className="flex shrink-0 gap-1 text-muted">
                  <button className="h-8 w-8 rounded-full disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Su">↑</button>
                  <button className="h-8 w-8 rounded-full disabled:opacity-30" disabled={i === d.exercises.length - 1} onClick={() => move(i, 1)} aria-label="Giù">↓</button>
                  <button className="h-8 w-8 rounded-full" onClick={() => setD({ ...d, exercises: d.exercises.filter((x) => x.id !== te.id) })} aria-label={`Togli ${e?.name ?? ''}`}>✕</button>
                </span>
              </div>
              <div className="mt-2 grid grid-cols-[auto_1fr_1fr] items-end gap-2">
                <div><div className={small}>Serie</div><NumStep label="serie" value={te.sets} min={1} max={12} step={1} onChange={(v) => set(te.id, { sets: v })} /></div>
                <label><span className={small}>{weights ? 'Ripetizioni' : 'Durata'}</span>
                  <input className="h-9 w-full rounded-[12px] bg-field px-2 text-center text-[15px] font-semibold outline-none num" value={te.reps} onChange={(ev) => set(te.id, { reps: ev.target.value })} />
                </label>
                {weights ? (
                  <label><span className={small}>Kg</span>
                    <input className="h-9 w-full rounded-[12px] bg-field px-2 text-center text-[15px] font-semibold outline-none num" inputMode="decimal" placeholder="—" value={te.kg ?? ''}
                      onChange={(ev) => set(te.id, { kg: ev.target.value === '' ? null : Number(ev.target.value.replace(',', '.')) || null })} />
                  </label>
                ) : <span />}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className={small}>Recupero</span>
                <NumStep label="recupero" unit="s" value={te.restSec} min={15} max={600} step={15} onChange={(v) => set(te.id, { restSec: v })} />
                {weights && (
                  <button onClick={() => set(te.id, { warmup: !te.warmup || undefined })} aria-pressed={!!te.warmup}
                    className="ml-auto rounded-full px-3 py-1.5 text-[13px] font-semibold"
                    style={te.warmup ? { background: GHEX, color: '#fff' } : { background: 'var(--color-field)', color: 'var(--color-muted)' }}>
                    {te.warmup ? '✓ ' : ''}Riscaldamento
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <button onClick={() => setPicker(true)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-[16px] border-2 border-dashed py-3.5 text-[15px] font-semibold" style={{ borderColor: `color-mix(in srgb, ${GHEX} 45%, transparent)`, color: GHEX }}>
        <span className="text-xl leading-none">+</span> Aggiungi esercizi
      </button>
      <p className="mt-1.5 text-xs text-muted">Cerca per nome o muscolo; se non c'è, lo crei da lì. "Riscaldamento" aggiunge in sessione 2 serie leggere (50% e 75%).</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button color={GC} disabled={!d.name.trim()} onClick={async () => { await saveTemplate(d); onClose() }}>Salva</Button>
        <Button variant="soft" color={GC} disabled={!d.exercises.length} onClick={async () => { await saveTemplate(d); nav('/allenamento/sessione', { state: await startSession(d.id) }) }}>Salva e inizia</Button>
        <Button variant="ghost" onClick={onClose}>Annulla</Button>
        {t.exercises.length > 0 && <Button variant="ghost" className="ml-auto" onClick={async () => { await withUndo('Scheda eliminata', [['templates', d.id]], () => deleteTemplate(d.id)); onClose() }}>Elimina</Button>}
      </div>
      {picker && createPortal(<ExercisePicker taken={d.exercises.map((e) => e.exerciseId)} onPick={add} onClose={() => setPicker(false)} title={`Aggiungi a ${d.name || 'scheda'}`} />, document.body)}
    </Card>
  )
}

function ImportCards({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const exercises = useExercises()
  const templates = useTemplates()
  const gym = useSetting('gym')
  useBackClose(true, onClose)
  const cards = parseCards(text)
  const unknown = [...new Set(cards.flatMap((c) => c.exercises.map((e) => e.name)).filter((n) => !matchExercise(n, exercises)))]
  const go = async () => {
    let order = templates.length
    for (const c of cards) {
      const ex = await cardFromParsed(c, exercises, (name) => saveExercise({ name, muscle: 'Altro', kind: 'pesi' }), newId, gym.defaultRestSec)
      await saveTemplate({ ...newTemplate(c.name, order++), exercises: ex })
    }
    toast(cards.length === 1 ? `Scheda "${cards[0].name}" importata` : `${cards.length} schede importate`)
    onClose()
  }
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b0c18]/45 sm:items-center" onClick={onClose} role="dialog" aria-label="Importa una scheda">
      <div className="sheet-up max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-card px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
        <h2 className="display text-[24px] font-semibold">Importa una scheda</h2>
        <p className="mt-1 text-sm text-muted">Incolla la scheda ricevuta da un amico o scritta dal personal trainer. Una riga per esercizio, per esempio "Panca 4x10 60 kg rec 90".</p>
        <textarea autoFocus rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={'Scheda A\n1. Panca piana — 4 × 8-10 · 60 kg · recupero 90 s\n2. Lat machine — 3 × 12'}
          className="mt-3 w-full rounded-[14px] bg-field px-3 py-2 text-[14px] outline-none" aria-label="Testo della scheda" />
        {cards.length > 0 && (
          <div className="mt-2 rounded-[14px] bg-paper p-3 text-sm">
            {cards.map((c) => <div key={c.name}><b>{c.name}</b> · {c.exercises.length} esercizi</div>)}
            {unknown.length > 0 && <div className="mt-1 text-muted">Nuovi esercizi da creare: {unknown.join(', ')}</div>}
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <Button color={GC} disabled={!cards.length} onClick={go}>{cards.length > 1 ? `Importa ${cards.length} schede` : 'Importa'}</Button>
          <Button variant="ghost" onClick={onClose}>Annulla</Button>
        </div>
      </div>
    </div>
  )
}

function CuesCard() {
  const gym = useSetting('gym')
  const row = (on: boolean, label: string, sub: string, flip: () => void) => (
    <button onClick={flip} role="switch" aria-checked={on} className="flex w-full items-center gap-3 py-2 text-left">
      <span className="min-w-0 flex-1"><span className="block font-medium">{label}</span><span className="block text-xs text-muted">{sub}</span></span>
      <span className="relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors" style={{ background: on ? GHEX : 'var(--color-line)' }}>
        <span className="absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: on ? 21 : 3 }} />
      </span>
    </button>
  )
  return (
    <Card title="Durante la sessione">
      {row(gym.restCues !== false, 'Avviso di fine recupero', '"Dieci secondi" a voce, poi 3 bip. Funziona anche a telefono bloccato.', () => setSetting('gym', { restCues: gym.restCues === false }))}
      {row(gym.warmup !== false, 'Serie di riscaldamento', 'Per gli esercizi segnati nella scheda, prima delle serie vere.', () => setSetting('gym', { warmup: gym.warmup === false }))}
    </Card>
  )
}

function SchedeTab() {
  const templates = useTemplates()
  const exercises = useExercises()
  const nav = useNavigate()
  const [editing, setEditing] = useState<WorkoutTemplate | null>(null)
  const [importing, setImporting] = useState(false)
  if (editing) return <TemplateEditor t={editing} exercises={exercises} onClose={() => setEditing(null)} />
  const name = (id: string) => exercises.find((e) => e.id === id)?.name ?? '?'
  const share = async (t: WorkoutTemplate) => {
    const how = await shareText(t.name, templateToText(t, exercises))
    if (how === 'copied') toast('Scheda copiata: incollala dove vuoi')
  }
  return (
    <>
      {templates.map((t) => (
        <Card key={t.id} title={t.name} right={<button className="text-sm font-medium" style={{ color: GHEX }} onClick={() => setEditing(t)}>Modifica</button>}>
          {t.exercises.length === 0 ? (
            <Empty>Scheda vuota: aggiungi gli esercizi.</Empty>
          ) : (
            <ul className="space-y-1 text-[15px]">
              {t.exercises.map((te) => (
                <li key={te.id} className="flex justify-between gap-2">
                  <GuideLink name={name(te.exerciseId)} />
                  <span className="num shrink-0 text-muted">{te.sets}×{te.reps}{te.kg ? ` · ${te.kg} kg` : ''}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex gap-2">
            {t.exercises.length > 0 && <Button color={GC} onClick={async () => nav('/allenamento/sessione', { state: await startSession(t.id) })}>Inizia</Button>}
            {t.exercises.length > 0 && <Button variant="soft" color={GC} onClick={() => share(t)}>Condividi</Button>}
          </div>
        </Card>
      ))}
      <div className="grid grid-cols-2 gap-2">
        <Button color={GC} onClick={() => setEditing(newTemplate(nextTemplateName(templates.map((x) => x.name)), templates.length))}>Nuova scheda</Button>
        <Button variant="soft" color={GC} onClick={() => setImporting(true)}>Importa da testo</Button>
      </div>
      <CuesCard />
      {importing && <ImportCards onClose={() => setImporting(false)} />}
    </>
  )
}

function ProgressiTab() {
  const sessions = useSessions()
  const exercises = useExercises()
  const used = useMemo(() => exercises.filter((e) => sessions.some((s) => s.sets.some((x) => x.exerciseId === e.id && x.done && (x.kg ?? 0) > 0))), [exercises, sessions])
  const [exId, setExId] = useState('')
  const current = exId || used[0]?.id || ''
  const series = useMemo(() => progressSeries(current, sessions), [current, sessions])
  const records = useMemo(
    () => used.map((e) => ({ e, best: Math.max(0, ...progressSeries(e.id, sessions).map((p) => p.e1rm)) })).sort((a, b) => b.best - a.best),
    [used, sessions],
  )
  if (!used.length) return <Empty>Completa qualche serie con i pesi per vedere i progressi.</Empty>
  return (
    <>
      <Card title="Andamento">
        <select className={inputCls} value={current} onChange={(e) => setExId(e.target.value)}>
          {used.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        {series.length < 2 ? (
          <div className="mt-3"><Empty>Servono almeno due sessioni con questo esercizio.</Empty></div>
        ) : (
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#e3e8ef" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(d) => fmtDate(d + 'T12:00')} tick={{ fontSize: 11, fill: '#646c78' }} tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#646c78' }} tickLine={false} axisLine={false} domain={['dataMin - 5', 'dataMax + 5']} allowDecimals={false} />
                <Tooltip labelFormatter={(d) => fmtDate(String(d) + 'T12:00', { day: 'numeric', month: 'long' })} formatter={(v, n) => [`${v} kg`, n === 'e1rm' ? 'Massimale stimato' : 'Carico massimo']} />
                <Line dataKey="e1rm" stroke={GHEX} strokeWidth={2.5} dot={{ r: 3 }} />
                <Line dataKey="maxKg" stroke="#8a96a5" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="mt-2 text-xs text-muted">Linea piena: massimale stimato (formula di Epley). Tratteggio: carico massimo usato.</p>
      </Card>
      <Card title="Record">
        <ul className="divide-y divide-line">
          {records.map(({ e, best }) => (
            <li key={e.id} className="flex justify-between py-2"><span>{e.name}</span><span className="num font-semibold">{best.toLocaleString('it-IT', { maximumFractionDigits: 1 })} kg</span></li>
          ))}
        </ul>
      </Card>
    </>
  )
}

function EserciziTab() {
  const exercises = useExercises()
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState('Petto')
  const muscles = [...new Set(exercises.map((e) => e.muscle))]
  const groups = muscles.map((m) => [m, exercises.filter((e) => e.muscle === m)] as const)
  return (
    <>
      <Card title="Nuovo esercizio">
        <div className="grid grid-cols-[1fr_120px] gap-2">
          <input className={inputCls} placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} />
          <select className={inputCls} value={muscle} onChange={(e) => setMuscle(e.target.value)}>
            {[...new Set([...muscles, 'Altro'])].map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <Button className="mt-2" color={GC} disabled={!name.trim()} onClick={async () => { await saveExercise({ name: name.trim(), muscle, kind: muscle === 'Cardio' ? 'cardio' : 'pesi' }); setName('') }}>Aggiungi</Button>
      </Card>
      {groups.map(([m, list]) => (
        <Card key={m} title={m}>
          <ul className="-mx-1 grid grid-cols-1 gap-1.5">
            {list.map((e) => (
              <li key={e.id}>
                <button onClick={() => showGuide(e.name, e.notes)} className="flex w-full items-center gap-3 rounded-[16px] p-1 text-left active:bg-field">
                  <GuideThumb name={e.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{e.name}</span>
                    <span className="block truncate text-[12.5px] text-muted">{e.equipment ?? (e.kind === 'corpo libero' ? 'Corpo libero' : e.kind === 'cardio' ? 'Cardio' : 'Pesi')}</span>
                  </span>
                  <span className="pr-2 text-xl text-muted">›</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </>
  )
}

export default function Allenamento() {
  const { tab = 'oggi', id: viewId } = useParams()
  const nav = useNavigate()
  const sessions = useSessions()
  const gym = useSetting('gym')
  useEffect(() => void ensureExercises(), [])
  const dates = sessions.map((s) => s.date)
  const today = dateKey()
  const hasActive = sessions.some((s) => !s.endAt && s.source === 'app')
  const t = (viewId ? 'sessione' : ['oggi', 'sessione', 'mobilita', 'schede', 'progressi', 'esercizi'].includes(tab) ? tab : hasActive ? 'sessione' : 'oggi') as Tab
  const done = weekCount(dates, today)
  const streak = weeklyStreak(dates, gym.weeklyTarget, today)
  return (
    <Page
      title="Sport"
      subtitle="Palestra, mobilità e progressi"
      accent={GC}
      band={
        <div className="flex gap-8 text-white">
          <div>
            <div className="display num text-[40px] font-bold leading-none">{done}<span className="text-xl font-semibold text-white/70">/{gym.weeklyTarget}</span></div>
            <div className="text-sm text-white/80">questa settimana</div>
          </div>
          <div>
            <div className="display num text-[40px] font-bold leading-none">{streak}</div>
            <div className="text-sm text-white/80">{streak === 1 ? 'settimana di fila' : 'settimane di fila'}</div>
          </div>
        </div>
      }
    >
      <Tabs value={t} onChange={(k) => nav(`/allenamento/${k}`, { replace: true })} tabs={[{ key: 'oggi', label: 'Oggi' }, { key: 'sessione', label: hasActive ? '● Sessione' : 'Sessione' }, { key: 'mobilita', label: 'Mobilità' }, { key: 'schede', label: 'Schede' }, { key: 'progressi', label: 'Progressi' }, { key: 'esercizi', label: 'Esercizi' }]} color={GHEX} small />
      {t === 'oggi' && <OggiTab />}
      {t === 'sessione' && <SessioneTab viewId={viewId} />}
      {t === 'mobilita' && <MobilitaTab />}
      {t === 'schede' && <SchedeTab />}
      {t === 'progressi' && <ProgressiTab />}
      {t === 'esercizi' && <EserciziTab />}
    </Page>
  )
}
