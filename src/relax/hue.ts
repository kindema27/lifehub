// "Sfumature": a colour-gradient tile puzzle (in the spirit of I Love Hue).
// Pure logic: palette interpolation in OKLab, shuffle, swap, solved check.

export type RGB = [number, number, number]

export interface Level {
  cols: number
  rows: number
  corners: [string, string, string, string] // top-left, top-right, bottom-left, bottom-right
  fixed: 'grid' | 'border' | 'corners'
}

export const PALETTES: [string, string, string, string][] = [
  ['#f6d5c2', '#c9e4de', '#f2b6a0', '#7fb6c9'], // alba al mare
  ['#fde2a7', '#f3a6b4', '#9fd3c7', '#6b7fc6'], // pesca e lavanda
  ['#e8f3d6', '#f7c59f', '#7fb8a4', '#4a5f8f'], // salvia e tramonto
  ['#fff1c9', '#c3b1e1', '#f49d8b', '#3f6f8f'], // limone e glicine
  ['#d7f0f5', '#ffd6e0', '#5fa8a0', '#8e6fb0'], // laguna
  ['#f9e7d2', '#a8d5ba', '#c86b85', '#2f5d7c'], // bosco al crepuscolo
]

/**
 * Endless levels: the first ones use hand-picked palettes, then every level gets a new
 * palette generated from its number (harmonious hues, soft lightness, corners far enough apart).
 * Size grows to 7×10 and then cycles between medium and large boards, so it never gets stuck.
 */
export function levelFor(n: number): Level {
  const ramp: [number, number][] = [[4, 5], [5, 6], [5, 7], [6, 8], [6, 9], [7, 9], [7, 10]]
  const cycle: [number, number][] = [[5, 7], [6, 8], [6, 9], [7, 10], [6, 8], [7, 9]]
  const [cols, rows] = n < ramp.length ? ramp[n] : cycle[(n - ramp.length) % cycle.length]
  const fixed: Level['fixed'] = n < 1 ? 'grid' : n < 3 ? 'border' : n < 8 || n % 4 !== 0 ? 'corners' : 'border'
  return { cols, rows, corners: n < PALETTES.length ? PALETTES[n] : generatePalette(n), fixed }
}

const hex = ([r, g, b]: RGB) => '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')
const labDist = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

/** Four corner colours from OKLCH: one base hue and three related ones (analogous / complementary). */
export function generatePalette(n: number): [string, string, string, string] {
  const r = rng(n * 7919 + 13)
  for (let attempt = 0; attempt < 40; attempt++) {
    const h0 = r() * 360
    const schemes = [[0, 40, 160, 200], [0, 60, 120, 180], [0, 90, 180, 270], [0, 30, 200, 230], [0, 150, 60, 210]]
    const sc = schemes[Math.floor(r() * schemes.length)]
    const lab = sc.map((dh, i): RGB => {
      const h = ((h0 + dh + (r() - 0.5) * 20) * Math.PI) / 180
      const L = [0.9, 0.82, 0.74, 0.62][i] + (r() - 0.5) * 0.08
      const C = 0.05 + r() * 0.08
      return [L, C * Math.cos(h), C * Math.sin(h)]
    })
    // shuffle which corner gets which colour, so the light one is not always top-left
    const order = [0, 1, 2, 3].sort(() => r() - 0.5)
    const corners = order.map((i) => lab[i])
    const rgb = corners.map(fromLab)
    const back = rgb.map((c) => toLab(c))
    const minD = Math.min(...back.flatMap((a, i) => back.slice(i + 1).map((b) => labDist(a, b))))
    if (minD > 0.11) return rgb.map(hex) as [string, string, string, string]
  }
  return PALETTES[n % PALETTES.length]
}

// ---- colour maths (sRGB <-> OKLab)
const hexToRgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const gam = (c: number) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function toLab([r, g, b]: RGB): RGB {
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
function fromLab([L, a, b]: RGB): RGB {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  const c = (v: number) => Math.round(Math.max(0, Math.min(255, gam(v))))
  return [c(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), c(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), c(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)]
}
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Colour of every tile, indexed by its correct position (row-major). */
export function tileColors(lv: Level): string[] {
  const [tl, tr, bl, br] = lv.corners.map((h) => toLab(hexToRgb(h)))
  const out: string[] = []
  for (let y = 0; y < lv.rows; y++) {
    const v = lv.rows === 1 ? 0 : y / (lv.rows - 1)
    for (let x = 0; x < lv.cols; x++) {
      const u = lv.cols === 1 ? 0 : x / (lv.cols - 1)
      const [r, g, b] = fromLab(mix(mix(tl, tr, u), mix(bl, br, u), v))
      out.push(`rgb(${r},${g},${b})`)
    }
  }
  return out
}

export function isFixed(lv: Level, i: number): boolean {
  const x = i % lv.cols
  const y = Math.floor(i / lv.cols)
  const edgeX = x === 0 || x === lv.cols - 1
  const edgeY = y === 0 || y === lv.rows - 1
  if (edgeX && edgeY) return true
  if (lv.fixed === 'corners') return false
  if (lv.fixed === 'border') return (edgeX || edgeY) && (x + y) % 2 === 0
  return (edgeX || edgeY) || (x % 2 === 0 && y % 2 === 0)
}

/** Seeded PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** order[pos] = id of the tile currently at pos. Fixed tiles never move. */
export function shuffle(lv: Level, seed: number): number[] {
  const n = lv.cols * lv.rows
  const order = Array.from({ length: n }, (_, i) => i)
  const free = order.filter((i) => !isFixed(lv, i))
  const r = rng(seed)
  if (free.length < 2) return order
  do {
    for (let k = free.length - 1; k > 0; k--) {
      const j = Math.floor(r() * (k + 1))
      const a = free[k], b = free[j]
      ;[order[a], order[b]] = [order[b], order[a]]
    }
  } while (misplaced(order) < Math.ceil(free.length * 0.7))
  return order
}

export function swap(lv: Level, order: number[], a: number, b: number): number[] {
  if (a === b || isFixed(lv, a) || isFixed(lv, b)) return order
  const next = order.slice()
  ;[next[a], next[b]] = [next[b], next[a]]
  return next
}

export const misplaced = (order: number[]) => order.reduce((s, id, pos) => s + (id === pos ? 0 : 1), 0)
export const solved = (order: number[]) => misplaced(order) === 0
