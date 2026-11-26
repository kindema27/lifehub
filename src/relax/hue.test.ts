import { describe, expect, it } from 'vitest'
import { isFixed, levelFor, misplaced, shuffle, solved, swap, tileColors } from './hue'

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
})
