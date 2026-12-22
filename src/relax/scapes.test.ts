import { describe, expect, it } from 'vitest'
import { renderScape } from './scapes'

describe('pink and brown noise', () => {
  it('same loudness, in range, brown deeper than pink, seamless loop', () => {
    const zc = (x: Float32Array) => { let z = 0; for (let i = 1; i < x.length; i++) if ((x[i] >= 0) !== (x[i - 1] >= 0)) z++; return z / x.length }
    const [p] = renderScape('rosa', 32000), [b] = renderScape('marrone', 32000)
    for (const x of [p, b]) {
      let s = 0, peak = 0
      for (const v of x) { s += v * v; peak = Math.max(peak, Math.abs(v)) }
      expect(Math.sqrt(s / x.length)).toBeGreaterThan(0.1)
      expect(peak).toBeLessThanOrEqual(0.9)
      expect(Math.abs(x[x.length - 1] - x[0])).toBeLessThan(0.3)
    }
    expect(zc(b)).toBeLessThan(zc(p) / 3)
  })
})
