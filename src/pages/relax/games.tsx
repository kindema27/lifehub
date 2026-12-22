// Relaxing games, drawn by hand on canvas. Inspired by calm apps and sites:
// Zen Koi (koi pond), Weave Silk (symmetric light threads), I Love Hue (colour
// gradients to tidy up) and lantern festivals (lanterns over still water).
import { useEffect, useRef, useState } from 'react'
import { buzz, chime, randomNote } from '../../lib/sound'
import { isFixed, levelFor, misplaced, shuffle, solved, swap, tileColors } from '../../relax/hue'
import { setSetting, useSetting } from '../../settings'

type Opts = { sound: boolean; haptics: boolean }
type Ctx = CanvasRenderingContext2D

/** Full-size canvas with DPR scaling and a requestAnimationFrame loop. */
function useStage(frame: (ctx: Ctx, w: number, h: number, t: number) => void, init?: (ctx: Ctx, w: number, h: number) => void) {
  const ref = useRef<HTMLCanvasElement>(null)
  const size = useRef({ w: 0, h: 0 })
  const f = useRef(frame)
  f.current = frame
  useEffect(() => {
    const c = ref.current!
    const ctx = c.getContext('2d')!
    const fit = () => {
      const r = c.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      c.width = Math.round(r.width * dpr)
      c.height = Math.round(r.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      size.current = { w: r.width, h: r.height }
      init?.(ctx, r.width, r.height)
    }
    fit()
    let raf = 0
    const t0 = performance.now()
    const loop = (now: number) => {
      f.current(ctx, size.current.w, size.current.h, (now - t0) / 1000)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    window.addEventListener('resize', fit)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return { ref, size }
}

const at = (e: React.PointerEvent<HTMLElement>) => {
  const r = e.currentTarget.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}

function Hint({ text, dark = true }: { text: string; dark?: boolean }) {
  const [show, setShow] = useState(true)
  useEffect(() => { const id = setTimeout(() => setShow(false), 4500); return () => clearTimeout(id) }, [])
  return (
    <div className="pointer-events-none absolute inset-x-0 flex justify-center transition-opacity duration-1000" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)', opacity: show ? 1 : 0 }}>
      <span className="rounded-full px-4 py-2 text-[14px] font-medium backdrop-blur-md" style={{ background: dark ? 'rgba(255,255,255,.14)' : 'rgba(21,24,30,.08)', color: dark ? '#fff' : 'var(--color-ink)' }}>{text}</span>
    </div>
  )
}

const rand = (a: number, b: number) => a + Math.random() * (b - a)

// =============================================================== Stagno di koi

interface P { x: number; y: number }
interface Koi { pts: P[]; ang: number; speed: number; target: P; base: string; spots: { i: number; side: number; r: number; c: string }[]; size: number; phase: number }

const KOI_STYLES = [
  { base: '#f8f2ea', spot: ['#e3502a', '#e3502a'] }, // kohaku
  { base: '#f3b23f', spot: ['#fbd87a'] }, // ogon
  { base: '#f8f2ea', spot: ['#1f2328', '#e3502a'] }, // showa
  { base: '#ef7a30', spot: ['#fbe7d0'] }, // orange
  { base: '#f8f2ea', spot: [] as string[] }, // tancho (red cap)
]
const PROFILE = [0.62, 0.9, 1, 0.98, 0.9, 0.78, 0.62, 0.46, 0.32, 0.2]

function makeKoi(w: number, h: number, k: number): Koi {
  const st = KOI_STYLES[k % KOI_STYLES.length]
  const size = rand(7, 9.5)
  const x = rand(60, w - 60), y = rand(80, h - 80), ang = rand(0, Math.PI * 2)
  const pts = PROFILE.map((_, i) => ({ x: x - Math.cos(ang) * i * size, y: y - Math.sin(ang) * i * size }))
  const spots = k % KOI_STYLES.length === 4
    ? [{ i: 1, side: 0, r: 0.75, c: '#e3502a' }]
    : Array.from({ length: st.spot.length ? 5 : 0 }, () => ({ i: Math.floor(rand(1, 8)), side: rand(-0.6, 0.6), r: rand(0.5, 0.95), c: st.spot[Math.floor(Math.random() * st.spot.length)] }))
  return { pts, ang, speed: rand(0.55, 0.8), target: { x: rand(60, w - 60), y: rand(80, h - 80) }, base: st.base, spots, size, phase: rand(0, 6) }
}

function koiOutline(ctx: Ctx, k: Koi, t: number) {
  const L: P[] = [], R: P[] = []
  for (let i = 0; i < k.pts.length; i++) {
    const a = k.pts[Math.max(0, i - 1)], b = k.pts[Math.min(k.pts.length - 1, i + 1)]
    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1
    const nx = -dy / d, ny = dx / d
    const w = k.size * PROFILE[i] * (1 + 0.04 * Math.sin(t * 4 + i))
    L.push({ x: k.pts[i].x + nx * w, y: k.pts[i].y + ny * w })
    R.push({ x: k.pts[i].x - nx * w, y: k.pts[i].y - ny * w })
  }
  const h = k.pts[0], n = k.pts[1]
  const dx = h.x - n.x, dy = h.y - n.y, d = Math.hypot(dx, dy) || 1
  const tip = { x: h.x + (dx / d) * k.size * 0.9, y: h.y + (dy / d) * k.size * 0.9 }
  ctx.beginPath()
  ctx.moveTo(tip.x, tip.y)
  ctx.quadraticCurveTo(L[0].x + (dx / d) * k.size * 0.5, L[0].y + (dy / d) * k.size * 0.5, L[0].x, L[0].y)
  for (let i = 1; i < L.length; i++) ctx.quadraticCurveTo(L[i - 1].x, L[i - 1].y, (L[i - 1].x + L[i].x) / 2, (L[i - 1].y + L[i].y) / 2)
  ctx.lineTo(k.pts[k.pts.length - 1].x, k.pts[k.pts.length - 1].y)
  for (let i = R.length - 1; i > 0; i--) ctx.quadraticCurveTo(R[i].x, R[i].y, (R[i - 1].x + R[i].x) / 2, (R[i - 1].y + R[i].y) / 2)
  ctx.lineTo(R[0].x, R[0].y)
  ctx.quadraticCurveTo(R[0].x + (dx / d) * k.size * 0.5, R[0].y + (dy / d) * k.size * 0.5, tip.x, tip.y)
  ctx.closePath()
  return { L, R }
}

function drawKoi(ctx: Ctx, k: Koi, t: number) {
  const n = k.pts.length
  const segAng = (i: number) => Math.atan2(k.pts[i].y - k.pts[i + 1].y, k.pts[i].x - k.pts[i + 1].x)
  // shadow on the pond floor
  ctx.save()
  ctx.translate(9, 12)
  ctx.fillStyle = 'rgba(3,30,36,.28)'
  koiOutline(ctx, k, t)
  ctx.fill()
  ctx.restore()
  // pectoral fins
  const fa = segAng(2), sway = Math.sin(t * 3 + k.phase) * 0.35
  for (const s of [1, -1]) {
    ctx.save()
    ctx.translate(k.pts[2].x, k.pts[2].y)
    ctx.rotate(fa + s * (2.2 + sway))
    ctx.fillStyle = k.base === '#ef7a30' ? 'rgba(255,190,140,.55)' : 'rgba(255,245,235,.55)'
    ctx.beginPath()
    ctx.ellipse(k.size * 1.3, 0, k.size * 1.35, k.size * 0.55, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  // tail fan
  const ta = segAng(n - 2) + Math.sin(t * 4.5 + k.phase) * 0.45
  const tp = k.pts[n - 1]
  ctx.save()
  ctx.translate(tp.x, tp.y)
  ctx.rotate(ta + Math.PI)
  ctx.fillStyle = k.base === '#f3b23f' ? 'rgba(250,210,120,.6)' : 'rgba(255,240,228,.55)'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(k.size * 1.6, -k.size * 1.9, k.size * 3, -k.size * 1.4)
  ctx.quadraticCurveTo(k.size * 2.2, 0, k.size * 3, k.size * 1.4)
  ctx.quadraticCurveTo(k.size * 1.6, k.size * 1.9, 0, 0)
  ctx.fill()
  ctx.restore()
  // body
  const body = koiOutline(ctx, k, t)
  const g = ctx.createLinearGradient(body.L[3].x, body.L[3].y, body.R[3].x, body.R[3].y)
  g.addColorStop(0, 'rgba(255,255,255,.22)')
  g.addColorStop(0.45, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(0,0,0,.2)')
  ctx.fillStyle = k.base
  ctx.fill()
  ctx.save()
  ctx.clip()
  for (const s of k.spots) {
    const p = k.pts[s.i], q = k.pts[Math.min(n - 1, s.i + 1)]
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1
    ctx.fillStyle = s.c
    ctx.beginPath()
    ctx.ellipse(p.x + (-dy / d) * s.side * k.size, p.y + (dx / d) * s.side * k.size, k.size * s.r * 1.3, k.size * s.r, Math.atan2(dy, dx), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = g
  ctx.fillRect(-9999, -9999, 1e5, 1e5)
  ctx.restore()
  // spine sheen
  ctx.strokeStyle = 'rgba(255,255,255,.28)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(k.pts[1].x, k.pts[1].y)
  for (let i = 2; i < n - 3; i++) ctx.lineTo(k.pts[i].x, k.pts[i].y)
  ctx.stroke()
}

function stepKoi(k: Koi, w: number, h: number, food: P[]) {
  let tgt = k.target
  let best = 300
  for (const f of food) { const d = Math.hypot(f.x - k.pts[0].x, f.y - k.pts[0].y); if (d < best) { best = d; tgt = f } }
  const chasing = tgt !== k.target
  const desired = Math.atan2(tgt.y - k.pts[0].y, tgt.x - k.pts[0].x)
  let diff = desired - k.ang
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  k.ang += Math.max(-0.045, Math.min(0.045, diff)) * (chasing ? 1.4 : 1)
  const sp = k.speed * (chasing ? 1.9 : 1)
  k.pts[0].x += Math.cos(k.ang) * sp
  k.pts[0].y += Math.sin(k.ang) * sp
  for (let i = 1; i < k.pts.length; i++) {
    const a = k.pts[i - 1], b = k.pts[i]
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1
    b.x = a.x + (dx / d) * k.size
    b.y = a.y + (dy / d) * k.size
  }
  if (!chasing && Math.hypot(k.target.x - k.pts[0].x, k.target.y - k.pts[0].y) < 30) k.target = { x: rand(50, w - 50), y: rand(70, h - 70) }
}

interface Pad { x: number; y: number; r: number; rot: number; flower: boolean; ph: number }

function drawPad(ctx: Ctx, p: Pad, t: number) {
  const x = p.x + Math.sin(t * 0.3 + p.ph) * 2, y = p.y + Math.cos(t * 0.25 + p.ph) * 2, rot = p.rot + Math.sin(t * 0.2 + p.ph) * 0.05
  const shape = (ox: number, oy: number) => {
    ctx.beginPath()
    ctx.moveTo(x + ox, y + oy)
    ctx.arc(x + ox, y + oy, p.r, rot + 0.28, rot - 0.28 + Math.PI * 2)
    ctx.closePath()
  }
  ctx.fillStyle = 'rgba(3,30,36,.3)'
  shape(7, 9)
  ctx.fill()
  const g = ctx.createRadialGradient(x - p.r * 0.3, y - p.r * 0.3, 2, x, y, p.r)
  g.addColorStop(0, '#79b169')
  g.addColorStop(1, '#3d7a49')
  ctx.fillStyle = g
  shape(0, 0)
  ctx.fill()
  ctx.strokeStyle = 'rgba(220,255,200,.18)'
  ctx.lineWidth = 1
  for (let i = 1; i < 9; i++) {
    const a = rot + 0.28 + (i / 9) * (Math.PI * 2 - 0.56)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(a) * p.r * 0.9, y + Math.sin(a) * p.r * 0.9)
    ctx.stroke()
  }
  if (p.flower) {
    const fx = x + Math.cos(rot + Math.PI) * p.r * 0.25, fy = y + Math.sin(rot + Math.PI) * p.r * 0.25
    for (const [n, len, col, off] of [[8, 15, '#f4a9bf', 0], [6, 10, '#fbd3de', 0.4]] as const) {
      for (let i = 0; i < n; i++) {
        ctx.save()
        ctx.translate(fx, fy)
        ctx.rotate((i / n) * Math.PI * 2 + off + t * 0.03)
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.ellipse(len * 0.55, 0, len * 0.6, len * 0.26, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    }
    ctx.fillStyle = '#f7d36b'
    ctx.beginPath()
    ctx.arc(fx, fy, 3.5, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function Koi({ sound, haptics }: Opts) {
  const world = useRef<{ koi: Koi[]; pads: Pad[]; ripples: { x: number; y: number; r: number; life: number }[]; food: (P & { life: number })[]; bg: HTMLCanvasElement | null; fed: number }>({ koi: [], pads: [], ripples: [], food: [], bg: null, fed: 0 })
  const [fed, setFed] = useState(0)
  const { ref } = useStage(
    (ctx, w, h, t) => {
      const W = world.current
      if (W.bg) ctx.drawImage(W.bg, 0, 0, w, h)
      // drifting light on the water
      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 5; i++) {
        const cx = w * (0.5 + 0.42 * Math.sin(t * 0.05 + i * 1.7)), cy = h * (0.5 + 0.42 * Math.cos(t * 0.04 + i * 2.3)), r = Math.max(w, h) * 0.35
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r)
        g.addColorStop(0, 'rgba(160,255,235,.07)')
        g.addColorStop(1, 'rgba(160,255,235,0)')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }
      ctx.restore()
      for (const f of W.food) {
        f.life -= 1 / 900
        ctx.fillStyle = `rgba(214,150,80,${Math.max(0, f.life)})`
        ctx.beginPath()
        ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2)
        ctx.fill()
      }
      for (const k of W.koi) {
        stepKoi(k, w, h, W.food)
        const hd = k.pts[0]
        const i = W.food.findIndex((f) => Math.hypot(f.x - hd.x, f.y - hd.y) < k.size * 1.4)
        if (i >= 0) {
          W.ripples.push({ x: W.food[i].x, y: W.food[i].y, r: 2, life: 0.6 })
          W.food.splice(i, 1)
          W.fed++
          if (sound && Math.random() < 0.5) chime(randomNote() / 2, 0.03, 1.2)
        }
        drawKoi(ctx, k, t)
      }
      W.food = W.food.filter((f) => f.life > 0)
      for (const p of W.pads) drawPad(ctx, p, t)
      for (const r of W.ripples) {
        r.r += 0.9
        r.life -= 0.008
        ctx.strokeStyle = `rgba(230,255,250,${Math.max(0, r.life) * 0.45})`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2)
        ctx.stroke()
        if (r.r > 14) {
          ctx.beginPath()
          ctx.arc(r.x, r.y, r.r * 0.62, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      W.ripples = W.ripples.filter((r) => r.life > 0)
      if (Math.floor(t * 2) % 2 === 0 && W.fed !== fed) setFed(W.fed)
    },
    (_ctx, w, h) => {
      const W = world.current
      const bg = document.createElement('canvas')
      bg.width = w * 2
      bg.height = h * 2
      const b = bg.getContext('2d')!
      b.scale(2, 2)
      const g = b.createRadialGradient(w * 0.45, h * 0.4, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.75)
      g.addColorStop(0, '#2f8f8a')
      g.addColorStop(0.6, '#1c6a6d')
      g.addColorStop(1, '#0e4450')
      b.fillStyle = g
      b.fillRect(0, 0, w, h)
      for (let i = 0; i < 70; i++) {
        b.fillStyle = `rgba(${Math.random() < 0.5 ? '10,40,44' : '120,190,175'},${rand(0.04, 0.1)})`
        b.beginPath()
        b.ellipse(rand(0, w), rand(0, h), rand(6, 26), rand(4, 16), rand(0, 3), 0, Math.PI * 2)
        b.fill()
      }
      W.bg = bg
      if (!W.koi.length) {
        W.koi = Array.from({ length: 6 }, (_, k) => makeKoi(w, h, k))
        W.pads = [
          { x: w * 0.18, y: h * 0.2, r: 46, rot: 0.6, flower: true, ph: 0 },
          { x: w * 0.82, y: h * 0.34, r: 36, rot: 2.4, flower: false, ph: 1 },
          { x: w * 0.7, y: h * 0.78, r: 52, rot: 4.1, flower: true, ph: 2 },
          { x: w * 0.12, y: h * 0.66, r: 30, rot: 5.2, flower: false, ph: 3 },
        ]
      }
    },
  )
  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas
        ref={ref}
        className="h-full w-full touch-none"
        onPointerDown={(e) => {
          const p = at(e)
          const W = world.current
          W.ripples.push({ x: p.x, y: p.y, r: 3, life: 1 })
          for (let i = 0; i < 5; i++) W.food.push({ x: p.x + rand(-18, 18), y: p.y + rand(-18, 18), life: 1 })
          if (sound) chime(randomNote(), 0.045, 2.4)
          if (haptics) buzz(6)
        }}
      />
      <div className="pointer-events-none absolute left-5 top-3 text-[13px] font-medium text-white/70">{fed > 0 ? `${fed} bocconi mangiati` : ''}</div>
      <Hint text="Tocca l'acqua per dar da mangiare ai koi" />
    </div>
  )
}

// =============================================================== Seta

const SILK_BG = '#0f1330'
interface Thread { x: number; y: number; vx: number; vy: number; k: number; ph: number }

export function Seta({ sound, haptics }: Opts) {
  const [sym, setSym] = useState(6)
  const [mirror, setMirror] = useState(true)
  const S = useRef({ drawing: false, p: { x: 0, y: 0 }, v: { x: 0, y: 0 }, threads: [] as Thread[], life: 0, hue: rand(180, 320), clear: 0, sym: 6, mirror: true })
  S.current.sym = sym
  S.current.mirror = mirror
  const { ref } = useStage(
    (ctx, w, h, t) => {
      const s = S.current
      if (s.clear > 0) {
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = 'rgba(15,19,48,.18)'
        ctx.fillRect(0, 0, w, h)
        s.clear--
      }
      if (!s.threads.length) return
      if (!s.drawing) {
        s.life -= 0.012
        s.p.x += s.v.x
        s.p.y += s.v.y
        const a = 0.035 * Math.sin(t * 0.7)
        const vx = s.v.x * Math.cos(a) - s.v.y * Math.sin(a), vy = s.v.x * Math.sin(a) + s.v.y * Math.cos(a)
        s.v = { x: vx * 0.97, y: vy * 0.97 }
        if (s.life <= 0) { s.threads = []; return }
      }
      const cx = w / 2, cy = h / 2
      s.hue = (s.hue + 0.15) % 360
      ctx.globalCompositeOperation = 'lighter'
      ctx.lineWidth = 1
      ctx.lineCap = 'round'
      const alpha = 0.11 * (s.drawing ? 1 : Math.max(0, s.life))
      for (const th of s.threads) {
        const spread = 4 + th.k * 2.4
        const tx = s.p.x + Math.cos(th.ph + t * 1.3) * spread, ty = s.p.y + Math.sin(th.ph + t * 1.1) * spread
        const st = 0.018 + th.k * 0.011
        const ox = th.x, oy = th.y
        th.vx = (th.vx + (tx - th.x) * st) * 0.9
        th.vy = (th.vy + (ty - th.y) * st) * 0.9
        th.x += th.vx
        th.y += th.vy
        ctx.strokeStyle = `hsla(${(s.hue + th.k * 6) % 360},85%,62%,${alpha})`
        ctx.beginPath()
        for (let i = 0; i < s.sym; i++) {
          const a = (i / s.sym) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a)
          for (const m of s.mirror ? [1, -1] : [1]) {
            const rx = (x: number, y: number) => cx + (x - cx) * c * m - (y - cy) * sn
            const ry = (x: number, y: number) => cy + (x - cx) * sn * m + (y - cy) * c
            ctx.moveTo(rx(ox, oy), ry(ox, oy))
            ctx.lineTo(rx(th.x, th.y), ry(th.x, th.y))
          }
        }
        ctx.stroke()
      }
    },
    (ctx, w, h) => {
      ctx.fillStyle = SILK_BG
      ctx.fillRect(0, 0, w, h)
    },
  )
  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const p = at(e)
    const s = S.current
    s.drawing = true
    s.p = p
    s.v = { x: 0, y: 0 }
    s.life = 1
    s.hue = (s.hue + rand(30, 90)) % 360
    s.threads = Array.from({ length: 9 }, (_, k) => ({ x: p.x, y: p.y, vx: 0, vy: 0, k, ph: rand(0, 6.3) }))
    if (sound) chime(randomNote(), 0.035, 3)
    if (haptics) buzz(5)
  }
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = S.current
    if (!s.drawing) return
    const p = at(e)
    s.v = { x: (p.x - s.p.x) * 0.5 + s.v.x * 0.5, y: (p.y - s.p.y) * 0.5 + s.v.y * 0.5 }
    s.p = p
  }
  const end = () => { S.current.drawing = false; S.current.life = 1 }
  const btn = 'rounded-full px-4 py-2 text-[13px] font-semibold backdrop-blur-md transition active:scale-95'
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: SILK_BG }}>
      <canvas ref={ref} className="h-full w-full touch-none" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} />
      <div className="absolute inset-x-0 flex justify-center gap-2 px-4" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
        <button className={btn} style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }} onClick={() => setSym((n) => [1, 3, 6, 8, 12][([1, 3, 6, 8, 12].indexOf(n) + 1) % 5])}>Simmetria {sym}</button>
        <button className={btn} style={{ background: mirror ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.12)', color: mirror ? SILK_BG : '#fff' }} onClick={() => setMirror((m) => !m)}>Specchio</button>
        <button className={btn} style={{ background: 'rgba(255,255,255,.12)', color: '#fff' }} onClick={() => { S.current.clear = 40; S.current.threads = [] }}>Ricomincia</button>
      </div>
      <Hint text="Trascina il dito: la seta si intreccia da sola" />
    </div>
  )
}

// =============================================================== Sfumature

export function Sfumature({ sound, haptics }: Opts) {
  const cfg = useSetting('relax')
  const level = cfg.hueLevel ?? 0
  const lv = levelFor(level)
  const colors = tileColors(lv)
  const n = lv.cols * lv.rows
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: n }, (_, i) => i))
  const [phase, setPhase] = useState<'look' | 'play' | 'done'>('look')
  const [sel, setSel] = useState<number | null>(null)
  const [moves, setMoves] = useState(0)

  useEffect(() => {
    setOrder(Array.from({ length: n }, (_, i) => i))
    setPhase('look')
    setMoves(0)
    setSel(null)
    const id = setTimeout(() => { setOrder(shuffle(lv, Date.now() & 0xffff)); setPhase('play') }, 1800)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level])

  const tap = (pos: number) => {
    if (phase !== 'play' || isFixed(lv, pos)) return
    if (haptics) buzz(6)
    if (sel === null) { setSel(pos); return }
    if (sel === pos) { setSel(null); return }
    const next = swap(lv, order, sel, pos)
    setSel(null)
    setMoves((m) => m + 1)
    if (sound) chime(next[pos] === pos ? 528 : 396, 0.04, 1.4)
    setOrder(next)
    if (solved(next)) {
      setPhase('done')
      if (sound) setTimeout(() => { chime(392, 0.08, 2.5); setTimeout(() => chime(523, 0.08, 3), 220); setTimeout(() => chime(659, 0.07, 3.5), 440) }, 250)
      if (haptics) buzz([10, 60, 10])
    }
  }
  const left = misplaced(order)
  const gap = phase === 'done' ? 0 : 4

  return (
    <div className="flex h-full flex-col items-center px-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
      <div className="mb-3 flex w-full max-w-sm items-baseline justify-between text-[14px]">
        <span className="font-semibold">Livello {level + 1}</span>
        <span className="num text-muted">{phase === 'look' ? 'Guarda la sfumatura…' : phase === 'done' ? `Risolto in ${moves} mosse` : `${left} fuori posto · ${moves} mosse`}</span>
      </div>
      <div className="flex min-h-0 w-full flex-1 items-center justify-center">
        <div
          className="grid overflow-hidden transition-all duration-700"
          style={{ gridTemplateColumns: `repeat(${lv.cols}, 1fr)`, gap, aspectRatio: `${lv.cols} / ${lv.rows}`, width: `min(100%, calc((100dvh - 260px) * ${lv.cols / lv.rows}))`, borderRadius: phase === 'done' ? 28 : 18 }}
        >
          {order.map((id, pos) => {
            const fixed = isFixed(lv, pos)
            return (
              <button
                key={pos}
                onClick={() => tap(pos)}
                aria-label={fixed ? 'Tessera fissa' : 'Tessera'}
                className="relative flex items-center justify-center transition-all duration-300"
                style={{
                  background: colors[id],
                  borderRadius: phase === 'done' ? 0 : 8,
                  transform: sel === pos ? 'scale(.82)' : 'none',
                  boxShadow: sel === pos ? '0 0 0 3px #fff, 0 6px 16px rgba(0,0,0,.18)' : 'none',
                  zIndex: sel === pos ? 1 : 0,
                }}
              >
                {fixed && phase !== 'done' && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'rgba(21,24,30,.35)' }} />}
              </button>
            )
          })}
        </div>
      </div>
      <div className="mt-4 h-12 w-full max-w-sm">
        {phase === 'done' ? (
          <button onClick={() => setSetting('relax', { hueLevel: level + 1 })} className="h-12 w-full rounded-full text-[16px] font-semibold" style={{ background: 'var(--color-solid)', color: 'var(--color-on-solid)' }}>Prossima sfumatura</button>
        ) : (
          <p className="text-center text-[13px] text-muted">Tocca due tessere per scambiarle. Quelle col puntino restano ferme.</p>
        )}
      </div>
    </div>
  )
}

