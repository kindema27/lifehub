// Sleep regularity from the watch: how much, and how steady bedtime and wake-up are.
// Times are minutes from 18:00 of the evening before, so 23:30 and 00:30 sit next to each other.
export interface Night { date: string; min: number; start: string; end: string }

const fromSix = (iso: string) => {
  const d = new Date(iso)
  const m = d.getHours() * 60 + d.getMinutes()
  return (m - 18 * 60 + 1440) % 1440
}
export const clockOf = (fromSixMin: number) => {
  const m = Math.round(fromSixMin + 18 * 60) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length
const sd = (xs: number[]) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) }

export interface SleepStats {
  nights: number
  avgMin: number
  bedtime: number // minutes from 18:00
  wake: number
  bedSd: number // minutes
  wakeSd: number
  /** difference of mid-sleep between free days (Sat/Sun mornings) and working days, minutes */
  jetlag: number | null
  score: number // 0–100, higher = more regular
  advice: string[]
}

export function sleepStats(list: Night[]): SleepStats | null {
  const ok = list.filter((n) => n.min >= 180 && n.min <= 840 && n.start && n.end)
  if (ok.length < 4) return null
  const beds = ok.map((n) => fromSix(n.start))
  const wakes = ok.map((n) => fromSix(n.end))
  const mid = ok.map((_, i) => (beds[i] + wakes[i]) / 2)
  const free = ok.map((n) => [0, 6].includes(new Date(n.date + 'T12:00').getDay()))
  const midFree = mid.filter((_, i) => free[i]), midWork = mid.filter((_, i) => !free[i])
  const jetlag = midFree.length && midWork.length ? Math.round(mean(midFree) - mean(midWork)) : null
  const bedSd = Math.round(sd(beds)), wakeSd = Math.round(sd(wakes))
  const avgMin = Math.round(mean(ok.map((n) => n.min)))
  // regularity: 100 when bedtime/wake-up vary less than 15 min, 0 from about 2 hours
  const spread = (bedSd + wakeSd) / 2
  const score = Math.max(0, Math.min(100, Math.round(100 - ((spread - 15) / 105) * 100)))
  const advice: string[] = []
  if (avgMin < 420) advice.push(`Dormi in media ${Math.floor(avgMin / 60)} h ${avgMin % 60} min: per la maggior parte degli adulti servono almeno 7 ore.`)
  if (bedSd > 45) advice.push(`L'ora in cui ti addormenti cambia molto (±${bedSd} min): prova a puntare a ${clockOf(mean(beds))} anche nel fine settimana.`)
  if (wakeSd > 45) advice.push(`La sveglia varia di ±${wakeSd} min: alzarsi sempre alla stessa ora è il modo più semplice per regolarizzare il sonno.`)
  if (jetlag != null && jetlag > 60) advice.push(`Nel fine settimana dormi spostato di circa ${Math.round(jetlag / 6) / 10} ore: è un piccolo "jet lag" ogni lunedì.`)
  if (!advice.length) advice.push('Orari regolari e ore sufficienti: continua così.')
  return { nights: ok.length, avgMin, bedtime: Math.round(mean(beds)), wake: Math.round(mean(wakes)), bedSd, wakeSd, jetlag, score, advice }
}
