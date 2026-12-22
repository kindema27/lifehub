import { describe, expect, it } from 'vitest'
import { clockOf, sleepStats, type Night } from './sleep'

const night = (date: string, bed: string, wake: string): Night => {
  const prev = new Date(date + 'T12:00'); prev.setDate(prev.getDate() - 1)
  const b = bed >= '18:00' ? `${prev.toISOString().slice(0, 10)}T${bed}` : `${date}T${bed}`
  const start = new Date(b).toISOString(), end = new Date(`${date}T${wake}`).toISOString()
  return { date, start, end, min: (Date.parse(end) - Date.parse(start)) / 60000 }
}

describe('sleep regularity', () => {
  it('regular nights score high', () => {
    const s = sleepStats(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'].map((d) => night(d, '23:30', '07:30')))!
    expect(clockOf(s.bedtime)).toBe('23:30')
    expect(clockOf(s.wake)).toBe('07:30')
    expect(s.avgMin).toBe(480)
    expect(s.score).toBe(100)
    expect(s.advice[0]).toMatch(/continua/)
  })
  it('handles bedtimes across midnight and weekend shifts', () => {
    const s = sleepStats([
      night('2026-12-14', '23:45', '07:00'), night('2026-12-15', '00:15', '07:00'), night('2026-12-16', '23:50', '07:00'),
      night('2026-12-17', '00:10', '07:00'), night('2026-12-19', '02:30', '10:30'), night('2026-12-20', '02:00', '10:00'),
    ])!
    expect(clockOf(s.bedtime)).toMatch(/^00:/)
    expect(s.jetlag).toBeGreaterThan(120)
    expect(s.advice.join(' ')).toMatch(/jet lag/)
    expect(s.score).toBeLessThan(80)
  })
  it('needs a few nights', () => {
    expect(sleepStats([night('2026-12-14', '23:00', '07:00')])).toBeNull()
  })
})
