// Today's forecast (Open-Meteo: free, no key) for the city chosen in Acqua, to raise the water goal
// on hot days by itself. Kept on the phone; nothing about the person leaves except the city's coordinates.
import { useSyncExternalStore } from 'react'
import { getSetting, setSetting } from '../settings'

let version = 0
const subs = new Set<() => void>()
/** Changes when a new forecast arrives (the water goal depends on it). */
export const useForecastVersion = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => version)
const bump = () => { version++; subs.forEach((f) => f()) }

export interface City { name: string; lat: number; lon: number }
interface Forecast { lat: number; lon: number; fetchedAt: number; max: Record<string, number> }
const KEY = 'lifehub-weather'

export function forecast(): Forecast | null {
  try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Forecast | null } catch { return null }
}

/** Highest temperature expected on that day (°C), if known. */
export function maxTemp(day: string): number | null {
  const f = forecast()
  return f?.max[day] ?? null
}

export async function searchCity(q: string): Promise<(City & { label: string })[]> {
  if (q.trim().length < 2) return []
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.trim())}&count=6&language=it&format=json`)
  if (!r.ok) return []
  const j = (await r.json()) as { results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[] }
  return (j.results ?? []).map((x) => ({ name: x.name, lat: x.latitude, lon: x.longitude, label: [x.name, x.admin1, x.country].filter(Boolean).join(', ') }))
}

/** Fetch the next days' highs when the stored ones are older than 3 hours. True when something changed. */
export async function refreshForecast(force = false): Promise<boolean> {
  const w = await getSetting('water')
  if (!w.city || w.autoHot === false) return false
  const f = forecast()
  const same = f && f.lat === w.city.lat && f.lon === w.city.lon
  if (!force && same && Date.now() - f.fetchedAt < 3 * 3600_000) return false
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${w.city.lat}&longitude=${w.city.lon}&daily=temperature_2m_max&timezone=auto&forecast_days=3`)
    if (!r.ok) return false
    const j = (await r.json()) as { daily?: { time: string[]; temperature_2m_max: number[] } }
    const max: Record<string, number> = {}
    j.daily?.time.forEach((d, i) => { max[d] = j.daily!.temperature_2m_max[i] })
    localStorage.setItem(KEY, JSON.stringify({ lat: w.city.lat, lon: w.city.lon, fetchedAt: Date.now(), max } satisfies Forecast))
    bump()
    return true
  } catch {
    return false // offline: keep the old forecast
  }
}

export async function setCity(c: City | null) {
  await setSetting('water', { city: c ?? undefined })
  if (!c) { localStorage.removeItem(KEY); bump() }
  else await refreshForecast(true)
}

/** Is the day hot? The person's own choice wins; otherwise the forecast decides. */
export function isHot(explicit: boolean | null | undefined, day: string, w: { autoHot?: boolean; hotFrom?: number; city?: City }): boolean {
  if (explicit != null) return explicit
  if (w.autoHot === false || !w.city) return false
  const t = maxTemp(day)
  return t != null && t >= (w.hotFrom ?? 28)
}
