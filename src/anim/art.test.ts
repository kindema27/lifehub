import { describe, expect, it } from 'vitest'
import ART from './art.json'
import { timeline } from './art'

type A = Parameters<typeof timeline>[0]
const arts = ART as Record<string, A>

describe('timeline', () => {
  it('goes forth and back through every frame with positive durations', () => {
    for (const [k, a] of Object.entries(arts)) {
      const t = timeline(a)
      expect(t.length, k).toBe(a.n > 1 ? 2 * a.n - 2 : 1)
      expect(new Set(t.map((s) => s.frame)).size, k).toBe(a.n)
      for (const s of t) expect(s.ms, k).toBeGreaterThan(0)
    }
  })
  it('fades only between drawn positions without in-betweens', () => {
    for (const a of Object.values(arts)) {
      for (const s of timeline(a)) if (s.fade) expect(a.keys).toContain(s.frame)
      if (a.n > a.keys.length) expect(timeline(a).some((s) => !a.keys.includes(s.frame))).toBe(true)
    }
  })
})
