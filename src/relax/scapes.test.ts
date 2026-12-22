import { describe, expect, it } from 'vitest'
import { renderScape, type ScapeKey } from './scapes'

const SR = 32000
const stats = (x: Float32Array) => {
  let m2 = 0, m4 = 0
  for (const v of x) { m2 += v * v; m4 += v ** 4 }
  m2 /= x.length; m4 /= x.length
  return { rms: Math.sqrt(m2), kurt: m4 / (m2 * m2) - 3 }
}
// loudness every 50 ms: how much the sound swells and drops
const swell = (x: Float32Array) => {
  const hop = SR / 20, env: number[] = []
  for (let i = 0; i + hop <= x.length; i += hop) { let s = 0; for (let j = 0; j < hop; j++) s += x[i + j] ** 2; env.push(Math.sqrt(s / hop)) }
  const mean = env.reduce((a, b) => a + b, 0) / env.length
  return Math.sqrt(env.reduce((a, b) => a + (b - mean) ** 2, 0) / env.length) / mean
}

describe('soundscapes', () => {
  const r = Object.fromEntries((['pioggia', 'onde', 'fuoco', 'ruscello', 'rosa', 'marrone'] as ScapeKey[]).map((k) => [k, renderScape(k, SR)[0]]))
  it('all have the same loudness and stay in range', () => {
    for (const x of Object.values(r)) {
      expect(stats(x).rms).toBeGreaterThan(0.1)
      expect(stats(x).rms).toBeLessThan(0.22)
      let peak = 0
      for (const v of x) peak = Math.max(peak, Math.abs(v))
      expect(peak).toBeLessThanOrEqual(0.9)
    }
  })
  it('waves swell and pull back, the noises stay flat', () => {
    expect(swell(r.onde)).toBeGreaterThan(0.45)
    expect(swell(r.rosa)).toBeLessThan(0.25)
    expect(swell(r.marrone)).toBeLessThan(0.25)
  })
  it('fire and rain are made of small events (spiky), noise is not', () => {
    expect(stats(r.fuoco).kurt).toBeGreaterThan(2)
    expect(stats(r.rosa).kurt).toBeLessThan(0.5)
  })
  it('loops without a jump at the seam', () => {
    for (const x of Object.values(r)) expect(Math.abs(x[x.length - 1] - x[0])).toBeLessThan(0.5)
  })
})
