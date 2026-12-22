// Relax → Suoni: rain, waves, fire, pink/brown noise with a sleep timer.
import { useEffect, useState } from 'react'
import { CREDITS, SOUNDS, playSound, setTimer, setVolume, stopSound, useSound, type SoundKey } from '../../relax/sounds'
import { Card, Chip } from '../../ui'

const XHEX = 'var(--color-relax)'
const TIMERS: [number | null, string][] = [[15, '15 min'], [30, '30 min'], [60, '1 ora'], [null, 'Sempre']]

const ICONS: Record<SoundKey, string> = {
  pioggia: 'M7 15l-1 3M12 15l-1 3M17 15l-1 3M7 13a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.3 3.3 0 0 1 17 13z',
  temporale: 'M7 13a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.3 3.3 0 0 1 17 13zM12 14l-2 4h3l-2 4',
  onde: 'M2 12c3-4 5-4 8 0s5 4 8 0 3-4 4-2M2 17c3-4 5-4 8 0s5 4 8 0 3-4 4-2',
  ruscello: 'M3 8c3 0 3 3 6 3s3-3 6-3 3 3 6 3M3 15c3 0 3 3 6 3s3-3 6-3 3 3 6 3',
  camino: 'M12 21c-4 0-6-3-6-6 0-4 4-5 4-9 3 2 4 4 4 6 1-1 1-2 1-3 2 2 3 4 3 6 0 3-2 6-6 6z',
  grilli: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
  vento: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
  uccelli: 'M4 12c3-3 6-3 8 0 2-3 5-3 8 0M8 18c2-2 4-2 4 0 0-2 2-2 4 0',
  caffe: 'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3',
  rosa: 'M2 12h2l2-5 2 9 2-7 2 6 2-8 2 7 2-4 2 2h2',
  marrone: 'M2 13c2-2 4-2 6 0s4 2 6 0 4-2 6 0 2 1 2 1',
}
function Wave({ k }: { k: SoundKey }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[k]} /></svg>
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
      {(['dormire', 'concentrarsi'] as const).map((g) => (
        <div key={g} className="mb-3">
          <div className="mb-1.5 text-xs font-semibold text-muted">{g === 'dormire' ? 'Per dormire e rilassarsi' : 'Per concentrarsi'}</div>
          <div className="grid grid-cols-2 gap-2">
            {SOUNDS.filter((x) => x.group === g).map((x) => {
              const on = s.key === x.key
              return (
                <button key={x.key} onClick={() => { if (on) stop(); else void playSound(x.key, minutes) }} aria-pressed={on}
                  className="flex items-center gap-2.5 rounded-[16px] p-3 text-left transition active:scale-[.97]"
                  style={on ? { background: XHEX, color: 'var(--on-accent)' } : { background: 'color-mix(in srgb, var(--color-relax) 10%, transparent)' }}>
                  <span className={on && !s.loading ? 'animate-pulse' : ''} style={{ color: on ? 'var(--on-accent)' : XHEX }}><Wave k={x.key} /></span>
                  <span className="min-w-0"><span className="block text-[14.5px] font-semibold">{x.label}</span><span className={`block truncate text-[12px] ${on ? 'text-on-accent-soft' : 'text-muted'}`}>{x.hint}</span></span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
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
      {s.error && <p className="mt-2 text-sm" style={{ color: 'var(--color-bad)' }}>{s.error}</p>}
      <p className="mt-2 text-xs text-muted">Registrazioni vere, già nell'app: funzionano anche senza internet. Alla fine del timer si abbassano piano in 30 secondi.</p>
      <details className="mt-1.5 text-xs text-muted">
        <summary className="cursor-pointer font-semibold">Crediti dei suoni</summary>
        <ul className="mt-1.5 space-y-1">
          {CREDITS.map((c) => (
            <li key={c.key}>{SOUNDS.find((x) => x.key === c.key)?.label}: “{c.title}” di {c.author} · <a className="underline" href={c.url} target="_blank" rel="noreferrer">{c.license}</a></li>
          ))}
          <li>Raccolti dal progetto Blanket (github.com/rafaelmardojai/blanket). Rumore rosa e marrone: creati dall'app.</li>
        </ul>
      </details>
    </Card>
  )
}
