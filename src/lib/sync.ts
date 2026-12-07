// Optional Supabase sync. One generic table `records` (see supabase/schema.sql):
// every local row is stored as jsonb, keyed by (user_id, tbl, id); newest updatedAt wins.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Table } from 'dexie'
import { db, SYNCED_TABLES, type Base } from '../db'
import { getSetting, setSetting } from '../settings'
import { currentProfile, getServer, type Server } from '../account/profiles'

let client: SupabaseClient | null = null
let clientKey = ''

/** Supabase client of the profile in use (its session is kept on the phone: no login every time). */
export async function getClient(): Promise<SupabaseClient | null> {
  const p = currentProfile()
  let server = getServer()
  if (!server) {
    // setups from before v1.8 kept the server in the profile's settings
    const s = await getSetting('sync')
    if (s.url && s.anonKey) server = { url: s.url, key: s.anonKey }
  }
  if (!server || (p && p.kind !== 'cloud')) return null
  const storageKey = p?.authKey ?? 'lifehub-auth'
  return clientFor(server, storageKey)
}

const clients = new Map<string, SupabaseClient>()
export function clientFor(server: Server, storageKey: string): SupabaseClient {
  const k = server.url + server.key + storageKey
  if (clientKey === k && client) return client
  let c = clients.get(k)
  if (!c) {
    c = createClient(server.url, server.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey } })
    clients.set(k, c)
  }
  client = c
  clientKey = k
  return c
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

/** Pull writes rows coming from the cloud: they must not trigger another sync. */
export let applyingRemote = false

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
        applyingRemote = true
        try { await table.put(rec.data) } finally { applyingRemote = false }
        pulled++
      }
    }
    if (data.length < 1000) break
    from += 1000
  }

  await setSetting('sync', { lastPush: startedAt, lastPull: startedAt - 60_000 })
  return { pushed, pulled }
}
