// Natural soundscapes rendered on the phone, sample by sample (no files, no network).
// Each one is built from the events that make it recognisable, not from filtered noise alone:
//  - rain: thousands of tiny drops (short decaying tones) over a soft hiss, a few heavier drips
//  - waves: surf that rises, breaks and pulls back, with foam fizz and pebbles after each break
//  - fire: low roar that flickers, crackles in bursts, an occasional pop of the wood
//  - stream: water bubbling (rising "bloop" tones) over a gurgle
//  - pink / brown noise: plain colours of noise, to mask voices and focus
// The output loops without a seam (the end is cross-faded into the start).

export type ScapeKey = 'pioggia' | 'onde' | 'fuoco' | 'ruscello' | 'rosa' | 'marrone'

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

/** Slow random wander between lo and hi (for flicker and gusts), one value per sample. */
function wander(r: () => number, sr: number, speedHz: number, lo: number, hi: number) {
  let v = (lo + hi) / 2, target = v, k = 0
  const step = Math.max(1, Math.round(sr / speedHz))
  return () => {
    if (k++ % step === 0) target = lo + r() * (hi - lo)
    v += (target - v) * (speedHz / sr) * 4
    return v
  }
}

/** A short decaying tone added at `at` (sample index), with a frequency glide (bubble chirp). */
function tone(out: Float32Array, at: number, f0: number, f1: number, decaySec: number, amp: number, sr: number) {
  const n = Math.min(out.length - at, Math.ceil(decaySec * sr * 5))
  let ph = 0
  for (let i = 0; i < n; i++) {
    const t = i / n
    const f = f0 + (f1 - f0) * t
    ph += (2 * Math.PI * f) / sr
    const attack = i < 24 ? i / 24 : 1
    out[at + i] += Math.sin(ph) * amp * attack * Math.exp(-i / (decaySec * sr))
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

function rain(L: Float32Array, R: Float32Array, sr: number, r: () => number) {
  const n = L.length
  // soft hiss of the rain as a whole, slowly breathing
  for (const [ch, seed] of [[L, 1], [R, 2]] as const) {
    const rr = rng(seed * 977), hp = biquad('hp', 450, 0.7, sr), lp = biquad('lp', 6500, 0.7, sr), g = wander(rr, sr, 0.3, 0.75, 1.15)
    const rum = brownGen(rr), rlp = biquad('lp', 180, 0.7, sr)
    for (let i = 0; i < n; i++) ch[i] += lp(hp(rr() * 2 - 1)) * 0.055 * g() + rlp(rum()) * 0.12
  }
  // thousands of small drops: bright, very short; a few loud ones
  const drops = Math.round((n / sr) * 2200)
  for (let k = 0; k < drops; k++) {
    const ch = r() < 0.5 ? L : R
    const at = Math.floor(r() * n)
    const f = 900 * Math.pow(6.5, r()) // 0.9–5.9 kHz: from leaves and roofs to the ground
    const amp = 0.015 + 0.3 * Math.pow(r(), 5)
    tone(ch, at, f, f * (1.05 + r() * 0.25), 0.0012 + r() * 0.0025, amp, sr)
  }
  // heavier drips into puddles: lower and rounder
  const drips = Math.round((n / sr) * 5)
  for (let k = 0; k < drips; k++) {
    const at = Math.floor(r() * n), f = 700 + r() * 900
    tone(r() < 0.5 ? L : R, at, f, f * 1.6, 0.012, 0.12 + r() * 0.1, sr)
  }
}

function waves(L: Float32Array, R: Float32Array, sr: number, r: () => number) {
  const n = L.length
  // plan the waves: each one rises, breaks, then pulls back
  const env = new Float32Array(n), foam = new Float32Array(n)
  let t = 0
  while (t < n) {
    const len = Math.floor(sr * (7.5 + r() * 4.5))
    const peak = 0.7 + r() * 0.3
    const rise = Math.floor(len * (0.5 + r() * 0.1))
    for (let i = 0; i < len && t + i < n; i++) {
      let e: number
      if (i < rise) { const x = i / rise; e = 0.12 + (peak - 0.12) * x * x * x }
      else { const x = (i - rise) / (len - rise); e = 0.12 + (peak - 0.12) * Math.exp(-x * 3.2) }
      env[t + i] = Math.max(env[t + i], e)
      // foam and pebbles: after the break, peaking ~1.5 s later
      if (i >= rise) { const s = (i - rise) / sr; foam[t + i] = Math.max(foam[t + i], peak * (s / 1.4) * Math.exp(1 - s / 1.4)) }
    }
    t += Math.floor(len * (0.82 + r() * 0.12))
  }
  for (const [ch, seed, lag] of [[L, 3, 0], [R, 4, Math.floor(sr * 0.25)]] as const) {
    const rr = rng(seed * 131), pink = pinkGen(rr)
    let lpState = 0
    const fz = biquad('hp', 2600, 0.7, sr), fz2 = biquad('lp', 9000, 0.7, sr)
    for (let i = 0; i < n; i++) {
      const e = env[(i + lag) % n], fo = foam[(i + lag) % n]
      // brighter when the wave breaks
      const cutoff = 250 + 3200 * e * e
      const a = 1 - Math.exp((-2 * Math.PI * cutoff) / sr)
      lpState += a * (pink() - lpState)
      ch[i] += lpState * e * 1.9 + fz2(fz(rr() * 2 - 1)) * fo * 0.09
    }
  }
  // pebbles rolling back with the water
  for (let i = 0; i < n; i += Math.floor(sr * 0.004)) {
    if (r() < foam[i] * 0.5) {
      const f = 2500 + r() * 3500
      tone(r() < 0.5 ? L : R, i, f, f, 0.0009 + r() * 0.0012, 0.02 + r() * 0.05, sr)
    }
  }
}

function fire(L: Float32Array, R: Float32Array, sr: number, r: () => number) {
  const n = L.length
  // low roar that flickers like flames
  for (const [ch, seed] of [[L, 5], [R, 6]] as const) {
    const rr = rng(seed * 313), br = brownGen(rr), lp = biquad('lp', 320, 0.8, sr), g = wander(rr, sr, 2.2, 0.35, 1)
    const hiss = biquad('bp', 4200, 0.9, sr), hg = wander(rr, sr, 1.3, 0.2, 1)
    for (let i = 0; i < n; i++) ch[i] += lp(br()) * 0.32 * g() + hiss(rr() * 2 - 1) * 0.02 * hg()
  }
  // crackles: bursts of sharp clicks, each ringing briefly
  const bursts = Math.round((n / sr) * 11)
  for (let k = 0; k < bursts; k++) {
    const at = Math.floor(r() * n)
    const clicks = 1 + Math.floor(Math.pow(r(), 2) * 9)
    const ch = r() < 0.5 ? L : R
    let pos = at
    for (let c = 0; c < clicks; c++) {
      pos += Math.floor(sr * (0.004 + r() * 0.03))
      if (pos >= n) break
      const f = 1500 + r() * 4500
      tone(ch, pos, f, f * 0.9, 0.0006 + r() * 0.0015, 0.15 + 0.85 * Math.pow(r(), 2), sr)
    }
  }
  // the wood pops now and then: a low thump with a crack
  const pops = Math.round((n / sr) * 0.6)
  for (let k = 0; k < pops; k++) {
    const at = Math.floor(r() * n), ch = r() < 0.5 ? L : R
    tone(ch, at, 220 + r() * 200, 120, 0.02, 0.35, sr)
    tone(ch, at, 3000 + r() * 2000, 2500, 0.002, 0.45, sr)
  }
}

function stream(L: Float32Array, R: Float32Array, sr: number, r: () => number) {
  const n = L.length
  // gurgle of moving water
  for (const [ch, seed] of [[L, 7], [R, 8]] as const) {
    const rr = rng(seed * 59), pink = pinkGen(rr), bp = biquad('bp', 900, 0.6, sr), g = wander(rr, sr, 3, 0.5, 1)
    const hp = biquad('hp', 3000, 0.7, sr)
    for (let i = 0; i < n; i++) ch[i] += bp(pink()) * 0.38 * g() + hp(rr() * 2 - 1) * 0.012
  }
  // bubbles: short tones that glide up, in little clusters
  const bubbles = Math.round((n / sr) * 110)
  for (let k = 0; k < bubbles; k++) {
    const at = Math.floor(r() * n)
    const f = 350 * Math.pow(5, r()) // 350–1750 Hz
    tone(r() < 0.5 ? L : R, at, f, f * (1.4 + r() * 0.6), 0.008 + r() * 0.014, 0.08 + 0.3 * Math.pow(r(), 2), sr)
  }
}

function noise(L: Float32Array, R: Float32Array, sr: number, kind: 'rosa' | 'marrone') {
  for (const [ch, seed] of [[L, 9], [R, 10]] as const) {
    const rr = rng(seed * 7)
    if (kind === 'rosa') { const p = pinkGen(rr); for (let i = 0; i < ch.length; i++) ch[i] = p() * 0.9 }
    else { const b = brownGen(rr), lp = biquad('lp', 450, 0.7, sr); for (let i = 0; i < ch.length; i++) ch[i] = lp(b()) * 1.1 }
  }
}

const LENGTH: Record<ScapeKey, number> = { pioggia: 12, onde: 36, fuoco: 16, ruscello: 12, rosa: 8, marrone: 8 }

/** Render a loopable stereo soundscape. */
export function renderScape(key: ScapeKey, sr = 32000): [Float32Array<ArrayBuffer>, Float32Array<ArrayBuffer>] {
  const fade = Math.floor(sr * (key === 'onde' ? 4 : 1))
  const n = Math.floor(LENGTH[key] * sr)
  const L = new Float32Array(n + fade), R = new Float32Array(n + fade)
  const r = rng(key.length * 7919 + key.charCodeAt(0))
  if (key === 'pioggia') rain(L, R, sr, r)
  else if (key === 'onde') waves(L, R, sr, r)
  else if (key === 'fuoco') fire(L, R, sr, r)
  else if (key === 'ruscello') stream(L, R, sr, r)
  else noise(L, R, sr, key)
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
