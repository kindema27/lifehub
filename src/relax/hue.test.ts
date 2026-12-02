import { describe, expect, it } from 'vitest'
import { generatePalette, isFixed, levelFor, misplaced, shuffle, solved, swap, tileColors } from './hue'

describe('sfumature', () => {
  const lv = levelFor(0)
  it('one colour per tile, corners match the palette', () => {
    const c = tileColors(lv)
    expect(c).toHaveLength(lv.cols * lv.rows)
    expect(new Set(c).size).toBe(c.length)
    expect(c[0]).toBe('rgb(246,213,194)')
  })
  it('corners are always fixed; harder levels fix fewer tiles', () => {
    const n = lv.cols * lv.rows
    const count = (l: typeof lv) => Array.from({ length: l.cols * l.rows }, (_, i) => isFixed(l, i)).filter(Boolean).length
    expect(isFixed(lv, 0) && isFixed(lv, lv.cols - 1) && isFixed(lv, n - 1)).toBe(true)
    expect(count(levelFor(4))).toBe(4)
    expect(count(levelFor(0))).toBeGreaterThan(count(levelFor(2)))
  })
  it('shuffle keeps fixed tiles, is deterministic and not solved', () => {
    const a = shuffle(lv, 7)
    expect(a).toEqual(shuffle(lv, 7))
    expect(solved(a)).toBe(false)
    a.forEach((id, pos) => { if (isFixed(lv, pos)) expect(id).toBe(pos) })
    expect([...a].sort((x, y) => x - y)).toEqual(a.map((_, i) => i))
  })
  it('swapping back to the right order solves it; fixed tiles refuse', () => {
    let o = shuffle(levelFor(3), 3)
    const l3 = levelFor(3)
    expect(swap(l3, o, 0, 1)).toBe(o)
    while (!solved(o)) {
      const pos = o.findIndex((id, p) => id !== p)
      o = swap(l3, o, pos, o.indexOf(pos))
    }
    expect(misplaced(o)).toBe(0)
  })
  it('is endless: every level after the first ones has a new palette and a valid board', () => {
    const seen = new Set<string>()
    for (let n = 6; n < 200; n++) {
      const l = levelFor(n)
      expect(l.corners.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true)
      const colors = tileColors(l)
      expect(new Set(colors).size).toBe(colors.length) // all tiles distinguishable
      expect(solved(shuffle(l, n))).toBe(false)
      seen.add(l.corners.join())
    }
    expect(seen.size).toBeGreaterThan(190)
    expect(generatePalette(42)).toEqual(generatePalette(42))
    expect(levelFor(1000).cols * levelFor(1000).rows).toBeGreaterThanOrEqual(35)
  })
})
