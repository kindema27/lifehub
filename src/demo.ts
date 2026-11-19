// Demo data for the prototype: lets you try every area without typing everything in.
import { db, newId } from './db'
import { DAY_MS } from './lib/calc'
import { setSetting } from './settings'
import { loadSamplePlan } from './nutrition/data'

type Seeder = () => Promise<void>
const extra: Seeder[] = []
/** Later phases register their own demo data here. */
export const registerDemo = (s: Seeder) => extra.push(s)

export async function seedDemo() {
  await setSetting('profile', { name: 'Ema', heightCm: 178, sex: 'M', birthDate: '1994-05-12' })
  const now = Date.now()
  if ((await db.weights.count()) === 0) {
    const rows = []
    for (let d = 44; d >= 0; d -= 2) {
      const kg = 86 - (44 - d) * 0.055 + Math.sin(d * 1.7) * 0.45
      rows.push({ id: newId(), at: new Date(now - d * DAY_MS).toISOString(), kg: Math.round(kg * 10) / 10, updatedAt: now })
    }
    await db.weights.bulkPut(rows)
  }
  if ((await db.waterLogs.count()) === 0) {
    const rows = []
    for (let d = 6; d >= 0; d--) {
      const n = d === 0 ? 5 : 12 + Math.round(Math.sin(d) * 4)
      for (let i = 0; i < n; i++) {
        const t = new Date(now - d * DAY_MS)
        t.setHours(9 + Math.floor((i * 13) / Math.max(n, 1)), (i * 17) % 60, 0, 0)
        if (t.getTime() > now) continue
        rows.push({ id: newId(), at: t.toISOString(), ml: 150, drink: 'acqua', coef: 1, updatedAt: now })
      }
    }
    await db.waterLogs.bulkPut(rows)
  }
  if ((await db.plans.count()) === 0) await loadSamplePlan()
  for (const s of extra) await s()
}

declare global {
  interface Window {
    __seedDemo?: () => Promise<void>
  }
}
if (typeof window !== 'undefined') window.__seedDemo = seedDemo
