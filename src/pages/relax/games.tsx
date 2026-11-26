import { useEffect, useRef, useState } from 'react'
import { buzz, chime, pop, randomNote } from '../../lib/sound'

type Opts = { sound: boolean; haptics: boolean }

/** Canvas sized to its box with device pixel ratio; returns ctx getter. */
function useCanvas(draw?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null)
  const size = useRef({ w: 0, h: 0 })
  useEffect(() => {
    const c = ref.current!
    const fit = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      c.width = r.width * dpr
      c.height = r.height * dpr
      const ctx = c.getContext('2d')!
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      size.current = { w: r.width, h: r.height }
      draw?.(ctx, r.width, r.height)
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { ref, size, ctx: () => ref.current!.getContext('2d')! }
}

const pointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}

// ---------------------------------------------------------------- bubble wrap

export function Bolle({ sound, haptics }: Opts) {
  const COLS = 6
  const ROWS = 9
  const [popped, setPopped] = useState<Set<number>>(new Set())
  const [sheets, setSheets] = useState(0)
  useEffect(() => {
    if (popped.size === COLS * ROWS) {
      const t = setTimeout(() => { setPopped(new Set()); setSheets((s) => s + 1) }, 900)
      return () => clearTimeout(t)
    }
  }, [popped])
  return (
    <div className="flex h-full flex-col items-center justify-center px-4" style={{ background: '#e8eefc' }}>
      <div className="grid w-full max-w-sm gap-2" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
        {Array.from({ length: COLS * ROWS }, (_, i) => {
          const p = popped.has(i)
          return (
            <button
              key={`${sheets}-${i}`}
              aria-label="Bolla"
              onPointerDown={() => {
                if (p) return
                setPopped((s) => new Set(s).add(i))
                if (sound) pop()
                if (haptics) buzz(15)
              }}
              className="aspect-square rounded-full transition duration-150"
              style={p
                ? { background: 'rgba(255,255,255,.35)', transform: 'scale(.82)', boxShadow: 'inset 0 1px 2px rgba(60,80,140,.25)' }
                : { background: 'radial-gradient(circle at 35% 30%, #fff 0 18%, #f4f7ff 30%, #d6e0fa 100%)', boxShadow: '0 2px 4px rgba(60,80,140,.18), inset 0 -2px 4px rgba(60,80,140,.12)' }}
            />
          )
        })}
      </div>
      <p className="mt-6 text-sm text-[#5b6a9a]">{popped.size} di {COLS * ROWS}{sheets ? ` · ${sheets} ${sheets === 1 ? 'foglio finito' : 'fogli finiti'}` : ''}</p>
    </div>
  )
}

// ---------------------------------------------------------------- zen garden

