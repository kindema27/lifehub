import Dexie, { type Table } from 'dexie'
import type { FoodInfo, Plan, ShoppingList, WeekMenu } from './nutrition/types'

/** Every synced record carries these fields (soft delete + last-write-wins). */
export interface Base {
  id: string
  updatedAt: number
  deletedAt?: number | null
}

export interface SettingRow extends Base {
  value: unknown
}

export interface WeightEntry extends Base {
  at: string // ISO datetime
  kg: number
  note?: string
}

export interface WaterLog extends Base {
  at: string // ISO datetime
  ml: number // raw volume
  drink: string // key of the drink type
  coef: number // counting coefficient at the time of logging
}

/** Per-day facts that change targets (training, heat). id = YYYY-MM-DD */
export interface DayMeta extends Base {
  trainingMin: number
  hot: boolean
}

export class LifeHubDB extends Dexie {
  settings!: Table<SettingRow, string>
  weights!: Table<WeightEntry, string>
  waterLogs!: Table<WaterLog, string>
  dayMeta!: Table<DayMeta, string>
  plans!: Table<Plan, string>
  weekMenus!: Table<WeekMenu, string>
  shoppingLists!: Table<ShoppingList, string>
  foods!: Table<FoodInfo, string>

  constructor() {
    super('lifehub')
    this.version(1).stores({
      settings: '&id, updatedAt',
      weights: '&id, at, updatedAt',
      waterLogs: '&id, at, updatedAt',
      dayMeta: '&id, updatedAt',
    })
    // v2 — phase 2: nutrition
    this.version(2).stores({
      plans: '&id, updatedAt',
      weekMenus: '&id, updatedAt',
      shoppingLists: '&id, updatedAt',
      foods: '&id, updatedAt',
    })
  }
}

export const db = new LifeHubDB()

/** Tables included in backup and sync. Add new ones here as phases land. */
export const SYNCED_TABLES = ['settings', 'weights', 'waterLogs', 'dayMeta', 'plans', 'weekMenus', 'shoppingLists', 'foods'] as const
export type SyncedTable = (typeof SYNCED_TABLES)[number]

export const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36)

export const alive = <T extends Base>(rows: T[]) => rows.filter((r) => !r.deletedAt)

export async function softDelete(table: Table<Base, string>, id: string) {
  const now = Date.now()
  await table.update(id, { deletedAt: now, updatedAt: now })
}
