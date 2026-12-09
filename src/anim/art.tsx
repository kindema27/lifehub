// Exercise illustrations. Every exercise has 2–3 drawn positions; where the motion could be followed,
// in-between frames were generated so the figure moves (scripts/build_exercise_art.py). Lines have the
// same thickness in every frame. Drawings from Everkinetic and Workout Guide (Bryl Lim), CC BY-SA 4.0 —
// aligned, redrawn with a uniform line and cropped. Credits in Impostazioni.
import { useEffect, useRef, useState } from 'react'
import ART from './art.json'

type Art = { n: number; keys: number[]; smooth: boolean[]; src: 'ek' | 'wg'; ref: string }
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

interface Step { frame: number; ms: number; fade: number }

/** Forth and back through the frames: a pause on each position, in-betweens at film speed, a short
 *  crossfade where two positions follow each other without in-betweens. */
export function timeline(a: Art): Step[] {
  const forward = Array.from({ length: a.n }, (_, i) => i)
  const order = [...forward, ...forward.slice(1, -1).reverse()]
  const isKey = new Set(a.keys)
  const ends = new Set([a.keys[0], a.keys[a.keys.length - 1]])
  return order.map((frame, i) => {
    const prev = order[(i - 1 + order.length) % order.length]
    const fromKeyToKey = isKey.has(frame) && isKey.has(prev)
    const ms = isKey.has(frame) ? (ends.has(frame) ? 700 : 380) : 65
    return { frame, ms: fromKeyToKey ? ms + 160 : ms, fade: fromKeyToKey ? 160 : 0 }
  })
}

/** Illustration that shows the movement. `still` shows one frame (lists). `mirror` for the other side. */
export function ExerciseArt({ k, size = 260, mirror = false, playing = true, still, className = '', label }: {
  k: string; size?: number | string; mirror?: boolean; playing?: boolean; still?: number; className?: string; label?: string
}) {
  const a = ARTS[k]
  const [i, setI] = useState(0)
  const steps = useRef<Step[]>([])
  steps.current = a ? timeline(a) : []
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => { setI(0) }, [k])
  useEffect(() => {
    if (!a || still != null || !playing || a.n < 2) return
    const s = steps.current
    const cur = s[i % s.length]
    // reduced motion: only the drawn positions, slowly
    const wait = reduce ? (a.keys.includes(cur.frame) ? 1800 : 0) : cur.ms
    const t = window.setTimeout(() => setI((x) => (x + 1) % s.length), wait)
    return () => clearTimeout(t)
  }, [i, k, playing, still, reduce]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return null
  const step = steps.current[i % steps.current.length]
  const cur = still != null ? a.keys[Math.min(still, a.keys.length - 1)] : step.frame
  const fade = still != null || reduce ? 0 : step.fade
  const dim = typeof size === 'number' ? `${size}px` : size
  return (
    <div role="img" aria-label={label ?? 'Illustrazione dell’esercizio'} className={`relative ${className}`} style={{ width: dim, height: typeof size === 'number' ? dim : undefined, aspectRatio: '1 / 1', transform: mirror ? 'scaleX(-1)' : undefined }}>
      {Array.from({ length: a.n }, (_, f) => (
        <div
          key={f}
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${url(k)})`,
            backgroundSize: `${a.n * 100}% 100%`,
            backgroundPosition: a.n > 1 ? `${(f / (a.n - 1)) * 100}% 0` : '0 0',
            backgroundRepeat: 'no-repeat',
            opacity: f === cur ? 1 : 0,
            transition: fade ? `opacity ${fade}ms ease-in-out` : 'none',
          }}
        />
      ))}
    </div>
  )
}
