// Pure calculations: weight, BMI, water. Covered by calc.test.ts.

export const DAY_MS = 86_400_000

export function dateKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function round(n: number, digits = 1) {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

// ---------- BMI (WHO adult classes) ----------

export function bmi(kg: number, heightCm: number): number {
  const m = heightCm / 100
  return kg / (m * m)
}

export interface BmiClass {
  key: string
  label: string
  min: number
  max: number
  color: string
}

export const BMI_CLASSES: BmiClass[] = [
  { key: 'under', label: 'Sottopeso', min: 0, max: 18.5, color: '#7aa6c2' },
  { key: 'normal', label: 'Normopeso', min: 18.5, max: 25, color: '#2f8f5b' },
  { key: 'over', label: 'Sovrappeso', min: 25, max: 30, color: '#d9a400' },
  { key: 'ob1', label: 'Obesità classe I', min: 30, max: 35, color: '#e07a3f' },
  { key: 'ob2', label: 'Obesità classe II', min: 35, max: 40, color: '#d0425f' },
  { key: 'ob3', label: 'Obesità classe III', min: 40, max: Infinity, color: '#9b2c2c' },
]

export function bmiClass(value: number): BmiClass {
  return BMI_CLASSES.find((c) => value >= c.min && value < c.max) ?? BMI_CLASSES[BMI_CLASSES.length - 1]
}

// ---------- Weight trend ----------

export interface Point {
  t: number // epoch ms
  kg: number
}

/** Trailing moving average: mean of all entries within `days` before (and at) each point. */
export function movingAverage(points: Point[], days = 7): (Point & { ma: number })[] {
  const sorted = [...points].sort((a, b) => a.t - b.t)
  return sorted.map((p, i) => {
    let sum = 0
    let n = 0
    for (let j = i; j >= 0 && p.t - sorted[j].t < days * DAY_MS; j--) {
      sum += sorted[j].kg
      n++
    }
    return { ...p, ma: sum / n }
  })
}

/** Moving-average value at time t (uses entries in the `days` window ending at t). */
export function maAt(points: Point[], t: number, days = 7): number | null {
  const win = points.filter((p) => p.t <= t && t - p.t < days * DAY_MS)
  if (!win.length) return null
  return win.reduce((s, p) => s + p.kg, 0) / win.length
}

/**
 * Change of the 7-day average over the last `days` days.
 * Compares the average now with the average `days` ago. null if not enough history.
 */
export function change(points: Point[], days: number, now = Date.now()): number | null {
  if (points.length < 2) return null
  const first = Math.min(...points.map((p) => p.t))
  if (now - first < days * DAY_MS * 0.8) return null
  const a = maAt(points, now)
  const b = maAt(points, now - days * DAY_MS)
  if (a == null || b == null) return null
  return a - b
}

/** Least-squares slope in kg/week over the last `lookbackDays`. */
export function weeklyRate(points: Point[], lookbackDays = 30, now = Date.now()): number | null {
  const win = points.filter((p) => now - p.t <= lookbackDays * DAY_MS)
  if (win.length < 3) return null
  const span = Math.max(...win.map((p) => p.t)) - Math.min(...win.map((p) => p.t))
  if (span < 7 * DAY_MS) return null
  const xs = win.map((p) => p.t / (7 * DAY_MS))
  const ys = win.map((p) => p.kg)
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length
  const my = ys.reduce((s, y) => s + y, 0) / ys.length
  let num = 0
  let den = 0
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - mx) * (ys[i] - my)
    den += (xs[i] - mx) ** 2
  }
  return den === 0 ? null : num / den
}

// ---------- Water ----------

export interface WaterGoalInput {
  weightKg: number | null
  sex: 'M' | 'F' | null
  mlPerKg: number
  perTrainingHourMl: number
  hotExtraMl: number
  trainingMin: number
  hot: boolean
}

export interface WaterGoal {
  base: number
  training: number
  hot: number
  total: number
  fromWeight: boolean
}

/** Rounded to 50 ml. Without a weight, falls back to EFSA total-water reference (2.5 L M / 2.0 L F). */
export function waterGoal(i: WaterGoalInput): WaterGoal {
  const r50 = (n: number) => Math.round(n / 50) * 50
  const fromWeight = i.weightKg != null && i.weightKg > 0
  const base = fromWeight ? r50(i.weightKg! * i.mlPerKg) : i.sex === 'F' ? 2000 : 2500
  const training = r50((i.trainingMin / 60) * i.perTrainingHourMl)
  const hot = i.hot ? r50(i.hotExtraMl) : 0
  return { base, training, hot, total: base + training + hot, fromWeight }
}

export function effectiveMl(logs: { ml: number; coef: number }[]): number {
  return Math.round(logs.reduce((s, l) => s + l.ml * l.coef, 0))
}

export function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(':').map(Number)
  return h * 60 + (m || 0)
}

export interface ReminderInput {
  now: Date
  start: string
  end: string
  dose: number
  goal: number
  drunk: number
}

/**
 * Adaptive reminder times for the rest of today.
 * - interval = minutes left in the window / doses still needed (clamped 20–120 min)
 * - if ahead of the linear pace by at least one dose, the first reminder is pushed one interval later
 * - nothing after the end of the window; nothing once the goal is reached
 */
export function reminderTimes(i: ReminderInput): Date[] {
  const nowMin = i.now.getHours() * 60 + i.now.getMinutes()
  const s = hmToMinutes(i.start)
  const e = hmToMinutes(i.end)
  const remaining = i.goal - i.drunk
  if (remaining <= 0 || nowMin >= e || e <= s) return []
  const from = Math.max(nowMin, s)
  const left = e - from
  const doses = Math.ceil(remaining / i.dose)
  const interval = Math.min(120, Math.max(20, Math.floor(left / doses)))
  const expected = nowMin <= s ? 0 : (i.goal * (nowMin - s)) / (e - s)
  const ahead = i.drunk - expected >= i.dose
  let t = nowMin < s ? s : from + interval
  if (ahead) t += interval
  const out: Date[] = []
  const base = new Date(i.now)
  base.setHours(0, 0, 0, 0)
  while (t <= e - 10 && out.length < doses && out.length < 40) {
    out.push(new Date(base.getTime() + t * 60_000))
    t += interval
  }
  return out
}

/** First reminder for tomorrow: start of window + an even split of the base goal. */
export function firstReminderTomorrow(now: Date, start: string, end: string, dose: number, goal: number): Date {
  const s = hmToMinutes(start)
  const e = hmToMinutes(end)
  const interval = Math.min(120, Math.max(20, Math.floor((e - s) / Math.ceil(goal / dose))))
  const d = new Date(now)
  d.setHours(0, 0, 0, 0)
  return new Date(d.getTime() + DAY_MS + (s + interval) * 60_000)
}
