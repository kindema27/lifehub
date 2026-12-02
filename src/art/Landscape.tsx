// Layered pastel landscape, drawn in SVG from a scene description (deterministic: same scene, same picture).
import { useId, type CSSProperties, type ReactElement } from 'react'
import { SCENES, type AreaKey, type Layer, type Scene } from './scenes'

const W = 400
const H = 300 // scenes are designed on 260; the extra 40 below lifts the landscape into view

function rand(seed: number) {
  let a = seed * 9301 + 49297
  return () => {
    a = (a * 9301 + 49297) % 233280
    return a / 233280
  }
}

/** Smooth 1D value noise in [0, 1], deterministic for a seed. */
function noise1(seed: number) {
  const r = rand(seed)
  const lattice = Array.from({ length: 64 }, () => r())
  return (x: number) => {
    const i = Math.floor(x)
    const f = x - i
    const a = lattice[((i % 64) + 64) % 64]
    const b = lattice[(((i + 1) % 64) + 64) % 64]
    const t = f * f * (3 - 2 * f)
    return a + (b - a) * t
  }
}

/** Top contour of a layer: organic relief from layered noise (no straight lines, no sine waves). */
function contour(l: Layer): [number, number][] {
  const seed = (l.seed ?? 1) * 101
  const n = l.n ?? 4
  const nA = noise1(seed)
  const nB = noise1(seed + 7)
  const nC = noise1(seed + 13)
  const pts: [number, number][] = []
  for (let x = -12; x <= W + 12; x += 4) {
    const u = (x / W) * n
    let h: number
    if (l.kind === 'peaks') {
      // ridged noise: sharp but irregular crests, a few big summits and many small rocks
      const ridgeN = (v: number) => 1 - Math.abs(2 * v - 1)
      const big = Math.pow(ridgeN(nA(u * 0.9)), 1.6)
      const mid = ridgeN(nB(u * 2.6)) * 0.28
      const rock = (nC(u * 9) - 0.5) * 0.09
      h = 0.12 + big * 0.72 + mid * (0.4 + big * 0.6) + rock
    } else if (l.kind === 'dunes') {
      h = 0.25 + Math.pow(nA(u * 0.8), 1.4) * 0.65 + (nB(u * 3) - 0.5) * 0.08
    } else {
      // hills and fields: soft, uneven, with small bumps (bushes, terraces)
      h = 0.2 + nA(u * 1.25) * 0.6 + nB(u * 3.1) * 0.17 + (nC(u * 11) - 0.5) * 0.035
    }
    const amp = l.amp * (l.kind === 'peaks' ? 1.15 : l.kind === 'dunes' ? 1.7 : 2)
    pts.push([x, l.y - amp * h])
  }
  return pts
}

const linePath = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')

/** Closed path of one relief layer, down to the bottom edge (or the shore). */
function ridge(l: Layer, bottom = H): string {
  const pts = contour(l)
  return `M${pts[0][0]} ${bottom} ` + linePath(pts).replace(/^M/, 'L') + ` L${pts[pts.length - 1][0]} ${bottom} Z`
}

/** Height of a layer at x (for placing trees, houses…). */
function heightAt(l: Layer, x: number): number {
  const pts = contour(l)
  let best = pts[0]
  for (const p of pts) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p
  return best[1]
}

const darken = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (sh: number) => Math.round(((n >> sh) & 255) * (1 - k))
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

