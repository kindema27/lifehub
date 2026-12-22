// Sounds to sleep or focus: real nature recordings shipped with the app (work offline), pink and brown noise made here.
// One soundscape at a time; it keeps playing while you move around the app, with a sleep timer that fades out.
import { useSyncExternalStore } from 'react'
import { renderScape, type ScapeKey } from './scapes'

export type SoundKey = 'pioggia' | 'temporale' | 'onde' | 'ruscello' | 'camino' | 'vento' | 'uccelli' | 'grilli' | 'caffe' | ScapeKey

/** Real recordings (CC0, public domain or CC BY, see CREDITS) in public/sounds, looped without a seam;
 *  pink and brown noise are made on the phone. */
export const SOUNDS: { key: SoundKey; label: string; hint: string; group: 'dormire' | 'concentrarsi' }[] = [
  { key: 'pioggia', label: 'Pioggia', hint: 'Pioggia fitta e costante', group: 'dormire' },
  { key: 'temporale', label: 'Temporale', hint: 'Pioggia con tuoni lontani', group: 'dormire' },
  { key: 'onde', label: 'Onde', hint: 'Il mare sulla riva', group: 'dormire' },
  { key: 'ruscello', label: 'Ruscello', hint: 'Acqua che scorre tra i sassi', group: 'dormire' },
  { key: 'camino', label: 'Camino', hint: 'Legna che scoppietta', group: 'dormire' },
  { key: 'grilli', label: 'Notte d\'estate', hint: 'Grilli nella notte', group: 'dormire' },
  { key: 'vento', label: 'Vento', hint: 'Vento tra gli alberi', group: 'dormire' },
  { key: 'uccelli', label: 'Bosco', hint: 'Uccelli al mattino', group: 'concentrarsi' },
  { key: 'caffe', label: 'Caffetteria', hint: 'Voci e tazze in sottofondo', group: 'concentrarsi' },
  { key: 'rosa', label: 'Rumore rosa', hint: 'Copre le voci', group: 'concentrarsi' },
  { key: 'marrone', label: 'Rumore marrone', hint: 'Profondo e caldo', group: 'concentrarsi' },
]

/** Where each recording comes from (via the Blanket project, which edited some of them as loops). */
export const CREDITS: { key: SoundKey; title: string; author: string; license: string; url: string }[] = [
  { key: 'pioggia', title: 'Rain', author: 'alex36917, modificato da Porrumentzio', license: 'CC BY 4.0', url: 'https://freesound.org/people/alex36917/sounds/524605/' },
  { key: 'temporale', title: 'Storm', author: 'Digifish music, modificato da Porrumentzio', license: 'CC BY', url: 'https://freesound.org/people/digifishmusic/sounds/41739/' },
  { key: 'onde', title: 'Waves', author: 'Luftrum, modificato da Porrumentzio', license: 'CC BY', url: 'https://freesound.org/people/Luftrum/sounds/48412/' },
  { key: 'ruscello', title: 'Stream', author: 'gluckose', license: 'CC0', url: 'https://freesound.org/people/gluckose/sounds/333987/' },
  { key: 'camino', title: 'Fireplace', author: 'ezwa', license: 'Pubblico dominio', url: 'https://soundbible.com/1543-Fireplace.html' },
  { key: 'grilli', title: 'Crickets Chirping At Night', author: 'Lisa Redfern', license: 'Pubblico dominio', url: 'https://soundbible.com/2083-Crickets-Chirping-At-Night.html' },
  { key: 'vento', title: 'Wind', author: 'felix.blume, modificato da Porrumentzio', license: 'CC0', url: 'https://freesound.org/people/felix.blume/sounds/217506/' },
  { key: 'uccelli', title: 'Birds', author: 'kvgarlic, modificato da Porrumentzio', license: 'CC0', url: 'https://freesound.org/people/kvgarlic/sounds/156826/' },
  { key: 'caffe', title: 'Restaurant Ambiance', author: 'stephan', license: 'Pubblico dominio', url: 'https://soundbible.com/1664-Restaurant-Ambiance.html' },
]

interface State { key: SoundKey | null; until: number | null; volume: number; since: number; loading: boolean; error?: string }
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

/** Load once (recordings from the app's files, noise rendered here), then reuse. */
async function bufferFor(a: AudioContext, key: SoundKey): Promise<AudioBuffer> {
  const hit = cache.get(key)
  if (hit) return hit
  let buf: AudioBuffer
  if (key === 'rosa' || key === 'marrone') {
    await new Promise((ok) => setTimeout(ok, 30)) // let the "preparing" state show first
    const [L, R] = renderScape(key, SR)
    buf = a.createBuffer(2, L.length, SR)
    buf.copyToChannel(L, 0)
    buf.copyToChannel(R, 1)
  } else {
    const res = await fetch(`${import.meta.env.BASE_URL}sounds/${key}.ogg`)
    if (!res.ok) throw new Error('missing')
    buf = await a.decodeAudioData(await res.arrayBuffer())
  }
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
  set({ key, loading: true, error: undefined, until: minutes ? Date.now() + minutes * 60_000 : null, since: state.since || Date.now() })
  let buf: AudioBuffer
  try {
    buf = await bufferFor(a, key)
  } catch {
    set({ key: null, loading: false, until: null, since: 0, error: 'Questo suono non si riesce a riprodurre su questo dispositivo.' })
    return
  }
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
