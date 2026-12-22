import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { logRelax } from '../../relax/data'
import { GROUNDING, breathByKey, cycleSec, cyclesFor, phaseAt, scaleFor, type Breath } from '../../relax/logic'
import { buzz, chime } from '../../lib/sound'
import { setSetting, useSetting } from '../../settings'
import { Koi, Lanterne, Seta, Sfumature } from './games'

const NIGHT = '#1b2350'

function Shell({ title, onClose, dark = true, bg, children, closeLabel = 'Fine' }: { title: string; onClose: () => void; dark?: boolean; bg?: string; children: ReactNode; closeLabel?: string }) {
  return (
    <div className={`fixed inset-0 z-50 flex flex-col ${dark ? '' : 'sheet-bg'}`} style={{ background: bg ?? (dark ? NIGHT : 'var(--color-card)'), color: dark ? '#fff' : 'var(--color-ink)' }}>
      <div className="flex items-center justify-between px-5 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}>
        <div className="display text-[20px] font-semibold">{title}</div>
        <button onClick={onClose} className="rounded-full px-4 py-2 text-sm font-semibold" style={{ background: dark ? 'rgba(255,255,255,.12)' : 'var(--color-field)' }}>{closeLabel}</button>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  )
}

function Done({ minutes, onClose, text }: { minutes: number; onClose: () => void; text: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <div className="mb-6 h-28 w-28 rounded-full" style={{ background: 'radial-gradient(circle, rgba(201,212,255,.55), rgba(201,212,255,0) 70%)' }} />
      <div className="display text-[30px] font-bold">Ben fatto</div>
      <p className="mt-2 text-white/75">{text}</p>
      <p className="num mt-1 text-white/60">{Math.max(1, Math.round(minutes))} {Math.round(minutes) === 1 ? 'minuto' : 'minuti'} per te</p>
      <button onClick={onClose} className="mt-8 rounded-full bg-card px-8 py-3 font-semibold" style={{ color: NIGHT }}>Chiudi</button>
    </div>
  )
}

// ---------------------------------------------------------------- breathing

function Breathing({ b, step, initialMin }: { b: Breath; step?: number; initialMin: number }) {
  const nav = useNavigate()
  const cfg = useSetting('relax')
  const [minutes, setMinutes] = useState(initialMin)
  const [state, setState] = useState<'intro' | 'run' | 'done'>('intro')
  const [t, setT] = useState(0)
  const [paused, setPaused] = useState(false)
  const last = useRef<number>(0)
  const prevPhase = useRef(-1)
  const total = cyclesFor(b, minutes) * cycleSec(b)

  useEffect(() => {
    if (state !== 'run' || paused) return
    last.current = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      setT((x) => x + (now - last.current) / 1000)
      last.current = now
    }, 100)
    return () => clearInterval(id)
  }, [state, paused])

  const p = phaseAt(b, Math.min(t, total - 0.001))
  useEffect(() => {
    if (state !== 'run') return
    if (t >= total) {
      setState('done')
      void logRelax(`breath-${b.key}`, total / 60, step)
      if (cfg.sound) chime(396, 0.12, 3)
      return
    }
    const k = p.cycle * 10 + p.index
    if (k !== prevPhase.current) {
      prevPhase.current = k
      if (cfg.sound && p.phase.kind !== 'hold' && p.phase.kind !== 'rest') chime(p.phase.kind === 'out' ? 264 : 396, 0.05, Math.min(3, p.phase.sec))
      if (cfg.haptics) buzz(10)
    }
  }, [t, state])

  // circle size: walk the pattern to know the size during holds
  let scale = 0.55
  for (let i = 0; i <= p.index; i++) scale = scaleFor(b.pattern[i].kind, scale)
  const stop = () => {
    if (state === 'run' && t > 30) void logRelax(`breath-${b.key}`, t / 60)
    nav(-1)
  }

  return (
    <Shell title={b.name} onClose={stop} closeLabel={state === 'run' ? 'Termina' : 'Chiudi'}>
      {state === 'intro' && (
        <div className="flex h-full flex-col justify-end px-6" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 28px)' }}>
          <div className="mb-auto flex flex-1 items-center justify-center">
            <div className="h-40 w-40 rounded-full" style={{ background: 'radial-gradient(circle at 40% 35%, #d9e1ff, #8395e0 60%, #5466b8)', boxShadow: '0 0 80px 10px rgba(131,149,224,.35)' }} />
          </div>
          {step && <div className="text-sm text-white/60">Tappa {step} del percorso</div>}
          <p className="mt-1 text-[17px] leading-relaxed text-white/90">{b.how}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {[1, 2, 3, 5, 10].map((m) => (
              <button key={m} onClick={() => setMinutes(m)} className="rounded-full px-4 py-2 text-sm font-semibold" style={minutes === m ? { background: 'var(--color-card)', color: NIGHT } : { background: 'rgba(255,255,255,.12)' }}>{m} min</button>
            ))}
          </div>
          <div className="mt-4 flex gap-4 text-sm text-white/75">
            <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.sound} onChange={(e) => setSetting('relax', { sound: e.target.checked })} /> Suoni</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={cfg.haptics} onChange={(e) => setSetting('relax', { haptics: e.target.checked })} /> Vibrazione</label>
          </div>
          <button onClick={() => { setT(0); prevPhase.current = -1; setState('run') }} className="mt-6 w-full rounded-full bg-card py-4 text-[17px] font-semibold" style={{ color: NIGHT }}>Inizia</button>
        </div>
      )}

      {state === 'run' && (
        <div className="flex h-full flex-col items-center justify-center px-6" onClick={() => setPaused(!paused)}>
          <div className="relative flex h-72 w-72 items-center justify-center">
            <div className="absolute inset-0 rounded-full border border-white/10" />
            <div
              className="absolute inset-0 rounded-full"
              style={{
                transform: `scale(${scale})`,
                transition: `transform ${p.phase.kind === 'hold' || p.phase.kind === 'rest' ? 0.3 : p.phase.sec}s cubic-bezier(.45,.05,.55,.95)`,
                background: 'radial-gradient(circle at 40% 35%, #dfe6ff, #8395e0 60%, #5466b8)',
                boxShadow: '0 0 90px 12px rgba(131,149,224,.35)',
              }}
            />
            <div className="relative text-center" style={{ color: NIGHT }}>
              <div className="display text-[26px] font-bold">{paused ? 'In pausa' : p.phase.label}</div>
              {!paused && <div className="display num text-[44px] font-bold leading-none">{p.left}</div>}
            </div>
          </div>
          <div className="num mt-10 text-white/60">Respiro {Math.min(p.cycle + 1, cyclesFor(b, minutes))} di {cyclesFor(b, minutes)}</div>
          <div className="mt-3 h-1 w-48 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-card/60" style={{ width: `${(t / total) * 100}%` }} /></div>
          <div className="mt-6 text-sm text-white/40">Tocca per mettere in pausa</div>
        </div>
      )}

      {state === 'done' && <Done minutes={total / 60} onClose={() => nav('/relax')} text={step ? `Tappa ${step} completata.` : 'Il respiro è il modo più rapido per calmare il corpo.'} />}
    </Shell>
  )
}

