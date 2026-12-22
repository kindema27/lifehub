// Data hooks and actions shared by pages.
import { isShown } from './sections'
import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId, softDelete, type WaterLog, type WeightEntry } from './db'
import { DAY_MS, dateKey, effectiveMl, reminderTimes, waterGoal, firstReminderTomorrow, type Point } from './lib/calc'
import { allDrinks, getSetting, useSetting } from './settings'
import { isHot, useForecastVersion } from './lib/weather'
import { scheduleWater } from './lib/notify'

// ---------- weights ----------

export function useWeights(): WeightEntry[] {
  return (
    useLiveQuery(async () => alive(await db.weights.orderBy('at').toArray()), []) ?? []
  )
}

export const toPoints = (w: WeightEntry[]): Point[] => w.map((e) => ({ t: new Date(e.at).getTime(), kg: e.kg }))

export async function addWeight(kg: number, at: Date = new Date(), note = '') {
  await db.weights.put({ id: newId(), at: at.toISOString(), kg, note, updatedAt: Date.now() })
  await refreshWaterReminders()
}

export async function updateWeight(id: string, patch: Partial<Pick<WeightEntry, 'kg' | 'at' | 'note'>>) {
  await db.weights.update(id, { ...patch, updatedAt: Date.now() })
}

export const deleteWeight = (id: string) => softDelete(db.weights, id)

async function latestWeightKg(): Promise<number | null> {
  const rows = alive(await db.weights.orderBy('at').reverse().limit(5).toArray())
  return rows[0]?.kg ?? null
}

// ---------- water ----------

function dayRange(day: string): [string, string] {
  const [y, m, d] = day.split('-').map(Number)
  const start = new Date(y, m - 1, d)
  return [start.toISOString(), new Date(start.getTime() + DAY_MS).toISOString()]
}

export async function logsOfDay(day: string): Promise<WaterLog[]> {
  const [a, b] = dayRange(day)
  return alive(await db.waterLogs.where('at').between(a, b, true, false).toArray())
}

export async function computeGoalFor(day: string) {
  const [water, profile, meta, kg] = await Promise.all([
    getSetting('water'),
    getSetting('profile'),
    db.dayMeta.get(day),
    latestWeightKg(),
  ])
  return waterGoal({
    weightKg: kg,
    sex: profile.sex,
    mlPerKg: water.mlPerKg,
    perTrainingHourMl: water.perTrainingHourMl,
    hotExtraMl: water.hotExtraMl,
    trainingMin: meta && !meta.deletedAt ? meta.trainingMin : 0,
    hot: isHot(meta && !meta.deletedAt ? meta.hot : null, day, water),
  })
}

export function useWaterToday() {
  const day = dateKey()
  const water = useSetting('water')
  const fv = useForecastVersion()
  const data = useLiveQuery(async () => {
    const [logs, goal, meta] = await Promise.all([logsOfDay(day), computeGoalFor(day), db.dayMeta.get(day)])
    return { logs: logs.sort((a, b) => b.at.localeCompare(a.at)), goal, meta }
  }, [day, water, fv])
  const drunk = effectiveMl(data?.logs ?? [])
  return {
    day,
    loading: !data,
    logs: data?.logs ?? [],
    goal: data?.goal ?? null,
    drunk,
    meta: data?.meta && !data.meta.deletedAt ? data.meta : { trainingMin: 0, hot: null },
  }
}

export async function addWater(ml: number, drinkKey = 'acqua', at: Date = new Date()) {
  const water = await getSetting('water')
  const drinks = allDrinks(water.drinks)
  const drink = drinks.find((d) => d.key === drinkKey) ?? drinks[0]
  await db.waterLogs.put({
    id: newId(),
    at: at.toISOString(),
    ml,
    drink: drink.key,
    coef: drink.coef,
    updatedAt: Date.now(),
  })
  await refreshWaterReminders()
}

export async function deleteWater(id: string) {
  await softDelete(db.waterLogs, id)
  await refreshWaterReminders()
}

export async function setDayMeta(patch: { trainingMin?: number; hot?: boolean | null }, day = dateKey()) {
  const cur = await db.dayMeta.get(day)
  await db.dayMeta.put({
    id: day,
    trainingMin: patch.trainingMin ?? (cur && !cur.deletedAt ? cur.trainingMin : 0),
    hot: patch.hot !== undefined ? patch.hot : cur && !cur.deletedAt ? cur.hot : null,
    updatedAt: Date.now(),
    deletedAt: null,
  })
  await refreshWaterReminders()
}

export async function waterHistory(days = 7) {
  const out: { day: string; ml: number; goal: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = dateKey(new Date(Date.now() - i * DAY_MS))
    const [logs, goal] = await Promise.all([logsOfDay(d), computeGoalFor(d)])
    out.push({ day: d, ml: effectiveMl(logs), goal: goal.total })
  }
  return out
}

/** Recompute today's adaptive reminders (+ tomorrow's first) and hand them to the scheduler. */
export async function refreshWaterReminders(): Promise<Date[]> {
  const water = await getSetting('water')
  const sections = await getSetting('sections')
  if (!water.remindersOn || !isShown(sections.hidden, 'acqua')) {
    await scheduleWater([])
    return []
  }
  const day = dateKey()
  const [logs, goal] = await Promise.all([logsOfDay(day), computeGoalFor(day)])
  const drunk = effectiveMl(logs)
  const now = new Date()
  const times = reminderTimes({ now, start: water.start, end: water.end, dose: water.dose, goal: goal.total, drunk })
  const missing = Math.max(0, goal.total - drunk)
  const reminders = times.map((at, i) => ({
    at,
    ml: water.dose,
    body: `${water.dose} ml · ne mancano circa ${Math.max(water.dose, missing - i * water.dose)} ml`,
  }))
  const tomorrow = await computeGoalFor(dateKey(new Date(Date.now() + DAY_MS)))
  reminders.push({
    ml: water.dose,
    at: firstReminderTomorrow(now, water.start, water.end, water.dose, tomorrow.total),
    body: `Buongiorno! Obiettivo di oggi: ${(tomorrow.total / 1000).toFixed(1)} L`,
  })
  await scheduleWater(reminders)
  return times
}
