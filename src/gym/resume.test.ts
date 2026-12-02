import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '../db'
import { finishSession, resumeSession, startSession } from './data'

describe('riprendi allenamento', () => {
  beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())) })

  it('reopens a workout finished today, keeping start and sets', async () => {
    const id = await startSession(null)
    const before = await db.sessions.get(id)
    await finishSession(id)
    expect((await db.sessions.get(id))?.endAt).toBeTruthy()
    expect(await resumeSession(id)).toBe(true)
    const s = await db.sessions.get(id)
    expect(s?.endAt).toBeNull()
    expect(s?.startAt).toBe(before?.startAt)
  })

  it('does not reopen if another workout is in progress, or if it was another day', async () => {
    const a = await startSession(null)
    await finishSession(a)
    await startSession(null)
    expect(await resumeSession(a)).toBe(false)
    const old = await db.sessions.get(a)
    await db.sessions.put({ ...old!, date: '2026-01-01' })
    expect(await resumeSession(a)).toBe(false)
  })
})
