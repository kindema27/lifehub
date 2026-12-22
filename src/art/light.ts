// The header photo follows the real light: dawn, day, golden hour, night, and the season.
// Sunrise/sunset are approximate for northern Italy (local time, 15th of each month).
const SUNRISE = [7.9, 7.4, 6.6, 6.7, 6.0, 5.6, 5.8, 6.3, 6.9, 7.4, 7.1, 7.7]
const SUNSET = [17.0, 17.6, 18.2, 19.9, 20.5, 21.0, 21.0, 20.4, 19.6, 18.6, 17.0, 16.7]

export type Phase = 'notte' | 'alba' | 'giorno' | 'tramonto'
export type Season = 'inverno' | 'primavera' | 'estate' | 'autunno'

export function phaseAt(d: Date): Phase {
  const h = d.getHours() + d.getMinutes() / 60
  const rise = SUNRISE[d.getMonth()], set = SUNSET[d.getMonth()]
  if (h < rise - 0.5 || h >= set + 0.75) return 'notte'
  if (h < rise + 1.25) return 'alba'
  if (h >= set - 1.25) return 'tramonto'
  return 'giorno'
}

export function seasonAt(d: Date): Season {
  const m = d.getMonth()
  return m === 11 || m <= 1 ? 'inverno' : m <= 4 ? 'primavera' : m <= 7 ? 'estate' : 'autunno'
}

const SEASON_FILTER: Record<Season, string> = {
  inverno: 'saturate(.86) hue-rotate(-6deg)',
  primavera: 'saturate(1.06) brightness(1.02)',
  estate: 'saturate(1.12) brightness(1.03)',
  autunno: 'saturate(1.04) sepia(.12)',
}
const PHASE: Record<Phase, { filter: string; overlay: string }> = {
  notte: { filter: 'brightness(.62) saturate(.75)', overlay: 'linear-gradient(180deg, rgb(12 16 52 / .55), rgb(20 24 70 / .25) 70%, transparent)' },
  alba: { filter: 'brightness(1.02)', overlay: 'linear-gradient(180deg, rgb(255 170 190 / .28), rgb(255 214 170 / .14) 60%, transparent)' },
  giorno: { filter: '', overlay: '' },
  tramonto: { filter: 'saturate(1.1)', overlay: 'linear-gradient(180deg, rgb(255 120 60 / .3), rgb(255 170 90 / .16) 60%, transparent)' },
}

/** CSS for the header photo at this moment. */
export function sceneLight(d = new Date()) {
  const phase = phaseAt(d), season = seasonAt(d)
  return { phase, season, filter: [SEASON_FILTER[season], PHASE[phase].filter].filter(Boolean).join(' '), overlay: PHASE[phase].overlay, snow: season === 'inverno' && d.getMonth() !== 2 }
}
