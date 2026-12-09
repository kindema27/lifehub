// Animated pictograms of exercises: a stick figure moved by joint angles (forward kinematics)
// between keyframes, with simple equipment drawn around it.
import { useEffect, useRef, useState, type ReactNode } from 'react'

// ------------------------------------------------------------ model

/** Angles in degrees. Limbs use absolute angles: 0 = pointing down, 90 = forward (right), 180 = up, -90 = back.
 *  Torso: 0 = upright, + leaning forward (90 = horizontal, head to the right). */
export interface PoseIn {
  /** anchor point: near ankle (feet, default), hip centre (hip) or near hand (hands) */
  x: number
  y: number
  at?: 'feet' | 'hip' | 'hands'
  t: number
  h?: number // head tilt relative to the torso (+ = chin down / forward)
  hx?: number // head shift forward (+) / back (−), e.g. chin tuck
  u: number // near upper arm
  f?: number // near forearm (default: straight)
  u2?: number // far arm (default: same as near)
  f2?: number
  a: number // near thigh
  b?: number // near shin (default: straight)
  a2?: number
  b2?: number
  fo?: number // near foot (default: shin + 90)
  fo2?: number
  w?: number // near hand (default: forearm)
  w2?: number
  sx?: number // shoulder shift forward (+) / back (−)
  sy?: number // shoulder shift down (+) / up (−): shrugs
  c?: number // spine curve: + rounded (crunch, cat), − arched (cobra)
  tl?: number // thigh length factor (front view seated: thighs toward you)
  sw?: number // shoulder width factor (front view: torso rotation)
  hs?: number // hand size factor (fist / open hand)
  tz?: number // torso length factor (front view: bent forward toward you)
}

type Full = Required<Omit<PoseIn, 'at'>> & { at: 'feet' | 'hip' | 'hands' }

function full(p: PoseIn): Full {
  const f = p.f ?? p.u
  const b = p.b ?? p.a
  const u2 = p.u2 ?? p.u
  const f2 = p.f2 ?? (p.u2 != null ? p.u2 : f)
  const a2 = p.a2 ?? p.a
  const b2 = p.b2 ?? (p.a2 != null ? p.a2 : b)
  return {
    x: p.x, y: p.y, at: p.at ?? 'feet', t: p.t, h: p.h ?? 0, hx: p.hx ?? 0,
    u: p.u, f, u2, f2, a: p.a, b, a2, b2,
    fo: p.fo ?? b + 90, fo2: p.fo2 ?? b2 + 90, w: p.w ?? f, w2: p.w2 ?? f2,
    sx: p.sx ?? 0, sy: p.sy ?? 0, c: p.c ?? 0, tl: p.tl ?? 1, sw: p.sw ?? 1, hs: p.hs ?? 1, tz: p.tz ?? 1,
  }
}

const KEYS = ['x', 'y', 't', 'h', 'hx', 'u', 'f', 'u2', 'f2', 'a', 'b', 'a2', 'b2', 'fo', 'fo2', 'w', 'w2', 'sx', 'sy', 'c', 'tl', 'sw', 'hs', 'tz'] as const
function lerp(p: Full, q: Full, k: number): Full {
  const o = { ...p }
  for (const key of KEYS) o[key] = p[key] + (q[key] - p[key]) * k
  return o
}

export const L = { torso: 50, neck: 9, head: 11, ua: 29, fa: 27, hand: 7, th: 41, sh: 41, foot: 11 }
const SH_W = 12 // half shoulder width (front view)
const HIP_W = 7

type V = [number, number]
const rad = (d: number) => (d * Math.PI) / 180
const add = (p: V, q: V): V => [p[0] + q[0], p[1] + q[1]]
const sub = (p: V, q: V): V => [p[0] - q[0], p[1] - q[1]]
/** limb vector for an absolute angle; `mirror` for the far side in front view */
const dir = (deg: number, len: number, mirror = false): V => [Math.sin(rad(deg)) * len * (mirror ? -1 : 1), Math.cos(rad(deg)) * len]

