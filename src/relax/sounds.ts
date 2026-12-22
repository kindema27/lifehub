// Sounds to sleep or focus, generated on the phone (no files, no network): rain, waves, fire, pink and brown noise.
// One soundscape at a time; it keeps playing while you move around the app, with a sleep timer that fades out.
import { useSyncExternalStore } from 'react'

export type SoundKey = 'pioggia' | 'onde' | 'fuoco' | 'rosa' | 'marrone'
export const SOUNDS: { key: SoundKey; label: string; hint: string }[] = [
  { key: 'pioggia', label: 'Pioggia', hint: 'Fitta e leggera, per addormentarsi' },
  { key: 'onde', label: 'Onde', hint: 'Il mare che va e viene, lento' },
  { key: 'fuoco', label: 'Camino', hint: 'Legna che scoppietta' },
  { key: 'rosa', label: 'Rumore rosa', hint: 'Copre le voci, per concentrarsi' },
  { key: 'marrone', label: 'Rumore marrone', hint: 'Profondo e caldo, per studio e lavoro' },
]

interface State { key: SoundKey | null; until: number | null; volume: number; since: number }
let state: State = { key: null, until: null, volume: 0.6, since: 0 }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useSound = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)

let ctx: AudioContext | null = null
let master: GainNode | null = null
let nodes: AudioNode[] = []
let timers: number[] = []
let endTimer = 0

function noiseBuffer(a: AudioContext, kind: 'white' | 'pink' | 'brown', sec = 8): AudioBuffer {
  const n = a.sampleRate * sec
  const buf = a.createBuffer(2, n, a.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1
      if (kind === 'white') d[i] = w * 0.5
      else if (kind === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926
      } else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5 }
    }
    // soft crossfade at the loop point, so the loop has no click
    const f = Math.floor(a.sampleRate * 0.05)
    for (let i = 0; i < f; i++) { const k = i / f; d[n - f + i] = d[n - f + i] * (1 - k) + d[i] * k }
  }
  return buf
}

function loop(a: AudioContext, buf: AudioBuffer, out: AudioNode) {
  const s = a.createBufferSource()
  s.buffer = buf
  s.loop = true
  s.loopEnd = buf.duration - 0.05
  s.connect(out)
  s.start()
  nodes.push(s)
  return s
}

/** Short bursts (rain drops, fire crackles) at random moments. */
function bursts(every: [number, number], make: () => void) {
  const tick = () => {
    if (!state.key) return
    make()
    timers.push(window.setTimeout(tick, every[0] + Math.random() * (every[1] - every[0])))
  }
  timers.push(window.setTimeout(tick, every[0]))
}

function build(a: AudioContext, key: SoundKey, out: AudioNode) {
  const filt = (type: BiquadFilterType, f: number, q = 0.7) => { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; nodes.push(x); return x }
  const gain = (v: number) => { const g = a.createGain(); g.gain.value = v; nodes.push(g); return g }
  if (key === 'rosa') loop(a, noiseBuffer(a, 'pink'), gain(0.9).connect(out))
  if (key === 'marrone') loop(a, noiseBuffer(a, 'brown'), filt('lowpass', 900).connect(gain(0.9)).connect(out))
  if (key === 'pioggia') {
    loop(a, noiseBuffer(a, 'pink'), filt('highpass', 400).connect(filt('lowpass', 7000)).connect(gain(0.75)).connect(out))
    const white = noiseBuffer(a, 'white', 1)
    const dropOut = filt('bandpass', 3200, 1.2)
    dropOut.connect(gain(0.5)).connect(out)
    bursts([25, 140], () => {
      const s = a.createBufferSource(); s.buffer = white
      const g = a.createGain(); const t = a.currentTime
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 + Math.random() * 0.4, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05)
      s.connect(g).connect(dropOut); s.start(t, Math.random() * 0.8, 0.06)
    })
  }
  if (key === 'onde') {
    const lp = filt('lowpass', 700)
    const swell = gain(0.25)
    loop(a, noiseBuffer(a, 'brown'), lp)
    lp.connect(swell).connect(out)
    // the sea breathes: volume and brightness go up and down every ~11 s
    const lfo = a.createOscillator(); lfo.frequency.value = 0.09
    const depth = a.createGain(); depth.gain.value = 0.22
    lfo.connect(depth).connect(swell.gain)
    const lfo2 = a.createOscillator(); lfo2.frequency.value = 0.09
    const d2 = a.createGain(); d2.gain.value = 450
    lfo2.connect(d2).connect(lp.frequency)
    lfo.start(); lfo2.start(); nodes.push(lfo, depth, lfo2, d2)
    loop(a, noiseBuffer(a, 'pink'), filt('highpass', 2500).connect(gain(0.05)).connect(out))
  }
  if (key === 'fuoco') {
    loop(a, noiseBuffer(a, 'brown'), filt('lowpass', 500).connect(gain(0.7)).connect(out))
    const white = noiseBuffer(a, 'white', 1)
    const hp = filt('highpass', 1500)
    hp.connect(gain(0.6)).connect(out)
    bursts([60, 700], () => {
      const n = 1 + Math.floor(Math.random() * 3)
      for (let i = 0; i < n; i++) {
        const s = a.createBufferSource(); s.buffer = white
        const g = a.createGain(); const t = a.currentTime + i * (0.01 + Math.random() * 0.04)
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2 + Math.random() * 0.6, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02 + Math.random() * 0.03)
        s.connect(g).connect(hp); s.start(t, Math.random() * 0.9, 0.06)
      }
    })
  }
}

function teardown() {
  timers.forEach(clearTimeout); timers = []
  for (const n of nodes) { try { (n as AudioScheduledSourceNode).stop?.() } catch { /* already stopped */ } try { n.disconnect() } catch { /* */ } }
  nodes = []
}

export function playSound(key: SoundKey, minutes: number | null) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { return }
  teardown()
  const a = ctx
  master?.disconnect()
  master = a.createGain()
  master.gain.setValueAtTime(0.0001, a.currentTime)
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, state.volume), a.currentTime + 1.5)
  master.connect(a.destination)
  set({ key, until: minutes ? Date.now() + minutes * 60_000 : null, since: state.since || Date.now() })
  build(a, key, master)
  setTimer(minutes)
}

export function setTimer(minutes: number | null) {
  clearTimeout(endTimer)
  set({ until: minutes ? Date.now() + minutes * 60_000 : null })
  if (minutes) endTimer = window.setTimeout(() => stopSound(30_000), Math.max(0, minutes * 60_000 - 30_000)) // 30 s fade-out at the end
}

export function setVolume(v: number) {
  set({ volume: v })
  if (master && ctx) master.gain.setTargetAtTime(Math.max(0.0002, v), ctx.currentTime, 0.1)
}

export function stopSound(fadeMs = 800) {
  clearTimeout(endTimer)
  // the minutes listened count as relax time
  const min = state.since ? Math.round((Date.now() - state.since) / 60_000) : 0
  if (min >= 1) void import('./data').then((d) => d.logRelax('suoni', min))
  if (master && ctx) {
    const g = master
    g.gain.cancelScheduledValues(ctx.currentTime)
    g.gain.setValueAtTime(Math.max(0.0002, g.gain.value), ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fadeMs / 1000)
    window.setTimeout(() => { if (master === g) { teardown(); g.disconnect(); master = null } }, fadeMs + 50)
  }
  set({ key: null, until: null, since: 0 })
}
