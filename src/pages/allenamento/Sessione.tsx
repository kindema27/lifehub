import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addSet, finishSession, removeSet, scheduleRest, cancelRest, updateSet, useExercises, useSession, useSessions, useTemplates } from '../../gym/data'
import { lastSetsFor, suggestLoad, volume } from '../../gym/logic'
import { useSetting } from '../../settings'
import { Button, Card, Empty, Page, fmtDate } from '../../ui'
import { GC, GHEX } from './Allenamento'

function useRestTimer() {
  const [end, setEnd] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!end) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [end])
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
    start: (sec: number) => { setEnd(Date.now() + sec * 1000); setNow(Date.now()); void scheduleRest(sec) },
    add: (sec: number) => setEnd((e) => (e ? e + sec * 1000 : e)),
    stop: () => { setEnd(null); void cancelRest() },
  }
}

export default function Sessione() {
  const { id = '' } = useParams()
  const nav = useNavigate()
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
  if (!s) return <Page title="Allenamento" accent={GC}><Empty>Sessione non trovata.</Empty></Page>
  const live = !s.endAt
  const doneSets = s.sets.filter((x) => x.done).length
  const name = (eid: string) => exercises.find((e) => e.id === eid)?.name ?? 'Esercizio'
  const matches = pick.trim() ? exercises.filter((e) => e.name.toLowerCase().includes(pick.toLowerCase())).slice(0, 6) : []

  return (
    <Page
      title={s.kind}
      subtitle={fmtDate(s.date + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })}
      accent={GC}
      action={<button className="rounded-[12px] bg-white/15 px-3 py-2 text-sm font-semibold" onClick={() => nav('/allenamento/oggi')}>Chiudi</button>}
      band={
        <div className="flex gap-8">
          <div><div className="display num text-[32px] font-bold leading-none">{doneSets}<span className="text-lg text-white/70">/{s.sets.length}</span></div><div className="text-sm text-white/80">serie fatte</div></div>
          <div><div className="display num text-[32px] font-bold leading-none">{Math.round(volume(s.sets)).toLocaleString('it-IT')}</div><div className="text-sm text-white/80">kg sollevati</div></div>
          {!live && <div><div className="display num text-[32px] font-bold leading-none">{s.durationMin}</div><div className="text-sm text-white/80">minuti</div></div>}
        </div>
      }
    >
      {s.source === 'watch' && <Card><p className="text-sm text-muted">Attività importata dal Google Watch tramite Health Connect.</p></Card>}

      {order.map((eid) => {
        const te = tpl?.exercises.find((x) => x.exerciseId === eid)
        const sug = te ? suggestLoad(te, lastSetsFor(eid, sessions, s.id), gym.incrementKg) : null
        const last = lastSetsFor(eid, sessions, s.id)
        return (
          <Card key={eid} title={name(eid)} right={te ? <span className="num text-sm text-muted">{te.sets}×{te.reps}</span> : undefined}>
            {live && sug?.reason && <p className="mb-2 rounded-[10px] px-3 py-2 text-sm" style={{ background: '#d9780f14', color: '#9a5408' }}>{sug.reason}</p>}
            {last.length > 0 && <p className="mb-2 text-xs text-muted">Ultima volta: {last.map((x) => `${x.reps ?? '–'}×${x.kg ?? 0}`).join(', ')} kg</p>}
            <div className="space-y-1.5">
              {s.sets.filter((x) => x.exerciseId === eid).map((set, i) => (
                <div key={set.id} className="flex items-center gap-2">
                  <span className="w-6 text-center text-sm text-muted num">{i + 1}</span>
                  <label className="flex flex-1 items-center gap-1 rounded-[12px] border border-line bg-white px-2">
                    <input className="w-full bg-transparent py-2 text-right text-lg font-semibold num outline-none" inputMode="numeric" value={set.reps ?? ''} disabled={!live}
                      onChange={(e) => updateSet(s.id, set.id, { reps: e.target.value === '' ? null : Number(e.target.value) })} aria-label="Ripetizioni" />
                    <span className="text-xs text-muted">rip</span>
                  </label>
                  <label className="flex flex-1 items-center gap-1 rounded-[12px] border border-line bg-white px-2">
                    <input className="w-full bg-transparent py-2 text-right text-lg font-semibold num outline-none" inputMode="decimal" value={set.kg ?? ''} disabled={!live}
                      onChange={(e) => updateSet(s.id, set.id, { kg: e.target.value === '' ? null : Number(e.target.value.replace(',', '.')) })} aria-label="Chili" />
                    <span className="text-xs text-muted">kg</span>
                  </label>
                  <button
                    disabled={!live}
                    onClick={() => {
                      void updateSet(s.id, set.id, { done: !set.done })
                      if (!set.done) timer.start(te?.restSec ?? gym.defaultRestSec)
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
            {live && <button className="mt-2 text-sm font-semibold" style={{ color: GHEX }} onClick={() => addSet(s.id, eid)}>+ serie</button>}
          </Card>
        )
      })}

      {live && (
        <Card title="Aggiungi esercizio">
          <div className="relative">
            <input className="w-full rounded-[12px] border border-line bg-white px-3 py-2.5" placeholder="Cerca…" value={pick} onChange={(e) => setPick(e.target.value)} />
            {matches.length > 0 && (
              <div className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-[12px] bg-white shadow-lg ring-1 ring-line">
                {matches.map((e) => (
                  <button key={e.id} className="block w-full px-3 py-2 text-left text-sm hover:bg-paper" onClick={async () => {
                    const { db, newId } = await import('../../db')
                    const cur = await db.sessions.get(s.id)
                    if (cur) await db.sessions.put({ ...cur, sets: [...cur.sets, { id: newId(), exerciseId: e.id, reps: null, kg: null, done: false }], updatedAt: Date.now() })
                    setPick('')
                  }}>{e.name}</button>
                ))}
              </div>
            )}
          </div>
        </Card>
      )}

      {live && (
        <Button color={GC} className="w-full py-3.5" onClick={async () => { await finishSession(s.id); nav('/allenamento/oggi') }}>
          Termina allenamento
        </Button>
      )}

      {timer.running && (
        <div className="fixed inset-x-3 z-30 mx-auto flex max-w-xl items-center justify-between rounded-[18px] px-4 py-3 text-white shadow-xl" style={{ background: GHEX, bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
          <div>
            <div className="text-sm text-white/80">Recupero</div>
            <div className="display num text-3xl font-bold leading-none">{Math.floor(timer.left / 60)}:{String(timer.left % 60).padStart(2, '0')}</div>
          </div>
          <div className="flex gap-2">
            <button className="rounded-[12px] bg-white/20 px-3 py-2 text-sm font-semibold" onClick={() => timer.add(15)}>+15 s</button>
            <button className="rounded-[12px] bg-white px-3 py-2 text-sm font-semibold" style={{ color: GHEX }} onClick={timer.stop}>Salta</button>
          </div>
        </div>
      )}
    </Page>
  )
}
