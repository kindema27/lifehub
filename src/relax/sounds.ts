// Sounds to sleep or focus, rendered on the phone (no files, no network): rain, waves, fire, stream, pink and brown noise.
// One soundscape at a time; it keeps playing while you move around the app, with a sleep timer that fades out.
import { useSyncExternalStore } from 'react'
import { renderScape, type ScapeKey } from './scapes'

export type SoundKey = ScapeKey
export const SOUNDS: { key: SoundKey; label: string; hint: string }[] = [
  { key: 'pioggia', label: 'Pioggia', hint: 'Tante gocce fitte, per addormentarsi' },
  { key: 'onde', label: 'Onde', hint: 'Il mare che sale, si rompe e si ritira' },
  { key: 'fuoco', label: 'Camino', hint: 'Legna che scoppietta' },
  { key: 'ruscello', label: 'Ruscello', hint: 'Acqua che gorgoglia tra i sassi' },
  { key: 'rosa', label: 'Rumore rosa', hint: 'Copre le voci, per concentrarsi' },
  { key: 'marrone', label: 'Rumore marrone', hint: 'Profondo e caldo, per studio e lavoro' },
]

interface State { key: SoundKey | null; until: number | null; volume: number; since: number; loading: boolean }
let state: State = { key: null, until: null, volume: 0.6, since: 0, loading: false }
const subs = new Set<() => void>()
const set = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useSound = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)

let ctx: AudioContext | null = null
let master: GainNode | null = null
let nodes: AudioNode[] = []
let endTimer = 0

const cache = new Map<SoundKey, AudioBuffer>()
const SR = 32000

/** Render once (a fraction of a second, a bit more for rain), then reuse. */
async function bufferFor(a: AudioContext, key: SoundKey): Promise<AudioBuffer> {
  const hit = cache.get(key)
  if (hit) return hit
  await new Promise((ok) => setTimeout(ok, 30)) // let the "preparing" state show first
  const [L, R] = renderScape(key, SR)
  const buf = a.createBuffer(2, L.length, SR)
  buf.copyToChannel(L, 0)
  buf.copyToChannel(R, 1)
  cache.set(key, buf)
  return buf
}

function teardown() {
  for (const n of nodes) { try { (n as AudioScheduledSourceNode).stop?.() } catch { /* already stopped */ } try { n.disconnect() } catch { /* */ } }
  nodes = []
}

export async function playSound(key: SoundKey, minutes: number | null) {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch { return }
  const a = ctx
  set({ key, loading: true, until: minutes ? Date.now() + minutes * 60_000 : null, since: state.since || Date.now() })
  const buf = await bufferFor(a, key)
  if (state.key !== key) return // changed or stopped meanwhile
  teardown()
  master?.disconnect()
  master = a.createGain()
  master.gain.setValueAtTime(0.0001, a.currentTime)
  master.gain.exponentialRampToValueAtTime(Math.max(0.0002, state.volume), a.currentTime + 2)
  master.connect(a.destination)
  const src = a.createBufferSource()
  src.buffer = buf
  src.loop = true
  src.connect(master)
  src.start()
  nodes.push(src)
  set({ loading: false })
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
  set({ key: null, until: null, since: 0, loading: false })
}