// =============================================================== Lanterne

interface Lantern { x: number; y: number; s: number; vy: number; ph: number; hue: number; born: number }

export function Lanterne({ sound, haptics }: Opts) {
  const W = useRef({ lanterns: [] as Lantern[], stars: [] as { x: number; y: number; r: number; ph: number }[], sky: null as HTMLCanvasElement | null, last: 0, count: 0 })
  const [count, setCount] = useState(0)
  const horizon = (h: number) => h * 0.7

  const drawLantern = (ctx: Ctx, L: Lantern, x: number, y: number, s: number, t: number, alpha = 1) => {
    const flick = 0.85 + 0.15 * Math.sin(t * 9 + L.ph) * Math.sin(t * 5.3 + L.ph * 2)
    ctx.save()
    ctx.globalAlpha = alpha
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 56 * s)
    glow.addColorStop(0, `hsla(${L.hue},100%,70%,${0.5 * flick})`)
    glow.addColorStop(1, `hsla(${L.hue},100%,60%,0)`)
    ctx.fillStyle = glow
    ctx.fillRect(x - 56 * s, y - 56 * s, 112 * s, 112 * s)
    const bw = 17 * s, tw = 22 * s, hh = 30 * s
    const g = ctx.createLinearGradient(x, y - hh / 2, x, y + hh / 2)
    g.addColorStop(0, `hsl(${L.hue},95%,${72 + 8 * flick}%)`)
    g.addColorStop(1, `hsl(${L.hue - 12},90%,52%)`)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(x - tw / 2, y - hh / 2)
    ctx.quadraticCurveTo(x, y - hh / 2 - 3 * s, x + tw / 2, y - hh / 2)
    ctx.lineTo(x + bw / 2, y + hh / 2)
    ctx.quadraticCurveTo(x, y + hh / 2 + 2 * s, x - bw / 2, y + hh / 2)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = `rgba(255,250,220,${0.9 * flick})`
    ctx.beginPath()
    ctx.ellipse(x, y + hh / 2 - 2 * s, 3 * s, 2 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const { ref } = useStage(
    (ctx, w, h, t) => {
      const S = W.current
      const hz = horizon(h)
      if (S.sky) ctx.drawImage(S.sky, 0, 0, w, h)
      for (const st of S.stars) {
        ctx.fillStyle = `rgba(255,250,235,${0.35 + 0.4 * Math.sin(t * 1.3 + st.ph) ** 2})`
        ctx.beginPath()
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
        ctx.fill()
      }
      // ambient lanterns far away
      if (t - S.last > 5) {
        S.last = t
        S.lanterns.push({ x: rand(w * 0.1, w * 0.9), y: hz - 4, s: rand(0.35, 0.55), vy: rand(0.12, 0.2), ph: rand(0, 6), hue: rand(26, 40), born: t })
      }
      for (const L of S.lanterns) {
        L.y -= L.vy
        L.s *= 0.9993
      }
      S.lanterns = S.lanterns.filter((L) => L.y > -60)
      const sorted = [...S.lanterns].sort((a, b) => a.s - b.s)
      for (const L of sorted) {
        const x = L.x + Math.sin(t * 0.6 + L.ph) * 10 * L.s
        drawLantern(ctx, L, x, L.y, L.s, t, Math.min(1, (t - L.born) * 1.5))
      }
      // still water with reflections
      const water = ctx.createLinearGradient(0, hz, 0, h)
      water.addColorStop(0, 'rgba(26,26,72,.9)')
      water.addColorStop(1, 'rgba(10,12,40,.98)')
      ctx.fillStyle = water
      ctx.fillRect(0, hz, w, h - hz)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, hz, w, h - hz)
      ctx.clip()
      for (const L of sorted) {
        const d = hz - L.y
        if (d < 0 || d > hz) continue
        const ry = hz + d * 0.55
        if (ry > h + 40) continue
        const x = L.x + Math.sin(t * 0.6 + L.ph) * 10 * L.s + Math.sin(t * 2 + ry * 0.08) * 3
        drawLantern(ctx, L, x, ry, L.s, t, 0.3)
      }
      // moon path
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 14; i++) {
        const y = hz + 8 + i * ((h - hz) / 14)
        const len = 40 - i * 1.5 + Math.sin(t * 1.5 + i) * 8
        ctx.strokeStyle = `rgba(255,236,200,${0.12 - i * 0.006})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(w * 0.74 - len / 2 + Math.sin(t + i) * 6, y)
        ctx.lineTo(w * 0.74 + len / 2 + Math.sin(t + i) * 6, y)
        ctx.stroke()
      }
      ctx.restore()
      // shore line
      ctx.fillStyle = '#121433'
      ctx.beginPath()
      ctx.moveTo(0, hz)
      for (let x = 0; x <= w; x += 20) ctx.lineTo(x, hz - 6 - 10 * Math.sin(x * 0.012) ** 2 - 6 * Math.sin(x * 0.031 + 1) ** 2)
      ctx.lineTo(w, hz)
      ctx.closePath()
      ctx.fill()
      if (S.count !== count) setCount(S.count)
    },
    (_ctx, w, h) => {
      const S = W.current
      const hz = horizon(h)
      const sky = document.createElement('canvas')
      sky.width = w * 2
      sky.height = h * 2
      const b = sky.getContext('2d')!
      b.scale(2, 2)
      const g = b.createLinearGradient(0, 0, 0, hz)
      g.addColorStop(0, '#141a4a')
      g.addColorStop(0.55, '#2e2d6e')
      g.addColorStop(0.85, '#6a4a86')
      g.addColorStop(1, '#c27887')
      b.fillStyle = g
      b.fillRect(0, 0, w, hz)
      const mx = w * 0.74, my = h * 0.18
      const mg = b.createRadialGradient(mx, my, 10, mx, my, 120)
      mg.addColorStop(0, 'rgba(255,236,200,.35)')
      mg.addColorStop(1, 'rgba(255,236,200,0)')
      b.fillStyle = mg
      b.fillRect(0, 0, w, hz)
      b.fillStyle = '#fbf0d4'
      b.beginPath()
      b.arc(mx, my, 22, 0, Math.PI * 2)
      b.fill()
      S.sky = sky
      if (!S.stars.length) S.stars = Array.from({ length: 70 }, () => ({ x: rand(0, w), y: rand(0, hz * 0.75), r: rand(0.4, 1.3), ph: rand(0, 6) }))
    },
  )
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: '#141a4a' }}>
      <canvas
        ref={ref}
        className="h-full w-full touch-none"
        onPointerDown={(e) => {
          const p = at(e)
          const S = W.current
          const h = e.currentTarget.getBoundingClientRect().height
          const y = Math.min(p.y, horizon(h) - 20)
          S.lanterns.push({ x: p.x, y, s: rand(0.95, 1.2), vy: rand(0.35, 0.5), ph: rand(0, 6), hue: rand(24, 42), born: -1e3 })
          S.count++
          if (sound) chime(randomNote(), 0.05, 3)
          if (haptics) buzz(8)
        }}
      />
      <div className="pointer-events-none absolute left-5 top-3 text-[13px] font-medium text-white/70">{count > 0 ? `${count} ${count === 1 ? 'lanterna liberata' : 'lanterne liberate'}` : ''}</div>
      <Hint text="Tocca il cielo e lascia andare un pensiero" />
    </div>
  )
}
