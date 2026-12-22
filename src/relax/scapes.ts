// Pink and brown noise, rendered on the phone (the nature sounds are real recordings, see sounds.ts).
// The output loops without a seam (the end is cross-faded into the start).

export type ScapeKey = 'rosa' | 'marrone'

/** Small seeded random generator: same sound every time, no clicks between renders. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Biquad filter (RBJ cookbook). */
function biquad(type: 'lp' | 'hp' | 'bp', f: number, q: number, sr: number) {
  const w = (2 * Math.PI * Math.min(f, sr * 0.45)) / sr
  const cos = Math.cos(w), alpha = Math.sin(w) / (2 * q)
  let b0: number, b1: number, b2: number
  if (type === 'lp') { b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = b0 }
  else if (type === 'hp') { b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = b0 }
  else { b0 = alpha; b1 = 0; b2 = -alpha }
  const a0 = 1 + alpha, a1 = -2 * cos, a2 = 1 - alpha
  const B0 = b0 / a0, B1 = b1 / a0, B2 = b2 / a0, A1 = a1 / a0, A2 = a2 / a0
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  return (x: number) => {
    const y = B0 * x + B1 * x1 + B2 * x2 - A1 * y1 - A2 * y2
    x2 = x1; x1 = x; y2 = y1; y1 = y
    return y
  }
}



const pinkGen = (r: () => number) => {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  return () => {
    const w = r() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898
    const y = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
    b6 = w * 0.115926
    return y
  }
}
const brownGen = (r: () => number) => { let last = 0; return () => { last = (last + 0.02 * (r() * 2 - 1)) / 1.02; return last * 3.5 } }

function noise(L: Float32Array, R: Float32Array, sr: number, kind: 'rosa' | 'marrone') {
  for (const [ch, seed] of [[L, 9], [R, 10]] as const) {
    const rr = rng(seed * 7)
    if (kind === 'rosa') { const p = pinkGen(rr); for (let i = 0; i < ch.length; i++) ch[i] = p() * 0.9 }
    else { const b = brownGen(rr), lp = biquad('lp', 450, 0.7, sr); for (let i = 0; i < ch.length; i++) ch[i] = lp(b()) * 1.1 }
  }
}

const LENGTH: Record<ScapeKey, number> = { rosa: 8, marrone: 8 }

/** Render a loopable stereo soundscape. */
export function renderScape(key: ScapeKey, sr = 32000): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const fade = Math.floor(sr * 1)
  const n = Math.floor(LENGTH[key] * sr)
  const L = new Float32Array(n + fade), R = new Float32Array(n + fade)
  const r = rng(key.length * 7919 + key.charCodeAt(0))
  void r
  noise(L, R, sr, key)
  // loop: cross-fade the tail into the head (equal power), then normalise
  const out: [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] = [new Float32Array(n), new Float32Array(n)]
  ;[L, R].forEach((ch, c) => {
    const o = out[c]
    for (let i = 0; i < n; i++) o[i] = ch[i]
    for (let i = 0; i < fade; i++) {
      const x = i / fade
      o[i] = ch[i] * Math.sin((x * Math.PI) / 2) + ch[n + i] * Math.cos((x * Math.PI) / 2)
    }
    // remove any DC offset (brown noise drifts)
    let mean = 0
    for (let i = 0; i < n; i++) mean += o[i]
    mean /= n
    for (let i = 0; i < n; i++) o[i] -= mean
  })
  // same loudness for every sound (RMS), loud peaks rounded off softly
  let sum = 0
  for (const o of out) for (let i = 0; i < n; i++) sum += o[i] * o[i]
  const rms = Math.sqrt(sum / (2 * n)) || 1
  const k = 0.16 / rms
  for (const o of out) for (let i = 0; i < n; i++) o[i] = Math.tanh(o[i] * k * 1.1) * 0.9
  return out
}
