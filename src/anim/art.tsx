// Exercise illustrations: 2–3 drawn positions shown one after the other with a soft crossfade.
// Drawings from Everkinetic and Workout Guide (Bryl Lim), CC BY-SA 4.0 — recoloured and cropped
// (scripts/build_exercise_art.py). Credits in Impostazioni.
import { useEffect, useState } from 'react'
import ART from './art.json'

type Art = { n: number; src: 'ek' | 'wg'; ref: string }
const ARTS = ART as Record<string, Art>

export const hasArt = (key: string | undefined) => !!key && key in ARTS
export const artCredit = (key: string) => {
  const a = ARTS[key]
  if (!a) return ''
  return a.src === 'ek' ? 'Disegno: Everkinetic, CC BY-SA 4.0' : 'Disegno: Workout Guide di Bryl Lim (da Everkinetic), CC BY-SA 4.0'
}
export const ART_CREDITS = [
  { name: 'Everkinetic', url: 'https://github.com/everkinetic/data' },
  { name: 'Workout Guide di Bryl Lim', url: 'https://github.com/bryllim/workout-guide' },
]

const url = (key: string) => `./exercises/${key}.webp`

/** Frame order: forth and back for three frames (1 2 3 2), alternating for two. */
const sequence = (n: number) => (n <= 2 ? Array.from({ length: n }, (_, i) => i) : [...Array.from({ length: n }, (_, i) => i), ...Array.from({ length: n - 2 }, (_, i) => n - 2 - i)])

function Frame({ k, i, n, on, fade }: { k: string; i: number; n: number; on: boolean; fade: number }) {
  return (
    <div
      aria-hidden
      className="absolute inset-0"
      style={{
        backgroundImage: `url(${url(k)})`,
        backgroundSize: `${n * 100}% 100%`,
        backgroundPosition: n > 1 ? `${(i / (n - 1)) * 100}% 0` : '0 0',
        backgroundRepeat: 'no-repeat',
        opacity: on ? 1 : 0,
        transition: `opacity ${fade}ms ease-in-out`,
      }}
    />
  )
}

/** Illustration that shows the movement. `still` shows one position (lists). `mirror` for the other side. */
export function ExerciseArt({ k, size = 260, mirror = false, playing = true, still, className = '', label }: {
  k: string; size?: number | string; mirror?: boolean; playing?: boolean; still?: number; className?: string; label?: string
}) {
  const a = ARTS[k]
  const seq = a ? sequence(a.n) : [0]
  const [step, setStep] = useState(0)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (!a || still != null || !playing || a.n < 2) return
    const t = window.setInterval(() => setStep((s) => (s + 1) % seq.length), reduce ? 2200 : 1300)
    return () => clearInterval(t)
  }, [k, playing, still, a?.n]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return null
  const cur = still != null ? Math.min(still, a.n - 1) : seq[step % seq.length]
  const dim = typeof size === 'number' ? `${size}px` : size
  return (
    <div role="img" aria-label={label ?? 'Illustrazione dell’esercizio'} className={`relative ${className}`} style={{ width: dim, height: typeof size === 'number' ? dim : undefined, aspectRatio: '1 / 1', transform: mirror ? 'scaleX(-1)' : undefined }}>
      {Array.from({ length: a.n }, (_, i) => <Frame key={i} k={k} i={i} n={a.n} on={i === cur} fade={reduce ? 0 : 480} />)}
    </div>
  )
}
