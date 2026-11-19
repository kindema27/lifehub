// Optional Supabase sync. One generic table `records` (see supabase/schema.sql):
// every local row is stored as jsonb, keyed by (user_id, tbl, id); newest updatedAt wins.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Table } from 'dexie'
import { db, SYNCED_TABLES, type Base } from '../db'
import { getSetting, setSetting } from '../settings'

let client: SupabaseClient | null = null
let clientKey = ''

export async function getClient(): Promise<SupabaseClient | null> {
  const s = await getSetting('sync')
  const url = s.url || import.meta.env.VITE_SUPABASE_URL || ''
  const key = s.anonKey || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
  if (!url || !key) return null
  if (!client || clientKey !== url + key) {
    client = createClient(url, key, { auth: { persistSession: true, storageKey: 'lifehub-auth' } })
    clientKey = url + key
  }
  return client
}

export async function sendCode(email: string) {
  const c = await getClient()
  if (!c) throw new Error('Configura URL e chiave di Supabase')
  const { error } = await c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
  if (error) throw error
}

export async function verifyCode(email: string, token: string) {
  const c = await getClient()
  if (!c) throw new Error('Configura URL e chiave di Supabase')
  const { error } = await c.auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw error
}

export async function currentUserEmail(): Promise<string | null> {
  const c = await getClient()
  if (!c) return null
  const { data } = await c.auth.getSession()
  return data.session?.user.email ?? null
}

export async function signOut() {
  const c = await getClient()
  await c?.auth.signOut()
}

export interface SyncResult {
  pushed: number
  pulled: number
}

const SYNC_KEY = 'sync' // the sync settings row itself is never pushed (holds the anon key)

export async function syncNow(): Promise<SyncResult> {
  const c = await getClient()
  if (!c) throw new Error('Sincronizzazione non configurata')
  const { data: sess } = await c.auth.getSession()
  const user = sess.session?.user
  if (!user) throw new Error('Accedi prima di sincronizzare')
  const s = await getSetting('sync')
  const startedAt = Date.now()

  // push
  let pushed = 0
  for (const name of SYNCED_TABLES) {
    const table = db.table(name) as Table<Base, string>
    const rows = (await table.where('updatedAt').above(s.lastPush).toArray()).filter(
      (r) => !(name === 'settings' && r.id === SYNC_KEY),
    )
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500).map((r) => ({
        user_id: user.id,
        tbl: name,
        id: r.id,
        data: r,
        updated_at: new Date(r.updatedAt).toISOString(),
        deleted_at: r.deletedAt ? new Date(r.deletedAt).toISOString() : null,
      }))
      const { error } = await c.from('records').upsert(chunk, { onConflict: 'user_id,tbl,id' })
      if (error) throw error
      pushed += chunk.length
    }
  }

  // pull
  let pulled = 0
  let from = 0
  const since = new Date(s.lastPull).toISOString()
  for (;;) {
    const { data, error } = await c
      .from('records')
      .select('tbl,id,data,updated_at')
      .gt('updated_at', since)
      .order('updated_at', { ascending: true })
      .range(from, from + 999)
    if (error) throw error
    if (!data?.length) break
    for (const rec of data as { tbl: string; id: string; data: Base }[]) {
      if (!(SYNCED_TABLES as readonly string[]).includes(rec.tbl)) continue
      if (rec.tbl === 'settings' && rec.id === SYNC_KEY) continue
      const table = db.table(rec.tbl) as Table<Base, string>
      const cur = await table.get(rec.id)
      if (!cur || rec.data.updatedAt > cur.updatedAt) {
        await table.put(rec.data)
        pulled++
      }
    }
    if (data.length < 1000) break
    from += 1000
  }

  await setSetting('sync', { lastPush: startedAt, lastPull: startedAt - 60_000 })
  return { pushed, pulled }
}