export interface Joints {
  hip: V; sh: V; neck: V; head: V; ctrl: V; hx: number; hs: number
  hip1: V; hip2: V; sh1: V; sh2: V // near / far attachment points
  el1: V; ha1: V; tip1: V; el2: V; ha2: V; tip2: V
  kn1: V; an1: V; toe1: V; kn2: V; an2: V; toe2: V
  view: 'side' | 'front'
}

export function solve(pi: PoseIn | Full, view: 'side' | 'front'): Joints {
  const p = 'tl' in pi && 'hs' in pi && 'fo' in pi ? (pi as Full) : full(pi as PoseIn)
  const front = view === 'front'
  const tv: V = [Math.sin(rad(p.t)), -Math.cos(rad(p.t))] // torso unit (hip → shoulder)
  const side: V = [-tv[1], tv[0]] // perpendicular: forward in side view, toward the near side in front view
  const thigh = L.th * p.tl
  const TL = L.torso * p.tz
  const legChain = (hipPt: V, a: number, b: number, m: boolean) => {
    const kn = add(hipPt, dir(a, thigh, m))
    const an = add(kn, dir(b, L.sh, m))
    return { kn, an }
  }
  const sw = SH_W * p.sw
  const off1: V = front ? [side[0] * HIP_W, side[1] * HIP_W] : [0, 0]
  const soff1: V = front ? [side[0] * sw, side[1] * sw] : [0, 0]
  const shift: V = front ? [p.sx, p.sy] : [p.sx, p.sy]
  // place the hip from the anchor
  let hip: V = [p.x, p.y]
  if (p.at === 'feet') {
    const { an } = legChain(off1, p.a, p.b, false)
    hip = front ? [p.x, p.y - an[1]] : [p.x - an[0], p.y - an[1]]
  } else if (p.at === 'hands') {
    const handRel = add(dir(p.u, L.ua), dir(p.f, L.fa))
    const shoulder = sub(sub([p.x, p.y], add(handRel, soff1)), shift)
    hip = sub(shoulder, [tv[0] * TL, tv[1] * TL])
  }
  const sh = add(add(hip, [tv[0] * TL, tv[1] * TL]), shift)
  const mid: V = [(hip[0] + sh[0]) / 2, (hip[1] + sh[1]) / 2]
  const ctrl: V = front ? [mid[0] + side[0] * p.c, mid[1] + side[1] * p.c] : [mid[0] + side[0] * p.c, mid[1] + side[1] * p.c]
  const neck = add(sh, [tv[0] * L.neck, tv[1] * L.neck])
  const hv: V = [Math.sin(rad(p.t + p.h)), -Math.cos(rad(p.t + p.h))]
  const head = add(add(neck, [hv[0] * L.head, hv[1] * L.head]), [front ? 0 : p.hx, 0])
  const hip1 = add(hip, off1)
  const hip2 = sub(hip, off1)
  const sh1 = add(sh, soff1)
  const sh2 = sub(sh, soff1)
  const el1 = add(sh1, dir(p.u, L.ua))
  const ha1 = add(el1, dir(p.f, L.fa))
  const tip1 = add(ha1, dir(p.w, L.hand * p.hs))
  const el2 = add(sh2, dir(p.u2, L.ua, front))
  const ha2 = add(el2, dir(p.f2, L.fa, front))
  const tip2 = add(ha2, dir(p.w2, L.hand * p.hs, front))
  const l1 = legChain(hip1, p.a, p.b, false)
  const l2 = legChain(hip2, p.a2, p.b2, front)
  const toe1 = add(l1.an, dir(p.fo, L.foot))
  const toe2 = add(l2.an, dir(p.fo2, L.foot, front))
  return { hip, sh, neck, head, ctrl, hx: p.hx, hs: p.hs, hip1, hip2, sh1, sh2, el1, ha1, tip1, el2, ha2, tip2, kn1: l1.kn, an1: l1.an, toe1, kn2: l2.kn, an2: l2.an, toe2, view }
}