const lighten = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16)
  const ch = (s: number) => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k)
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`
}

function Extras({ s, id }: { s: Scene; id: string }) {
  const r = rand(42)
  const near = s.layers[s.layers.length - 1]
  const out: ReactElement[] = []
  for (const e of s.extras ?? []) {
    if (e === 'birds') {
      ;[[286, 112, 1], [302, 119, 0.8], [318, 108, 0.7]].forEach(([x, y, k], i) =>
        out.push(<path key={`b${i}`} d={`M${x} ${y} q${4 * k} ${-4 * k} ${8 * k} 0 q${4 * k} ${-4 * k} ${8 * k} 0`} fill="none" stroke={s.dark ? '#fff' : s.deep} strokeOpacity=".45" strokeWidth="1.3" strokeLinecap="round" />),
      )
    }
    if (e === 'clouds') {
      ;[[318, 34, 0.9], [370, 92, 0.6], [40, 112, 0.7]].forEach(([x, y, k], i) =>
        out.push(
          <g key={`c${i}`} fill="#fff" opacity=".6" transform={`translate(${x} ${y}) scale(${k})`}>
            <ellipse cx="0" cy="0" rx="26" ry="8" />
            <ellipse cx="-8" cy="-6" rx="12" ry="9" />
            <ellipse cx="8" cy="-8" rx="14" ry="11" />
          </g>,
        ),
      )
    }
    if (e === 'stars') {
      for (let i = 0; i < 46; i++) out.push(<circle key={`s${i}`} cx={r() * W} cy={r() * 130} r={r() * 1.1 + 0.3} fill="#fff" opacity={0.35 + r() * 0.6} />)
    }
    if (e === 'pines' && near) {
      for (let i = 0; i < 9; i++) {
        const x = 12 + i * 46 + r() * 20
        const y = heightAt(near, x) + 4
        const h = 16 + r() * 14
        out.push(<path key={`p${i}`} d={`M${x} ${y - h} L${x + h * 0.32} ${y} L${x - h * 0.32} ${y} Z`} fill={s.deep} opacity=".75" />)
      }
    }
    if (e === 'trees' && near) {
      const mid = s.layers[Math.max(0, s.layers.length - 2)]
      ;[60, 92, 318, 352].forEach((x, i) => {
        const y = heightAt(mid, x) + 2
        const rr = 7 + (i % 2) * 3
        out.push(
          <g key={`t${i}`}>
            <rect x={x - 1} y={y - 6} width="2" height="7" fill={s.deep} opacity=".6" />
            <circle cx={x} cy={y - 6 - rr * 0.6} r={rr} fill={lighten(near.c, -0.1)} opacity=".9" />
          </g>,
        )
      })
    }
    if (e === 'lemons') {
      const mid = s.layers[Math.max(0, s.layers.length - 2)]
      ;[36, 78, 120, 300, 344].forEach((x, i) => {
        const y = heightAt(mid, x) + 3
        const rr = 10 + (i % 2) * 3
        out.push(
          <g key={`lm${i}`}>
            <rect x={x - 1.2} y={y - 8} width="2.4" height="9" fill={s.deep} opacity=".55" />
            <circle cx={x} cy={y - 8 - rr * 0.7} r={rr} fill="#7f9a50" />
            <circle cx={x - rr * 0.35} cy={y - 8 - rr * 0.95} r={rr * 0.55} fill="#93ae5f" />
            {[[-0.45, -0.5], [0.4, -0.9], [0.1, -0.2], [-0.1, -1.2], [0.55, -0.35]].map(([dx, dy], k) => (
              <circle key={k} cx={x + dx * rr} cy={y - 8 - rr * 0.7 + dy * rr * 0.6} r="2.2" fill="#ffd84a" />
            ))}
          </g>,
        )
      })
    }
    if (e === 'branch') {
      // a lemon branch hanging from the top-right corner
      out.push(
        <g key="branch" transform="translate(-56 -2)">
          <path d="M410 6 C372 14 344 30 318 58" stroke="#6b5a2e" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          {[[392, 10, -20], [372, 20, 30], [356, 26, -35], [340, 40, 20], [326, 48, -40], [384, 22, 70], [348, 38, 80]].map(([x, y, rot], k) => (
            <ellipse key={k} cx={x} cy={y} rx="11" ry="4.6" transform={`rotate(${rot} ${x} ${y})`} fill={k % 2 ? '#7f9a50' : '#9bb565'} />
          ))}
          {[[366, 36, 7.5], [334, 62, 8.5], [380, 34, 6]].map(([x, y, r], k) => (
            <g key={`lf${k}`}>
              <ellipse cx={x} cy={y} rx={r} ry={r * 0.82} fill="#ffd84a" />
              <ellipse cx={x - r * 0.3} cy={y - r * 0.3} rx={r * 0.35} ry={r * 0.22} fill="#fff3b0" opacity=".8" />
            </g>
          ))}
        </g>,
      )
    }
    if (e === 'blossom') {
      // two cherry trees framing the lake
      ;[[-6, 1], [W + 6, -1]].forEach(([x, dir], i) => {
        out.push(<path key={`bt${i}`} d={`M${x} 300 C${x + dir * 10} 220 ${x + dir * 6} 200 ${x + dir * 26} 176 M${x + dir * 14} 210 C${x + dir * 30} 200 ${x + dir * 40} 196 ${x + dir * 52} 186`} stroke={s.deep} strokeWidth="5" fill="none" strokeLinecap="round" opacity=".8" />)
        for (let k = 0; k < 26; k++) {
          const cx = x + dir * (14 + r() * 50)
          const cy = 160 + r() * 52
          out.push(<circle key={`bl${i}${k}`} cx={cx} cy={cy} r={3 + r() * 5} fill={k % 3 ? '#f4a9c0' : '#fbd0dc'} opacity=".9" />)
        }
      })
    }
    if (e === 'house') {
      const mid = s.layers[1] ?? near
      const x = 250
      const y = heightAt(mid, x) + 3
      out.push(
        <g key="house" transform={`translate(${x} ${y})`}>
          <rect x="-9" y="-12" width="18" height="12" fill="#fbeff4" />
          <path d="M-12 -11 L0 -21 L12 -11 Z" fill={s.deep} opacity=".85" />
          <rect x="-2.5" y="-7" width="5" height="7" fill={s.deep} opacity=".7" />
          <rect x="4" y="-10" width="3.5" height="3.5" fill="#ffd9a8" />
        </g>,
      )
    }
    if (e === 'cliff') {
      out.push(<path key="cliff" d="M292 300 L292 168 C300 150 316 138 336 132 C356 128 376 120 410 116 L410 300 Z" fill={lighten(s.deep, 0.35)} />)
      out.push(<path key="cliff2" d="M330 300 L326 186 C334 168 352 158 372 154 C388 150 398 146 410 144 L410 300 Z" fill={lighten(s.deep, 0.15)} />)
      out.push(<path key="grass" d="M292 170 C300 150 316 138 336 132 C356 128 376 120 410 116 L410 122 C380 126 358 134 338 138 C318 144 304 154 296 170 Z" fill="#9edc9a" opacity=".7" />)
    }
    if (e === 'furrows') {
      for (const l of s.layers.filter((x) => x.kind === 'fields')) {
        for (let k = 1; k < 5; k++) out.push(<path key={`f${l.y}${k}`} d={`M-10 ${l.y + k * 7} Q200 ${l.y + k * 7 - 10} 410 ${l.y + k * 7}`} stroke={lighten(l.c, 0.25)} strokeWidth="1.2" fill="none" opacity=".55" />)
      }
    }
    if (e === 'waves' && s.water) {
      for (let k = 0; k < 9; k++) {
        const y = s.water.top + 10 + k * 10
        const x = 20 + r() * 300
        out.push(<path key={`w${k}`} d={`M${x} ${y} q6 -3 12 0 t12 0`} stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" fill="none" />)
      }
    }
    if (e === 'leaves') {
      ;[[24, 214, -20], [370, 196, 24]].forEach(([x, y, rot], i) =>
        out.push(
          <g key={`lf${i}`} transform={`translate(${x} ${y}) rotate(${rot})`} opacity=".7" fill={s.deep}>
            <path d="M0 50 C0 30 2 10 0 -20" stroke={s.deep} strokeWidth="1.5" fill="none" />
            {[-12, -2, 8, 18, 28].map((yy, k) => (
              <ellipse key={k} cx={k % 2 ? 8 : -8} cy={yy} rx="9" ry="4" transform={`rotate(${k % 2 ? -30 : 30} ${k % 2 ? 8 : -8} ${yy})`} />
            ))}
          </g>,
        ),
      )
    }
  }
  return <g data-id={id}>{out}</g>
}

export function Landscape({ area, className, style }: { area: AreaKey; className?: string; style?: CSSProperties }) {
  const s = SCENES[area]
  const uid = useId().replace(/:/g, '')
  const skyId = `sky${uid}`
  const sunId = `sun${uid}`
  const waterId = `wat${uid}`
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={className} style={style} aria-hidden>
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s.sky[0]} />
          <stop offset=".55" stopColor={s.sky[1]} />
          <stop offset="1" stopColor={s.sky[2]} />
        </linearGradient>
        <radialGradient id={`${sunId}d`} cx=".42" cy=".38" r=".7">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset=".55" stopColor={s.sun.c} />
          <stop offset="1" stopColor={s.sun.glow} />
        </radialGradient>
        <linearGradient id={`${uid}haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={s.sky[2]} stopOpacity="0" />
          <stop offset=".6" stopColor={s.sky[2]} stopOpacity=".5" />
          <stop offset="1" stopColor={s.sky[2]} stopOpacity="0" />
        </linearGradient>
        {s.layers.map((l, i) => (
          <g key={`cp${i}`}>
            <clipPath id={`cp${uid}${i}`}><path d={ridge(l)} /></clipPath>
            <clipPath id={`cap${uid}${i}`}><rect x="-20" y="0" width={W + 40} height={l.y - l.amp * 0.6} /></clipPath>
          </g>
        ))}
        <radialGradient id={sunId}>
          <stop offset="0" stopColor={s.sun.glow} stopOpacity=".95" />
          <stop offset="1" stopColor={s.sun.glow} stopOpacity="0" />
        </radialGradient>
        {s.water && (
          <linearGradient id={waterId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={s.water.c1} />
            <stop offset="1" stopColor={s.water.c2} />
          </linearGradient>
        )}
        {s.layers.map((l, i) => (
          <linearGradient key={i} id={`l${uid}${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={lighten(l.c, 0.22)} />
            <stop offset=".35" stopColor={l.c} />
            <stop offset="1" stopColor={darken(l.c, 0.16)} />
          </linearGradient>
        ))}
      </defs>
      <rect width={W} height={H} fill={`url(#${skyId})`} />
      <circle cx={s.sun.x} cy={s.sun.y} r={s.sun.r * 3.2} fill={`url(#${sunId})`} />
      <circle cx={s.sun.x} cy={s.sun.y} r={s.sun.r} fill={`url(#${sunId}d)`} />
      {s.sun.moon && (
        <g fill="#e8dcc0" opacity=".5">
          <circle cx={s.sun.x - 6} cy={s.sun.y - 4} r="3.5" />
          <circle cx={s.sun.x + 5} cy={s.sun.y + 6} r="2.5" />
        </g>
      )}
      {(s.extras ?? []).filter((e) => e === 'stars' || e === 'clouds' || e === 'birds').length > 0 && <Extras s={{ ...s, extras: s.extras!.filter((e) => e === 'stars' || e === 'clouds' || e === 'birds') }} id="sky" />}
      {s.layers.map((l, i) => {
        const top = contour(l)
        return (
          <g key={i}>
            <path d={ridge(l, s.water ? s.water.top : H)} fill={`url(#l${uid}${i})`} />
            {l.snow && (
              // light caps that follow the crest, only on the higher summits
              <g clipPath={`url(#cp${uid}${i})`}>
                <g clipPath={`url(#cap${uid}${i})`}>
                  <path d={linePath(top) + ' ' + linePath(top.map(([x, y]) => [x, y + 8 + Math.sin(x * 0.21) * 3.5] as [number, number]).reverse()).replace(/^M/, 'L') + ' Z'} fill="#fff" opacity=".8" />
                </g>
              </g>
            )}
            {/* crest light: defines the silhouette */}
            <path d={linePath(top)} fill="none" stroke={lighten(l.c, s.dark ? 0.25 : 0.5)} strokeWidth="1.1" opacity=".6" />
            {/* haze between layers: depth */}
            {i < s.layers.length - 1 && <rect x="0" y={l.y - l.amp * 0.35} width={W} height={l.amp * 0.35 + 14} fill={`url(#${uid}haze)`} opacity={s.dark ? 0.2 : l.kind === 'peaks' ? 0.45 : 0.28} />}
          </g>
        )
      })}
      {s.water && (
        <>
          <rect x="0" y={s.water.top} width={W} height={H - s.water.top} fill={`url(#${waterId})`} />
          {/* mirrored mountains, faint */}
          <g transform={`translate(0 ${s.water.top * 2}) scale(1 -1)`} opacity=".22">
            {s.layers.map((l, i) => <path key={i} d={ridge(l, s.water!.top)} fill={l.c} />)}
          </g>
          {/* sun path on the water */}
          {Array.from({ length: 7 }, (_, k) => {
            const y = s.water!.top + 6 + k * 9
            const w = s.sun.r * (1.6 - k * 0.16)
            return <rect key={k} x={s.sun.x - w / 2} y={y} width={w} height="2" rx="1" fill={s.sun.c} opacity={0.55 - k * 0.06} />
          })}
        </>
      )}
      <Extras s={{ ...s, extras: (s.extras ?? []).filter((e) => e !== 'stars' && e !== 'clouds' && e !== 'birds') }} id="ground" />
    </svg>
  )
}