const SAND = '#ebdfc7'
function drawSand(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = SAND
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < (w * h) / 60; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? 'rgba(160,130,90,.08)' : 'rgba(255,255,255,.18)'
    ctx.fillRect(Math.random() * w, Math.random() * h, 1, 1)
  }
}
function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save()
  ctx.fillStyle = 'rgba(120,100,70,.18)'
  ctx.beginPath()
  ctx.ellipse(x + 3, y + 5, r * 1.15, r * 0.8, 0, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.1)
  g.addColorStop(0, '#b9b4aa')
  g.addColorStop(1, '#7f7a72')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(x, y, r * 1.1, r * 0.78, -0.3, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

export function Zen({ haptics }: Opts) {
  const last = useRef<{ x: number; y: number } | null>(null)
  const { ref, size, ctx } = useCanvas((c, w, h) => {
    drawSand(c, w, h)
    drawStone(c, w * 0.7, h * 0.35, 26)
    drawStone(c, w * 0.28, h * 0.68, 18)
  })
  const rake = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const c = ctx()
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    c.lineCap = 'round'
    for (let k = -2; k <= 2; k++) {
      const o = k * 7
      c.strokeStyle = 'rgba(150,118,78,.30)'
      c.lineWidth = 2.6
      c.beginPath()
      c.moveTo(a.x + nx * o, a.y + ny * o)
      c.lineTo(b.x + nx * o, b.y + ny * o)
      c.stroke()
      c.strokeStyle = 'rgba(255,255,255,.45)'
      c.lineWidth = 1.1
      c.beginPath()
      c.moveTo(a.x + nx * (o + 2), a.y + ny * (o + 2))
      c.lineTo(b.x + nx * (o + 2), b.y + ny * (o + 2))
      c.stroke()
    }
  }
  return (
    <div className="relative h-full">
      <canvas
        ref={ref}
        className="h-full w-full touch-none"
        onPointerDown={(e) => { last.current = pointer(e); e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => {
          if (!last.current) return
          const p = pointer(e)
          if (Math.hypot(p.x - last.current.x, p.y - last.current.y) < 3) return
          rake(last.current, p)
          last.current = p
        }}
        onPointerUp={() => (last.current = null)}
      />
      <div className="absolute inset-x-0 bottom-6 flex justify-center gap-2">
        <button className="rounded-full bg-white/85 px-4 py-2 text-sm font-semibold text-[#6b5a3e] shadow" onClick={() => { const { w, h } = size.current; drawStone(ctx(), 40 + Math.random() * (w - 80), 60 + Math.random() * (h - 200), 14 + Math.random() * 14); if (haptics) buzz(10) }}>Aggiungi un sasso</button>
        <button className="rounded-full bg-white/85 px-4 py-2 text-sm font-semibold text-[#6b5a3e] shadow" onClick={() => { const { w, h } = size.current; drawSand(ctx(), w, h) }}>Liscia la sabbia</button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- fireflies

interface Fly { x: number; y: number; vx: number; vy: number; r: number; t: number; burst: number }

export function Lucciole({ sound, haptics }: Opts) {
  const flies = useRef<Fly[]>([])
  const [touched, setTouched] = useState(0)
  const spawn = (w: number, h: number): Fly => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25, r: 2 + Math.random() * 2.5, t: Math.random() * 6, burst: 0 })
  const { ref, size, ctx } = useCanvas((_c, w, h) => {
    if (!flies.current.length) flies.current = Array.from({ length: 18 }, () => spawn(w, h))
  })
  useEffect(() => {
    let raf = 0
    const loop = () => {
      const c = ctx()
      const { w, h } = size.current
      c.fillStyle = '#161d44'
      c.fillRect(0, 0, w, h)
      for (const f of flies.current) {
        f.t += 0.02
        f.vx += (Math.random() - 0.5) * 0.02
        f.vy += (Math.random() - 0.5) * 0.02
        f.vx = Math.max(-0.35, Math.min(0.35, f.vx))
        f.vy = Math.max(-0.35, Math.min(0.35, f.vy))
        f.x = (f.x + f.vx + w) % w
        f.y = (f.y + f.vy + h) % h
        const glow = 0.45 + 0.35 * Math.sin(f.t * 1.7) + f.burst
        const R = f.r * (5 + f.burst * 10)
        const g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, R)
        g.addColorStop(0, `rgba(251,238,163,${Math.min(1, glow)})`)
        g.addColorStop(0.25, `rgba(246,226,122,${0.35 * glow})`)
        g.addColorStop(1, 'rgba(246,226,122,0)')
        c.fillStyle = g
        c.beginPath()
        c.arc(f.x, f.y, R, 0, Math.PI * 2)
        c.fill()
        if (f.burst > 0) {
          f.burst -= 0.012
          if (f.burst <= 0) Object.assign(f, spawn(w, h), { burst: 0 })
        }
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <div className="relative h-full">
      <canvas
        ref={ref}
        className="h-full w-full touch-none"
        onPointerDown={(e) => {
          const p = pointer(e)
          const near = flies.current.filter((f) => f.burst <= 0).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]
          if (near && Math.hypot(near.x - p.x, near.y - p.y) < 60) {
            near.burst = 1
            setTouched((n) => n + 1)
            if (sound) chime(randomNote(), 0.1, 2.4)
            if (haptics) buzz(8)
          }
        }}
      />
      <p className="pointer-events-none absolute inset-x-0 bottom-8 text-center text-sm text-white/55">{touched ? `${touched} lucciole` : 'Tocca una lucciola'}</p>
    </div>
  )
}

// ---------------------------------------------------------------- mandala

export function Mandala({ haptics }: Opts) {
  const last = useRef<{ x: number; y: number } | null>(null)
  const hue = useRef(300)
  const { ref, size, ctx } = useCanvas((c, w, h) => { c.fillStyle = '#fbf7fc'; c.fillRect(0, 0, w, h) })
  const N = 8
  const stroke = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const c = ctx()
    const { w, h } = size.current
    const cx = w / 2
    const cy = h / 2 - 20
    hue.current = (hue.current + 0.4) % 360
    c.strokeStyle = `hsla(${hue.current}, 55%, 52%, .75)`
    c.lineWidth = 2
    c.lineCap = 'round'
    for (let i = 0; i < N; i++) {
      for (const mirror of [1, -1]) {
        c.save()
        c.translate(cx, cy)
        c.rotate((i * 2 * Math.PI) / N)
        c.scale(mirror, 1)
        c.beginPath()
        c.moveTo(a.x - cx, a.y - cy)
        c.lineTo(b.x - cx, b.y - cy)
        c.stroke()
        c.restore()
      }
    }
  }
  return (
    <div className="relative h-full">
      <canvas
        ref={ref}
        className="h-full w-full touch-none"
        onPointerDown={(e) => { last.current = pointer(e); e.currentTarget.setPointerCapture(e.pointerId); if (haptics) buzz(5) }}
        onPointerMove={(e) => {
          if (!last.current) return
          const p = pointer(e)
          if (Math.hypot(p.x - last.current.x, p.y - last.current.y) < 2) return
          stroke(last.current, p)
          last.current = p
        }}
        onPointerUp={() => (last.current = null)}
      />
      <div className="absolute inset-x-0 bottom-6 flex justify-center">
        <button className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#8a3c6d] shadow" onClick={() => { const { w, h } = size.current; const c = ctx(); c.fillStyle = '#fbf7fc'; c.fillRect(0, 0, w, h) }}>Ricomincia</button>
      </div>
    </div>
  )
}