// ------------------------------------------------------------ animation

export type PropFn = (j: Joints) => ReactNode

export interface Anim {
  view?: 'side' | 'front'
  /** keyframes; played forth and back unless `loop` */
  frames: PoseIn[]
  loop?: boolean
  /** ms per transition */
  ms?: number
  /** ms of pause on each keyframe */
  hold?: number
  /** drawn behind the figure */
  back?: PropFn[]
  /** drawn in front of the figure */
  front?: PropFn[]
  /** hide the floor line (e.g. hanging) */
  noFloor?: boolean
}

const ease = (k: number) => 0.5 - Math.cos(Math.PI * k) / 2

/** Pose at time `ms` of the animation. */
export function poseAt(anim: Anim, ms: number): Full {
  const fr = anim.frames.map(full)
  if (fr.length === 1) return fr[0]
  const seq = anim.loop ? [...fr, fr[0]] : [...fr, ...fr.slice(0, -1).reverse()]
  const seg = anim.ms ?? 900
  const hold = anim.hold ?? 220
  const step = seg + hold
  const n = seq.length - 1
  const t = ((ms % (step * n)) + step * n) % (step * n)
  const i = Math.floor(t / step)
  const local = t - i * step
  if (local < hold) return seq[i]
  return lerp(seq[i], seq[i + 1], ease((local - hold) / seg))
}

// ------------------------------------------------------------ drawing

export const INK = '#2c2f4a'
export const FAR = '#a6abc2'
export const METAL = '#8a90a3'
export const PLATE = '#3b3f58'
export const PAD = '#d8c6b3'
export const GROUND = 205
/** drawing area: room above the head for arms overhead */
const VH = 246
const VB = `0 -26 240 ${VH}`

const seg = (p: V, q: V, w: number, c: string, key?: string) => <line key={key} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={c} strokeWidth={w} strokeLinecap="round" />

function Figure({ j }: { j: Joints }) {
  const front = j.view === 'front'
  const farC = front ? INK : FAR
  return (
    <g>
      {/* far side */}
      {seg(j.hip2, j.kn2, 10, farC)}
      {seg(j.kn2, j.an2, 9, farC)}
      {seg(j.an2, j.toe2, 7, farC)}
      {seg(j.sh2, j.el2, 9, farC)}
      {seg(j.el2, j.ha2, 8, farC)}
      {seg(j.ha2, j.tip2, 7, farC)}
      {/* body */}
      {front && seg(j.sh1, j.sh2, 13, INK)}
      {front && seg(j.hip1, j.hip2, 13, INK)}
      <path d={`M${j.hip[0]} ${j.hip[1]} Q${j.ctrl[0]} ${j.ctrl[1]} ${j.sh[0]} ${j.sh[1]}`} fill="none" stroke={INK} strokeWidth={front ? 20 : 15} strokeLinecap="round" />
      {seg(j.sh, j.neck, 7, INK)}
      <circle cx={j.head[0]} cy={j.head[1]} r={L.head} fill={INK} />
      {front && <ellipse cx={j.head[0] + j.hx} cy={j.head[1] + 1.5} rx={Math.max(1.5, 6 - Math.abs(j.hx) * 0.45)} ry="7" fill="#4a4f72" />}
      {/* near side */}
      {seg(j.hip1, j.kn1, 11, INK)}
      {seg(j.kn1, j.an1, 10, INK)}
      {seg(j.an1, j.toe1, 7, INK)}
      {seg(j.sh1, j.el1, 10, INK)}
      {seg(j.el1, j.ha1, 9, INK)}
      {seg(j.ha1, j.tip1, 7, INK)}
    </g>
  )
}