// ---------------------------------------------------------------- 5-4-3-2-1

function Grounding({ step }: { step?: number }) {
  const nav = useNavigate()
  const cfg = useSetting('relax')
  const [i, setI] = useState(0)
  const [count, setCount] = useState(0)
  const start = useRef(Date.now())
  const [done, setDone] = useState(false)
  const g = GROUNDING[i]
  const next = () => {
    if (i === GROUNDING.length - 1) {
      setDone(true)
      void logRelax('grounding', Math.max(1, (Date.now() - start.current) / 60000), step)
      if (cfg.sound) chime(396, 0.12, 3)
    } else {
      setI(i + 1)
      setCount(0)
    }
  }
  return (
    <Shell title="5-4-3-2-1" onClose={() => nav(-1)}>
      {done ? (
        <Done minutes={(Date.now() - start.current) / 60000} onClose={() => nav('/relax')} text="Sei tornato nel presente, un senso alla volta." />
      ) : (
        <div className="flex h-full flex-col px-6" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 28px)' }}>
          <div className="flex gap-1.5">{GROUNDING.map((_, k) => <span key={k} className="h-1 flex-1 rounded-full" style={{ background: k <= i ? '#fff' : 'rgba(255,255,255,.18)' }} />)}</div>
          <div className="flex flex-1 flex-col justify-center">
            <div className="display text-[96px] font-bold leading-none">{g.n}</div>
            <div className="display mt-2 text-[28px] font-semibold leading-tight">{g.sense}</div>
            <p className="mt-3 text-[17px] text-white/75">{g.hint}</p>
            <div className="mt-8 flex gap-3">
              {Array.from({ length: g.n }, (_, k) => (
                <button key={k} aria-label={`Trovata ${k + 1}`} onClick={() => { setCount(Math.max(count, k + 1)); if (cfg.haptics) buzz(10) }}
                  className="h-12 w-12 rounded-full transition" style={{ background: k < count ? '#c9d4ff' : 'rgba(255,255,255,.12)', transform: k < count ? 'scale(1.05)' : 'none' }} />
              ))}
            </div>
            <p className="mt-3 text-sm text-white/50">Tocca un cerchio per ogni cosa che trovi</p>
          </div>
          <button onClick={next} className="w-full rounded-full bg-card py-4 text-[17px] font-semibold" style={{ color: NIGHT }}>{i === GROUNDING.length - 1 ? 'Ho finito' : 'Avanti'}</button>
        </div>
      )}
    </Shell>
  )
}

// ---------------------------------------------------------------- games wrapper

const GAMES: Record<string, { title: string; dark: boolean; bg?: string; C: typeof Koi }> = {
  koi: { title: 'Stagno di koi', dark: true, bg: '#0e4450', C: Koi },
  seta: { title: 'Seta', dark: true, bg: '#0f1330', C: Seta },
  sfumature: { title: 'Sfumature', dark: false, C: Sfumature },
  lanterne: { title: 'Lanterne', dark: true, bg: '#141a4a', C: Lanterne },
}

function Game({ kind }: { kind: string }) {
  const nav = useNavigate()
  const cfg = useSetting('relax')
  const start = useRef(Date.now())
  const g = GAMES[kind]
  useEffect(() => () => {
    const min = (Date.now() - start.current) / 60000
    if (min >= 0.5) void logRelax(kind, min)
  }, [kind])
  if (!g) return null
  return (
    <Shell title={g.title} dark={g.dark} bg={g.bg} onClose={() => nav(-1)}>
      <g.C sound={cfg.sound} haptics={cfg.haptics} />
    </Shell>
  )
}

export default function RelaxSession() {
  const { kind = '' } = useParams()
  const [params] = useSearchParams()
  const step = params.get('step') ? Number(params.get('step')) : undefined
  if (kind.startsWith('breath-')) {
    const b = breathByKey(kind.slice(7))
    if (!b) return null
    return <Breathing b={b} step={step} initialMin={Number(params.get('min')) || b.defaultMin} />
  }
  if (kind === 'grounding') return <Grounding step={step} />
  return <Game kind={kind} />
}
