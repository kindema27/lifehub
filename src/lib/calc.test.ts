import { describe, expect, it } from 'vitest'
import {
  DAY_MS,
  bmi,
  bmiClass,
  change,
  effectiveMl,
  movingAverage,
  reminderTimes,
  waterGoal,
  weeklyRate,
} from './calc'

describe('BMI', () => {
  it('computes and classifies', () => {
    expect(bmi(80, 180)).toBeCloseTo(24.69, 2)
    expect(bmiClass(18.4).key).toBe('under')
    expect(bmiClass(18.5).key).toBe('normal')
    expect(bmiClass(24.99).key).toBe('normal')
    expect(bmiClass(25).key).toBe('over')
    expect(bmiClass(30).key).toBe('ob1')
    expect(bmiClass(35).key).toBe('ob2')
    expect(bmiClass(52).key).toBe('ob3')
  })
})

describe('weight trend', () => {
  const t0 = Date.UTC(2026, 0, 1)
  const pts = Array.from({ length: 31 }, (_, d) => ({ t: t0 + d * DAY_MS, kg: 90 - d * 0.1 }))

  it('moving average uses a 7-day trailing window', () => {
    const ma = movingAverage(pts)
    expect(ma[0].ma).toBe(90)
    expect(ma[6].ma).toBeCloseTo(89.7, 5) // mean of 90..89.4
  })

  it('change over 7 days of the average', () => {
    expect(change(pts, 7, t0 + 30 * DAY_MS)).toBeCloseTo(-0.7, 5)
  })

  it('weekly rate from regression', () => {
    expect(weeklyRate(pts, 30, t0 + 30 * DAY_MS)).toBeCloseTo(-0.7, 5)
  })

  it('needs history', () => {
    expect(change(pts.slice(0, 2), 30, t0 + DAY_MS)).toBeNull()
  })
})

describe('water', () => {
  const base = { mlPerKg: 35, perTrainingHourMl: 500, hotExtraMl: 500, trainingMin: 0, hot: false, sex: 'M' as const }
  it('goal from weight, rounded to 50', () => {
    expect(waterGoal({ ...base, weightKg: 80 }).total).toBe(2800)
    expect(waterGoal({ ...base, weightKg: 81 }).total).toBe(2850) // 2835 -> 2850
  })
  it('adds training and heat', () => {
    const g = waterGoal({ ...base, weightKg: 80, trainingMin: 90, hot: true })
    expect(g.training).toBe(750)
    expect(g.hot).toBe(500)
    expect(g.total).toBe(4050)
  })
  it('falls back without weight', () => {
    expect(waterGoal({ ...base, weightKg: null }).total).toBe(2500)
    expect(waterGoal({ ...base, weightKg: null, sex: 'F' }).total).toBe(2000)
  })
  it('effective ml applies coefficients', () => {
    expect(effectiveMl([{ ml: 150, coef: 1 }, { ml: 100, coef: 0.8 }])).toBe(230)
  })
})

describe('reminders', () => {
  const at = (h: number, m = 0) => new Date(2026, 10, 19, h, m)
  const common = { start: '09:00', end: '23:00', dose: 150, goal: 2800 }

  it('before the window: first reminder at start, spread across the day', () => {
    const r = reminderTimes({ ...common, now: at(7), drunk: 0 })
    expect(r[0].getHours()).toBe(9)
    expect(r.length).toBeGreaterThan(10)
    expect(r[r.length - 1].getHours()).toBeLessThan(23)
  })

  it('none after the window or when goal reached', () => {
    expect(reminderTimes({ ...common, now: at(23, 30), drunk: 0 })).toEqual([])
    expect(reminderTimes({ ...common, now: at(15), drunk: 2800 })).toEqual([])
  })

  it('behind pace -> shorter interval than ahead of pace', () => {
    const behind = reminderTimes({ ...common, now: at(16), drunk: 500 })
    const ahead = reminderTimes({ ...common, now: at(16), drunk: 2200 })
    const gap = (r: Date[]) => (r[1].getTime() - r[0].getTime()) / 60000
    expect(gap(behind)).toBeLessThan(gap(ahead))
    // ahead of pace: first reminder skipped one interval
    expect((ahead[0].getTime() - at(16).getTime()) / 60000).toBe(2 * gap(ahead))
  })
})
