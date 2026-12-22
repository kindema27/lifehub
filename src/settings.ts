import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db'
import { DEFAULT_WORK, type WorkSettings } from './work/schedule'
import { DEFAULT_MOBILITY } from './mobility/logic'
import type { MobilitySettings } from './mobility/types'

export type Sex = 'M' | 'F'

export interface Profile {
  name: string
  heightCm: number | null
  birthDate: string | null
  sex: Sex | null
}

export interface DrinkType {
  key: string
  label: string
  coef: number
}

export interface WaterSettings {
  mlPerKg: number
  perTrainingHourMl: number
  hotExtraMl: number
  start: string // HH:MM
  end: string // HH:MM
  dose: number
  doses: number[]
  remindersOn: boolean
  drinks: DrinkType[]
  /** glasses and bottles with their size */
  bottles?: { key: string; label: string; ml: number }[]
  /** city for the forecast: hot days raise the goal by themselves */
  city?: { name: string; lat: number; lon: number }
  autoHot?: boolean
  /** from this many °C the day counts as hot */
  hotFrom?: number
}

export interface SyncSettings {
  url: string
  anonKey: string
  lastPull: number
  lastPush: number
}

export interface NutritionSettings {
  rotationDays: number
  targets: Record<string, number>
  avoidSameLunchDinner: boolean
  excluded: string[]
  favorites: string[]
  /** aisles in the order of my supermarket */
  aisleOrder?: string[]
  /** meal reminders: on/off and time of each meal (HH:MM) */
  mealReminders?: boolean
  mealTimes?: Record<string, string>
  /** daily goals (null = not set) */
  goals?: { kcal: number | null; p: number | null; c: number | null; f: number | null }
}

export interface GymSettings {
  weeklyTarget: number
  incrementKg: number
  defaultRestSec: number
  /** voice at 10 s and beeps at 3-2-1 before the end of the rest */
  restCues?: boolean
  /** suggest warm-up sets before the first working set */
  warmup?: boolean
}

export interface HealthSettings {
  connected: boolean
  lastSync: number
  stepsGoal: number
}

export interface BankSettings {
  validUntil: string | null
  lastSync: string | null
  bankName: string
}

export const DEFAULTS = {
  profile: { name: '', heightCm: null, birthDate: null, sex: null } as Profile,
  water: {
    mlPerKg: 35,
    perTrainingHourMl: 500,
    hotExtraMl: 500,
    start: '09:00',
    end: '23:00',
    dose: 150,
    doses: [150, 250, 500],
    remindersOn: true,
    drinks: [
      { key: 'acqua', label: 'Acqua', coef: 1 },
      { key: 'te', label: 'Tè', coef: 1 },
      { key: 'caffe', label: 'Caffè', coef: 0.8 },
      { key: 'latte', label: 'Latte', coef: 1 },
      { key: 'tisana', label: 'Tisana', coef: 1 },
      { key: 'succo', label: 'Succo', coef: 0.9 },
      { key: 'brodo', label: 'Brodo', coef: 0.9 },
    ],
    bottles: [
      { key: 'bicchiere', label: 'Bicchiere', ml: 200 },
      { key: 'tazza', label: 'Tazza', ml: 250 },
      { key: 'borraccia', label: 'Borraccia', ml: 500 },
      { key: 'bottiglia', label: 'Bottiglia', ml: 1000 },
    ],
    autoHot: true,
    hotFrom: 28,
  } as WaterSettings,
  sync: { url: '', anonKey: '', lastPull: 0, lastPush: 0 } as SyncSettings,
  nutrition: {
    rotationDays: 3,
    targets: {},
    avoidSameLunchDinner: true,
    excluded: [],
    favorites: [],
  } as NutritionSettings,
  gym: { weeklyTarget: 3, incrementKg: 2.5, defaultRestSec: 90, restCues: true, warmup: true } as GymSettings,
  health: { connected: false, lastSync: 0, stepsGoal: 8000 } as HealthSettings,
  bank: { validUntil: null, lastSync: null, bankName: 'Intesa Sanpaolo' } as BankSettings,
  work: DEFAULT_WORK as WorkSettings,
  recipes: { favorites: [] as string[] },
  relax: { dailyGoalMin: 10, sound: true, haptics: true, pathDay: 0, hueLevel: 0 },
  sections: { hidden: [] as string[] },
  /** home: order and visibility of the cards, which rings in the band */
  home: { order: [] as string[], hidden: [] as string[], rings: ['acqua', 'passi', 'cibo', 'allenamento', 'relax'] as string[] },
  mobility: DEFAULT_MOBILITY as MobilitySettings,
}

export type SettingKey = keyof typeof DEFAULTS
type SettingValue<K extends SettingKey> = (typeof DEFAULTS)[K]

export async function getSetting<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
  const row = await db.settings.get(key)
  return { ...DEFAULTS[key], ...((row?.value as object) ?? {}) } as SettingValue<K>
}

export async function setSetting<K extends SettingKey>(key: K, patch: Partial<SettingValue<K>>) {
  const current = await getSetting(key)
  await db.settings.put({ id: key, value: { ...current, ...patch }, updatedAt: Date.now() })
}

export function useSetting<K extends SettingKey>(key: K): SettingValue<K> {
  const row = useLiveQuery(() => db.settings.get(key), [key])
  return { ...DEFAULTS[key], ...((row?.value as object) ?? {}) } as SettingValue<K>
}

/** Saved drinks plus the ones added in later versions (a saved list replaces the defaults). */
export function allDrinks(saved: DrinkType[]): DrinkType[] {
  return [...saved, ...DEFAULTS.water.drinks.filter((d) => !saved.some((x) => x.key === d.key))]
}
