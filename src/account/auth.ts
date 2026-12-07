// Sign in, sign up and local profiles. A profile is created once per phone and remembered:
// the next times the app opens straight into it.
import Dexie from 'dexie'
import { newId } from '../db'
import { clientFor } from '../lib/sync'
import { LEGACY_DB, getServer, legacyClaimed, listProfiles, removeProfile, saveProfile, switchProfile, type DeviceProfile } from './profiles'

/** The data from before profiles goes to the first profile created on this phone. */
async function dbFor(id: string): Promise<string> {
  if (!legacyClaimed() && (await Dexie.exists(LEGACY_DB))) return LEGACY_DB
  return `lifehub-${id}`
}

const ERR: [RegExp, string][] = [
  [/invalid login credentials/i, 'Email o password sbagliate.'],
  [/email not confirmed/i, 'Conferma prima l’email: apri il link che ti abbiamo mandato.'],
  [/already registered|already exists/i, 'Questa email ha già un account: accedi.'],
  [/password should be at least/i, 'La password deve avere almeno 6 caratteri.'],
  [/rate limit|too many/i, 'Troppi tentativi: riprova tra qualche minuto.'],
  [/failed to fetch|network/i, 'Nessuna connessione al server.'],
  [/invalid.*email|unable to validate email/i, 'Email non valida.'],
]
const it = (e: unknown) => {
  const m = (e as Error)?.message ?? String(e)
  return new Error(ERR.find(([r]) => r.test(m))?.[1] ?? m)
}

async function openCloud(user: { id: string; email?: string; user_metadata?: { name?: string } }, authKey: string, id: string, name?: string) {
  const existing = listProfiles().find((p) => p.userId === user.id)
  const p: DeviceProfile = existing
    ? { ...existing, authKey, lastUsed: Date.now() }
    : {
        id, kind: 'cloud', authKey, userId: user.id, email: user.email,
        name: name || user.user_metadata?.name || (user.email ?? '').split('@')[0] || 'Io',
        dbName: await dbFor(id), createdAt: Date.now(), lastUsed: Date.now(),
      }
  saveProfile(p)
  switchProfile(p.id)
}

export async function signIn(email: string, password: string) {
  const server = getServer()
  if (!server) throw new Error('Server non configurato.')
  // an account already on this phone keeps its own session slot
  const existing = listProfiles().find((p) => p.kind === 'cloud' && p.email?.toLowerCase() === email.trim().toLowerCase())
  const id = existing?.id ?? newId()
  const authKey = existing?.authKey ?? `lifehub-auth-${id}`
  const c = clientFor(server, authKey)
  const { data, error } = await c.auth.signInWithPassword({ email: email.trim(), password }).catch((e) => ({ data: null, error: e }))
  if (error || !data?.user) throw it(error ?? 'Accesso non riuscito')
  await openCloud(data.user, authKey, id)
}

/** Returns 'confirm' when the server asks to confirm the email first. */
export async function signUp(name: string, email: string, password: string): Promise<'ok' | 'confirm'> {
  const server = getServer()
  if (!server) throw new Error('Server non configurato.')
  const id = newId()
  const authKey = `lifehub-auth-${id}`
  const c = clientFor(server, authKey)
  const { data, error } = await c.auth.signUp({ email: email.trim(), password, options: { data: { name: name.trim() } } }).catch((e) => ({ data: null, error: e }))
  if (error) throw it(error)
  if (!data?.user) throw new Error('Registrazione non riuscita')
  if (!data.session) return 'confirm'
  await openCloud(data.user, authKey, id, name.trim())
  return 'ok'
}

export async function createLocal(name: string) {
  const id = newId()
  const p: DeviceProfile = { id, kind: 'local', name: name.trim() || 'Io', dbName: await dbFor(id), createdAt: Date.now(), lastUsed: Date.now() }
  saveProfile(p)
  switchProfile(p.id)
}

/** Remove a profile from this phone. Cloud data stays online; local data is deleted. */
export async function forgetProfile(p: DeviceProfile, opts: { signOut?: boolean } = {}) {
  const server = getServer()
  if (p.kind === 'cloud' && server && p.authKey && opts.signOut !== false) await clientFor(server, p.authKey).auth.signOut({ scope: 'local' }).catch(() => undefined)
  if (p.authKey) try { localStorage.removeItem(p.authKey) } catch { /* ignore */ }
  await Dexie.delete(p.dbName).catch(() => undefined)
  removeProfile(p.id)
}

/** First letters for the avatar. */
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || '?'

/** Turn the local profile in use into an account: its data is uploaded and then saved online automatically. */
export async function linkAccount(p: DeviceProfile, mode: 'accedi' | 'crea', email: string, password: string): Promise<'ok' | 'confirm'> {
  const server = getServer()
  if (!server) throw new Error('Server non configurato.')
  const authKey = `lifehub-auth-${p.id}`
  const c = clientFor(server, authKey)
  const res = mode === 'crea'
    ? await c.auth.signUp({ email: email.trim(), password, options: { data: { name: p.name } } }).catch((e) => ({ data: null, error: e }))
    : await c.auth.signInWithPassword({ email: email.trim(), password }).catch((e) => ({ data: null, error: e }))
  if (res.error) throw it(res.error)
  const user = res.data?.user
  if (!user) throw new Error('Accesso non riuscito')
  if (!res.data?.session) return 'confirm'
  if (listProfiles().some((x) => x.userId === user.id && x.id !== p.id)) throw new Error('Questo account è già su questo telefono come altro profilo.')
  saveProfile({ ...p, kind: 'cloud', authKey, userId: user.id, email: user.email })
  switchProfile(p.id)
  return 'ok'
}
