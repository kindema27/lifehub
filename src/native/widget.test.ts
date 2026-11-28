import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { applyQuickActions, widgetSnapshot } from './widget'
import { dateKey } from '../lib/calc'

describe('widget e pulsanti', () => {
  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  it('a glass from the notification is saved at the time it was pressed', async () => {
    const at = new Date()
    at.setHours(10, 15, 0, 0)
    await applyQuickActions([{ kind: 'water', ml: 150, at: at.getTime() }])
    const logs = await db.waterLogs.toArray()
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({ ml: 150, at: at.toISOString() })
    const w = await widgetSnapshot(new Date(at.getTime() + 60_000))
    expect(w.water.ml).toBe(150)
    expect(w.water.dose).toBe(150)
  })

  it('"Palestra fatta" from the widget adds one session, only once', async () => {
    const at = Date.now()
    await applyQuickActions([{ kind: 'gym', sport: 'Palestra', at }])
    await applyQuickActions([{ kind: 'gym', sport: 'Palestra', at }])
    const s = await db.sessions.toArray()
    expect(s).toHaveLength(1)
    expect(s[0]).toMatchObject({ kind: 'Palestra', sport: 'Palestra', durationMin: 60, date: dateKey() })
    const w = await widgetSnapshot()
    expect(w.gym).toMatchObject({ week: 1, today: true, live: false })
  })

  it('shows the closest deadline and marks it done from the notification', async () => {
    const due = dateKey(new Date(Date.now() + 3 * 86_400_000))
    await db.deadlines.put({ id: 'd1', title: 'Bollo auto', kind: 'auto', due, repeatMonths: null, remindDays: 7, updatedAt: 0 })
    expect((await widgetSnapshot()).deadline).toMatchObject({ title: 'Bollo auto', ref: 'd1' })
    await applyQuickActions([{ kind: 'deadline', ref: 'd1', at: Date.now() }])
    expect((await db.deadlines.get('d1'))?.done).toBe(true)
    expect((await widgetSnapshot()).deadline).toBeNull()
  })
})
