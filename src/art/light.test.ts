import { describe, expect, it } from 'vitest'
import { phaseAt, sceneLight, seasonAt } from './light'

const at = (s: string) => new Date(s)

describe('header light', () => {
  it('follows the hour with the month', () => {
    expect(phaseAt(at('2026-12-22T03:00'))).toBe('notte')
    expect(phaseAt(at('2026-12-22T08:30'))).toBe('alba')
    expect(phaseAt(at('2026-12-22T12:00'))).toBe('giorno')
    expect(phaseAt(at('2026-12-22T16:00'))).toBe('tramonto')
    expect(phaseAt(at('2026-12-22T19:00'))).toBe('notte')
    // in June 19:00 is still day
    expect(phaseAt(at('2026-06-20T19:00'))).toBe('giorno')
    expect(phaseAt(at('2026-06-20T20:30'))).toBe('tramonto')
  })
  it('knows the season', () => {
    expect(seasonAt(at('2026-01-10T12:00'))).toBe('inverno')
    expect(seasonAt(at('2026-04-10T12:00'))).toBe('primavera')
    expect(seasonAt(at('2026-07-10T12:00'))).toBe('estate')
    expect(seasonAt(at('2026-10-10T12:00'))).toBe('autunno')
  })
  it('plain daylight adds no overlay', () => {
    expect(sceneLight(at('2026-07-10T12:00')).overlay).toBe('')
    expect(sceneLight(at('2026-12-22T21:00')).snow).toBe(true)
  })
})
