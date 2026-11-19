import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { deleteSession, ensureExercises, newTemplate, saveExercise, saveTemplate, deleteTemplate, startSession, useExercises, useSessions, useTemplates, addManualSession } from '../../gym/data'
import { heatmap, progressSeries, weekCount, weeklyStreak } from '../../gym/logic'
import type { Exercise, WorkoutTemplate } from '../../gym/types'
import { dateKey } from '../../lib/calc'
import { newId } from '../../db'
import { setSetting, useSetting } from '../../settings'
import { useHealthToday } from '../../health'
import { Button, Card, Chip, Empty, Field, Page, Stat, fmtDate, inputCls } from '../../ui'
import { Tabs } from '../nutrizione/common'

export const GC = 'var(--color-allenamento)'
export const GHEX = '#d9780f'

type Tab = 'oggi' | 'schede' | 'progressi' | 'esercizi'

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
  const [manual, setManual] = useState(false)

  return (
    <>
      {active ? (
        <Card title="Allenamento in corso">
          <p className="mb-3 text-sm text-muted">{active.kind} · iniziato alle {new Date(active.startAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</p>
          <Button color={GC} className="w-full" onClick={() => nav(`/allenamento/sessione/${active.id}`)}>Riprendi</Button>
        </Card>
      ) : (
        <Card title="Inizia un allenamento">
          {templates.length === 0 ? (
            <Empty>Crea la tua prima scheda nella sezione Schede.</Empty>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {templates.map((t) => (
                <button key={t.id} onClick={async () => nav(`/allenamento/sessione/${await startSession(t.id)}`)} className="rounded-[14px] p-3 text-left text-white active:scale-[0.98]" style={{ background: GHEX }}>
                  <div className="display text-lg font-semibold">{t.name}</div>
                  <div className="text-xs text-white/80">{t.exercises.length} esercizi</div>
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="soft" color={GC} onClick={async () => nav(`/allenamento/sessione/${await startSession(null)}`)}>Allenamento libero</Button>
            <Button variant="ghost" onClick={() => setManual(!manual)}>Segna attività fatta</Button>
          </div>
          {manual && (
            <form
              className="mt-3 grid grid-cols-[1fr_90px_auto] gap-2"
              onSubmit={async (e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                await addManualSession(String(f.get('date')), String(f.get('kind')) || 'Allenamento', Number(f.get('min')) || 60)
                setManual(false)
              }}
            >
              <input name="kind" className={inputCls} placeholder="Corsa, calcetto…" />
              <input name="min" className={inputCls} inputMode="numeric" placeholder="min" />
              <input name="date" type="hidden" value={dateKey()} />
              <Button type="submit" color={GC}>Salva</Button>
            </form>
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
                  <div className="text-sm text-muted">{fmtDate(s.date + 'T12:00', { weekday: 'short', day: 'numeric', month: 'short' })} · {s.durationMin ?? '—'} min{s.sets.length ? ` · ${s.sets.filter((x) => x.done).length} serie` : ''}</div>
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

function TemplateEditor({ t, exercises, onClose }: { t: WorkoutTemplate; exercises: Exercise[]; onClose: () => void }) {
  const [d, setD] = useState<WorkoutTemplate>(() => JSON.parse(JSON.stringify(t)))
  const [pick, setPick] = useState('')
  const gym = useSetting('gym')
  const exName = (id: string) => exercises.find((e) => e.id === id)?.name ?? '?'
  const move = (i: number, dir: -1 | 1) => {
    const ex = [...d.exercises]
    const j = i + dir
    if (j < 0 || j >= ex.length) return
    ;[ex[i], ex[j]] = [ex[j], ex[i]]
    setD({ ...d, exercises: ex })
  }
  const matches = pick.trim() ? exercises.filter((e) => e.name.toLowerCase().includes(pick.toLowerCase())).slice(0, 6) : []
  return (
    <Card title="Modifica scheda">
      <input className={inputCls + ' display text-lg font-semibold'} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
      <div className="mt-3 space-y-2">
        {d.exercises.map((te, i) => (
          <div key={te.id} className="rounded-[14px] bg-paper p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{exName(te.exerciseId)}</span>
              <span className="flex gap-2 text-muted">
                <button onClick={() => move(i, -1)} aria-label="Su">↑</button>
                <button onClick={() => move(i, 1)} aria-label="Giù">↓</button>
                <button onClick={() => setD({ ...d, exercises: d.exercises.filter((x) => x.id !== te.id) })} aria-label="Rimuovi">✕</button>
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-2 text-xs text-muted">
              {([['Serie', 'sets'], ['Ripetizioni', 'reps'], ['Kg', 'kg'], ['Recupero s', 'restSec']] as const).map(([label, key]) => (
                <label key={key}>
                  {label}
                  <input
                    className="mt-0.5 w-full rounded-[10px] border border-line bg-white px-2 py-1.5 text-sm text-ink num"
                    inputMode={key === 'reps' ? 'text' : 'decimal'}
                    value={te[key] ?? ''}
                    onChange={(e) => {
                      const v = e.target.value
                      const val = key === 'reps' ? v : v === '' ? (key === 'kg' ? null : 0) : Number(v.replace(',', '.'))
                      setD({ ...d, exercises: d.exercises.map((x) => (x.id === te.id ? { ...x, [key]: val } : x)) })
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="relative mt-3">
        <input className={inputCls} placeholder="Aggiungi esercizio: cerca…" value={pick} onChange={(e) => setPick(e.target.value)} />
        {matches.length > 0 && (
          <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-[12px] bg-white shadow-lg ring-1 ring-line">
            {matches.map((e) => (
              <button
                key={e.id}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-paper"
                onClick={() => {
                  setD({ ...d, exercises: [...d.exercises, { id: newId(), exerciseId: e.id, sets: e.kind === 'cardio' ? 1 : 3, reps: e.kind === 'cardio' ? '20' : '8-10', kg: null, restSec: gym.defaultRestSec }] })
                  setPick('')
                }}
              >
                {e.name} <span className="text-muted">· {e.muscle}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 flex gap-2">
        <Button color={GC} onClick={async () => { await saveTemplate(d); onClose() }}>Salva scheda</Button>
        <Button variant="ghost" onClick={onClose}>Annulla</Button>
        <Button variant="ghost" className="ml-auto" onClick={async () => { await deleteTemplate(d.id); onClose() }}>Elimina</Button>
      </div>
    </Card>
  )
}

function SchedeTab() {
  const templates = useTemplates()
  const exercises = useExercises()
  const [editing, setEditing] = useState<WorkoutTemplate | null>(null)
  if (editing) return <TemplateEditor t={editing} exercises={exercises} onClose={() => setEditing(null)} />
  const name = (id: string) => exercises.find((e) => e.id === id)?.name ?? '?'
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
                  <span>{name(te.exerciseId)}</span>
                  <span className="num text-muted">{te.sets}×{te.reps}{te.kg ? ` · ${te.kg} kg` : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      ))}
      <Button color={GC} className="w-full" onClick={() => setEditing(newTemplate(`Scheda ${String.fromCharCode(65 + templates.length)}`, templates.length))}>Nuova scheda</Button>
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
                <XAxis dataKey="date" tickFormatter={(d) => fmtDate(d + 'T12:00')} tick={{ fontSize: 11, fill: '#5e6b7a' }} tickLine={false} axisLine={false} minTickGap={20} />
                <YAxis tick={{ fontSize: 11, fill: '#5e6b7a' }} tickLine={false} axisLine={false} domain={['dataMin - 5', 'dataMax + 5']} allowDecimals={false} />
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
          <div className="flex flex-wrap gap-2">
            {list.map((e) => <Chip key={e.id}>{e.name}</Chip>)}
          </div>
        </Card>
      ))}
    </>
  )
}

export default function Allenamento() {
  const { tab = 'oggi' } = useParams()
  const nav = useNavigate()
  const sessions = useSessions()
  const gym = useSetting('gym')
  useEffect(() => void ensureExercises(), [])
  const dates = sessions.map((s) => s.date)
  const today = dateKey()
  const t = (['oggi', 'schede', 'progressi', 'esercizi'].includes(tab) ? tab : 'oggi') as Tab
  const done = weekCount(dates, today)
  const streak = weeklyStreak(dates, gym.weeklyTarget, today)
  return (
    <Page
      title="Allenamento"
      subtitle="Schede, presenze e progressi"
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
      <Tabs value={t} onChange={(k) => nav(`/allenamento/${k}`, { replace: true })} tabs={[{ key: 'oggi', label: 'Oggi' }, { key: 'schede', label: 'Schede' }, { key: 'progressi', label: 'Progressi' }, { key: 'esercizi', label: 'Esercizi' }]} color={GHEX} />
      {t === 'oggi' && <OggiTab />}
      {t === 'schede' && <SchedeTab />}
      {t === 'progressi' && <ProgressiTab />}
      {t === 'esercizi' && <EserciziTab />}
    </Page>
  )
}