/** Looping animation of an exercise. `mirror` flips it (other side). */
export function MotionFigure({ anim, size = 220, mirror = false, playing = true, className = '', label }: { anim: Anim; size?: number; mirror?: boolean; playing?: boolean; className?: string; label?: string }) {
  const [ms, setMs] = useState(0)
  const start = useRef(0)
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (!playing || reduce) return
    let raf = 0
    start.current = performance.now() - ms
    const tick = (now: number) => { setMs(Math.max(0, now - start.current)); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, reduce]) // eslint-disable-line react-hooks/exhaustive-deps
  const view = anim.view ?? 'side'
  // with reduced motion show the "effort" keyframe still
  const pose = reduce ? full(anim.frames[Math.min(1, anim.frames.length - 1)]) : poseAt(anim, ms)
  const j = solve(pose, view)
  return (
    <svg viewBox={VB} width={size} height={(size * VH) / 240} className={className} role="img" aria-label={label ?? 'Animazione dell’esercizio'}>
      <g transform={mirror ? 'translate(240 0) scale(-1 1)' : undefined}>
        {!anim.noFloor && <line x1="14" y1={GROUND + 4} x2="226" y2={GROUND + 4} stroke="#d9d4e6" strokeWidth="3" strokeLinecap="round" />}
        {anim.back?.map((p, i) => <g key={i}>{p(j)}</g>)}
        <Figure j={j} />
        {anim.front?.map((p, i) => <g key={i}>{p(j)}</g>)}
      </g>
    </svg>
  )
}

// ------------------------------------------------------------ equipment

const plate = (c: V, r: number) => <circle cx={c[0]} cy={c[1]} r={r} fill={PLATE} stroke="#575c78" strokeWidth="2" />

/** Barbell seen from the side (end-on) at the near hand; from the front, across both hands. */
export const barbell = (r = 15): PropFn => (j) =>
  j.view === 'front' ? (
    <g>
      <line x1={j.ha2[0] - 40} y1={j.ha2[1]} x2={j.ha1[0] + 40} y2={j.ha1[1]} stroke={METAL} strokeWidth="5" strokeLinecap="round" />
      <rect x={j.ha2[0] - 36} y={j.ha2[1] - r} width="8" height={r * 2} rx="2" fill={PLATE} />
      <rect x={j.ha1[0] + 28} y={j.ha1[1] - r} width="8" height={r * 2} rx="2" fill={PLATE} />
    </g>
  ) : <g>{plate(j.ha1, r)}<circle cx={j.ha1[0]} cy={j.ha1[1]} r="3" fill={METAL} /></g>

/** Dumbbells in both hands. */
export const dumbbells = (which: 'both' | 'near' = 'both'): PropFn => (j) => {
  const one = (h: V, far: boolean) =>
    j.view === 'front'
      ? <g key={far ? 'f' : 'n'}><line x1={h[0] - 11} y1={h[1]} x2={h[0] + 11} y2={h[1]} stroke={METAL} strokeWidth="4" /><rect x={h[0] - 14} y={h[1] - 7} width="6" height="14" rx="2" fill={PLATE} /><rect x={h[0] + 8} y={h[1] - 7} width="6" height="14" rx="2" fill={PLATE} /></g>
      : <circle key={far ? 'f' : 'n'} cx={h[0]} cy={h[1]} r="7.5" fill={far ? '#8d91a8' : PLATE} stroke="#575c78" strokeWidth="1.5" />
  return <g>{which === 'both' && one(j.ha2, true)}{one(j.ha1, false)}</g>
}

export const kettlebell = (): PropFn => (j) => {
  const c: V = [(j.ha1[0] + j.ha2[0]) / 2, (j.ha1[1] + j.ha2[1]) / 2]
  return <g><circle cx={c[0]} cy={c[1] + 11} r="10" fill={PLATE} /><path d={`M${c[0] - 6} ${c[1] + 4} Q${c[0]} ${c[1] - 8} ${c[0] + 6} ${c[1] + 4}`} fill="none" stroke={PLATE} strokeWidth="3.5" /></g>
}

