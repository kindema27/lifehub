import Dexie, { type Table } from 'dexie'
import type { FoodInfo, Plan, ShoppingList, WeekMenu } from './nutrition/types'
import type { Exercise, HealthDay, WorkoutSession, WorkoutTemplate } from './gym/types'
import type { Meeting, Task, WorkLog } from './work/types'
import type { MyRecipe } from './recipes/types'
import type { RelaxLog } from './relax/types'
import type { Account, Budget, Category, Deadline, Rule, Txn } from './finance/types'
import type { Todo } from './todo/types'
import type { MealLog, MyFood } from './food/types'
import type { MobilityBreak } from './mobility/types'
import { currentDbName } from './account/profiles'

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
  /** null = decided by the forecast */
  hot: boolean | null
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
  exercises!: Table<Exercise, string>
  templates!: Table<WorkoutTemplate, string>
  sessions!: Table<WorkoutSession, string>
  healthDays!: Table<HealthDay, string>
  tasks!: Table<Task, string>
  workLogs!: Table<WorkLog, string>
  meetings!: Table<Meeting, string>
  myRecipes!: Table<MyRecipe, string>
  relaxLogs!: Table<RelaxLog, string>
  accounts!: Table<Account, string>
  txns!: Table<Txn, string>
  categories!: Table<Category, string>
  rules!: Table<Rule, string>
  budgets!: Table<Budget, string>
  deadlines!: Table<Deadline, string>
  todos!: Table<Todo, string>
  mealLogs!: Table<MealLog, string>
  myFoods!: Table<MyFood, string>
  mobility!: Table<MobilityBreak, string>

  constructor(name = currentDbName()) {
    super(name)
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
    // v3 — phases 3 and 4: training, work, health, finance, deadlines
    this.version(3).stores({
      exercises: '&id, updatedAt',
      templates: '&id, updatedAt',
      sessions: '&id, date, startAt, updatedAt',
      healthDays: '&id, updatedAt',
      tasks: '&id, day, updatedAt',
      workLogs: '&id, date, updatedAt',
      accounts: '&id, updatedAt',
      txns: '&id, date, hash, updatedAt',
      categories: '&id, updatedAt',
      rules: '&id, updatedAt',
      budgets: '&id, updatedAt',
      deadlines: '&id, due, updatedAt',
    })
    // v4 — work planner: fixed commitments
    this.version(4).stores({
      meetings: '&id, date, updatedAt',
    })
    // v5 — recipes written by you, relaxation sessions
    this.version(5).stores({
      myRecipes: '&id, updatedAt',
      relaxLogs: '&id, date, updatedAt',
    })
    // v6: tasks remember when they were added (tie-break of the planner)
    this.version(6).stores({}).upgrade((tx) =>
      tx.table('tasks').toCollection().modify((t: { createdAt?: number; updatedAt: number }) => {
        if (t.createdAt == null) t.createdAt = t.updatedAt
      }),
    )
    // v7: personal to-dos (Da fare)
    this.version(7).stores({
      todos: '&id, date, updatedAt',
    })
    // v8: food picker (foods added to meals, user foods)
    this.version(8).stores({
      mealLogs: '&id, date, updatedAt',
      myFoods: '&id, updatedAt',
    })
    // v9: mobility breaks
    this.version(9).stores({
      mobility: '&id, date, updatedAt',
    })
  }
}

export const db = new LifeHubDB()

/** Tables included in backup and sync. Add new ones here as phases land. */
export const SYNCED_TABLES = [
  'settings', 'weights', 'waterLogs', 'dayMeta', 'plans', 'weekMenus', 'shoppingLists', 'foods',
  'exercises', 'templates', 'sessions', 'healthDays', 'tasks', 'workLogs', 'meetings', 'myRecipes', 'relaxLogs',
  'accounts', 'txns', 'categories', 'rules', 'budgets', 'deadlines', 'todos', 'mealLogs', 'myFoods', 'mobility',
] as const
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
