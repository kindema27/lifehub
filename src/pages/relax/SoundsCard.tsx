// Relax → Suoni: rain, waves, fire, pink/brown noise with a sleep timer.
import { useEffect, useState } from 'react'
import { SOUNDS, playSound, setTimer, setVolume, stopSound, useSound, type SoundKey } from '../../relax/sounds'
import { Card, Chip } from '../../ui'

const XHEX = 'var(--color-relax)'
const TIMERS: [number | null, string][] = [[15, '15 min'], [30, '30 min'], [60, '1 ora'], [null, 'Sempre']]

function Wave({ k }: { k: SoundKey }) {
  const paths: Record<SoundKey, string> = {
    pioggia: 'M6 4v6M12 2v8M18 5v6M9 13v5M15 12v7',
    onde: 'M2 12c3-4 5-4 8 0s5 4 8 0 3-4 4-2',
    fuoco: 'M12 21c-4 0-6-3-6-6 0-4 4-5 4-9 3 2 4 4 4 6 1-1 1-2 1-3 2 2 3 4 3 6 0 3-2 6-6 6z',
    rosa: 'M2 12h2l2-5 2 9 2-7 2 6 2-8 2 7 2-4 2 2h2',
    marrone: 'M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0 2 1 2 1',
    ruscello: 'M3 8c3 0 3 3 6 3s3-3 6-3 3 3 6 3M3 15c3 0 3 3 6 3s3-3 6-3 3 3 6 3',
  }
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[k]} /></svg>
}

export function SoundsCard() {
  const s = useSound()
  const [minutes, setMinutes] = useState<number | null>(30)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!s.key) return
    const h = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(h)
  }, [s.key])
  const stop = () => stopSound()
  const left = s.until ? Math.max(0, s.until - now) : null
  return (
    <Card title="Suoni per dormire e concentrarsi">
      <div className="grid grid-cols-2 gap-2">
        {SOUNDS.map((x) => {
          const on = s.key === x.key
          return (
            <button key={x.key} onClick={() => { if (on) stop(); else void playSound(x.key, minutes) }} aria-pressed={on}
              className="flex items-center gap-2.5 rounded-[16px] p-3 text-left transition active:scale-[.97]"
              style={on ? { background: XHEX, color: 'var(--on-accent)' } : { background: 'color-mix(in srgb, #3d4f9a 10%, transparent)' }}>
              <span className={on ? 'animate-pulse' : ''} style={{ color: on ? '#fff' : XHEX }}><Wave k={x.key} /></span>
              <span className="min-w-0"><span className="block text-[14.5px] font-semibold">{x.label}</span><span className={`block truncate text-[12px] ${on ? 'text-on-accent-soft' : 'text-muted'}`}>{x.hint}</span></span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">Spegni dopo</span>
        {TIMERS.map(([m, l]) => <Chip key={l} active={minutes === m} color={XHEX} onClick={() => { setMinutes(m); if (s.key) setTimer(m) }}>{l}</Chip>)}
      </div>
      {s.key && (
        <div className="mt-3 flex items-center gap-3 rounded-[16px] bg-field px-3 py-2.5">
          <span className="text-sm font-semibold">{SOUNDS.find((x) => x.key === s.key)?.label}{s.loading ? ' · preparo…' : ''}</span>
          <span className="num text-sm text-muted">{left != null ? `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, '0')}` : 'senza fine'}</span>
          <input type="range" min={0.05} max={1} step={0.05} value={s.volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" className="min-w-0 flex-1" style={{ accentColor: XHEX }} />
          <button onClick={stop} className="rounded-full px-3 py-1.5 text-sm font-semibold text-on-accent" style={{ background: XHEX }}>Stop</button>
        </div>
      )}
      <p className="mt-2 text-xs text-muted">Creati sul telefono, senza internet: gocce, onde e scoppiettii veri e propri, non rumore filtrato. Alla fine del timer si abbassano piano in 30 secondi.</p>
    </Card>
  )
}