export const ball = (): PropFn => (j) => {
  const c: V = [(j.ha1[0] + j.ha2[0]) / 2, (j.ha1[1] + j.ha2[1]) / 2]
  return <circle cx={c[0]} cy={c[1]} r="11" fill="#c47a4a" stroke="#9c5a32" strokeWidth="2" />
}

/** Flat bench (top at y), from x for w; optional backrest angle (incline). */
export const bench = (x: number, y: number, w: number, incline?: { at: number; deg: number; len: number }): PropFn => () => (
  <g>
    <rect x={x} y={y} width={w} height="8" rx="4" fill={PAD} />
    <line x1={x + 10} y1={y + 8} x2={x + 10} y2={GROUND + 3} stroke={METAL} strokeWidth="4" />
    <line x1={x + w - 10} y1={y + 8} x2={x + w - 10} y2={GROUND + 3} stroke={METAL} strokeWidth="4" />
    {incline && (() => {
      const r = rad(incline.deg)
      const x2 = incline.at + Math.cos(r) * incline.len
      const y2 = y - Math.sin(r) * incline.len
      return <line x1={incline.at} y1={y + 3} x2={x2} y2={y2} stroke={PAD} strokeWidth="9" strokeLinecap="round" />
    })()}
  </g>
)

/** Machine seat with optional backrest. */
export const seat = (x: number, y: number, back?: { x: number; top: number }): PropFn => () => (
  <g>
    <rect x={x - 18} y={y} width="36" height="8" rx="4" fill={PAD} />
    <line x1={x} y1={y + 8} x2={x} y2={GROUND + 3} stroke={METAL} strokeWidth="4" />
    {back && <line x1={back.x} y1={y} x2={back.x} y2={back.top} stroke={PAD} strokeWidth="9" strokeLinecap="round" />}
  </g>
)

/** Cable from a pulley to the hands (or ankle). */
export const cable = (x: number, y: number, to: 'hand' | 'ankle' = 'hand', frame = true): PropFn => (j) => {
  const end = to === 'hand' ? j.ha1 : j.an1
  return (
    <g>
      {frame && <line x1={x} y1={Math.min(y, 30) - 6} x2={x} y2={GROUND + 3} stroke="#c3c7d4" strokeWidth="6" strokeLinecap="round" />}
      <line x1={x} y1={y} x2={end[0]} y2={end[1]} stroke="#6f7590" strokeWidth="2" />
      <circle cx={x} cy={y} r="5" fill="#fff" stroke={METAL} strokeWidth="2.5" />
      <circle cx={end[0]} cy={end[1]} r="3.5" fill={METAL} />
    </g>
  )
}

/** Static bar (pull-up bar, dip bars, Smith machine guide…). */
export const bar = (x1: number, x2: number, y: number, posts = false): PropFn => () => (
  <g>
    {posts && <><line x1={x1 + 4} y1={y} x2={x1 + 4} y2={GROUND + 3} stroke="#c3c7d4" strokeWidth="6" /><line x1={x2 - 4} y1={y} x2={x2 - 4} y2={GROUND + 3} stroke="#c3c7d4" strokeWidth="6" /></>}
    <line x1={x1} y1={y} x2={x2} y2={y} stroke={METAL} strokeWidth="5" strokeLinecap="round" />
  </g>
)

export const mat = (x1 = 30, x2 = 210): PropFn => () => <rect x={x1} y={GROUND - 1} width={x2 - x1} height="7" rx="3.5" fill="#d9cfee" />
export const box = (x: number, w: number, h: number): PropFn => () => <rect x={x} y={GROUND + 4 - h} width={w} height={h} rx="5" fill={PAD} />
export const wall = (x: number): PropFn => () => <rect x={x} y={20} width="10" height={GROUND - 16} rx="3" fill="#e4e0ee" />

