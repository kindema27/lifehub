import { Capacitor } from '@capacitor/core'
import { LifeHub } from '../native/plugin'
// Soft sounds made with Web Audio (no files): chimes, pops, a breathing tone.
let ctx: AudioContext | null = null
function ac(): AudioContext | null {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** A soft bell-like tone. */
export function chime(freq = 528, volume = 0.12, duration = 1.6) {
  const a = ac()
  if (!a) return
  const t = a.currentTime
  const o = a.createOscillator()
  const o2 = a.createOscillator()
  const gn = a.createGain()
  o.type = 'sine'
  o2.type = 'sine'
  o.frequency.value = freq
  o2.frequency.value = freq * 2.01
  gn.gain.setValueAtTime(0, t)
  gn.gain.linearRampToValueAtTime(volume, t + 0.02)
  gn.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  const g2 = a.createGain()
  g2.gain.value = 0.25
  o.connect(gn)
  o2.connect(g2).connect(gn)
  gn.connect(a.destination)
  o.start(t)
  o2.start(t)
  o.stop(t + duration)
  o2.stop(t + duration)
}

/** Short bubble pop. */
export function pop() {
  const a = ac()
  if (!a) return
  const t = a.currentTime
  const o = a.createOscillator()
  const gn = a.createGain()
  o.type = 'triangle'
  o.frequency.setValueAtTime(420 + Math.random() * 180, t)
  o.frequency.exponentialRampToValueAtTime(90, t + 0.08)
  gn.gain.setValueAtTime(0.18, t)
  gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.1)
  o.connect(gn).connect(a.destination)
  o.start(t)
  o.stop(t + 0.12)
}

const PENTA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784]
export const randomNote = () => PENTA[Math.floor(Math.random() * PENTA.length)]

/** Vibration: native on the Android app (the WebView ignores navigator.vibrate), browser API elsewhere. */
export function buzz(ms: number | number[] = 12) {
  const pattern = Array.isArray(ms) ? ms : [ms]
  if (Capacitor.isNativePlatform()) {
    void LifeHub.vibrate({ pattern }).catch(() => undefined)
    return
  }
  try {
    navigator.vibrate?.(ms)
  } catch {
    /* not supported */
  }
}