/** Roller pad on the ankle (leg extension, leg curl) with the machine arm to the pivot. */
export const roller = (pivot: V): PropFn => (j) => (
  <g>
    <line x1={pivot[0]} y1={pivot[1]} x2={j.an1[0]} y2={j.an1[1]} stroke={METAL} strokeWidth="4" />
    <circle cx={pivot[0]} cy={pivot[1]} r="4" fill={METAL} />
    <circle cx={j.an1[0]} cy={j.an1[1]} r="8" fill={PAD} stroke="#b9a48e" strokeWidth="2" />
  </g>
)

/** Leg press sled: plate under the feet, on a rail. */
export const sled = (deg: number): PropFn => (j) => {
  const c = j.an1
  const r = rad(deg)
  const dx = Math.cos(r) * 26, dy = Math.sin(r) * 26
  return <g><line x1={c[0] + 8 - dx} y1={c[1] + dy} x2={c[0] + 8 + dx} y2={c[1] - dy} stroke={PLATE} strokeWidth="7" strokeLinecap="round" /></g>
}

/** Handle held by the near hand (machines). */
export const handle = (): PropFn => (j) => <circle cx={j.ha1[0]} cy={j.ha1[1]} r="5" fill={METAL} />

/** Chair (mobility at the desk). */
export const chair = (x: number, y = 150): PropFn => () => (
  <g>
    <rect x={x - 20} y={y} width="40" height="7" rx="3" fill={PAD} />
    <line x1={x - 16} y1={y + 7} x2={x - 16} y2={GROUND + 3} stroke={METAL} strokeWidth="4" />
    <line x1={x + 16} y1={y + 7} x2={x + 16} y2={GROUND + 3} stroke={METAL} strokeWidth="4" />
    <line x1={x - 18} y1={y} x2={x - 22} y2={y - 52} stroke={PAD} strokeWidth="7" strokeLinecap="round" />
  </g>
)

/** Curved arrow (rotations). */
export const arc = (cx: number, cy: number, r: number, from: number, to: number): PropFn => () => {
  const p = (d: number): V => [cx + Math.cos(rad(d)) * r, cy + Math.sin(rad(d)) * r]
  const [x1, y1] = p(from)
  const [x2, y2] = p(to)
  const big = Math.abs(to - from) > 180 ? 1 : 0
  const sweep = to > from ? 1 : 0
  const ah = p(to)
  const ang = to + (sweep ? 90 : -90)
  const tipA: V = [ah[0] - Math.cos(rad(ang - 30)) * 8, ah[1] - Math.sin(rad(ang - 30)) * 8]
  const tipB: V = [ah[0] - Math.cos(rad(ang + 30)) * 8, ah[1] - Math.sin(rad(ang + 30)) * 8]
  return (
    <g stroke="#e07a12" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".85">
      <path d={`M${x1} ${y1} A${r} ${r} 0 ${big} ${sweep} ${x2} ${y2}`} />
      <path d={`M${tipA[0]} ${tipA[1]} L${ah[0]} ${ah[1]} L${tipB[0]} ${tipB[1]}`} />
    </g>
  )
}

/** Still image of one keyframe (for checks and lists). */
export function StillFigure({ anim, frame = 0, size = 160 }: { anim: Anim; frame?: number; size?: number }) {
  const view = anim.view ?? 'side'
  const j = solve(full(anim.frames[Math.min(frame, anim.frames.length - 1)]), view)
  return (
    <svg viewBox={VB} width={size} height={(size * VH) / 240}>
      {!anim.noFloor && <line x1="14" y1={GROUND + 4} x2="226" y2={GROUND + 4} stroke="#d9d4e6" strokeWidth="3" strokeLinecap="round" />}
      {anim.back?.map((p, i) => <g key={i}>{p(j)}</g>)}
      <Figure j={j} />
      {anim.front?.map((p, i) => <g key={i}>{p(j)}</g>)}
    </svg>
  )
}
