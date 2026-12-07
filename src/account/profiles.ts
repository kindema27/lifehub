// Who uses this phone: the profiles saved on the device (in localStorage, outside the per-profile databases).
// Each profile has its own local database; a cloud profile is also linked to an account and saved online.

export interface DeviceProfile {
  id: string
  name: string
  kind: 'cloud' | 'local'
  /** IndexedDB name of this profile's data */
  dbName: string
  /** where the account session is kept (cloud only) */
  authKey?: string
  email?: string
  userId?: string
  createdAt: number
  lastUsed: number
}

const LIST = 'lifehub-profiles'
const CURRENT = 'lifehub-current'
const SERVER = 'lifehub-server'
export const LEGACY_DB = 'lifehub'

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key)
    return v ? (JSON.parse(v) as T) : fallback
  } catch {
    return fallback
  }
}
function write(key: string, value: unknown) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable: nothing to remember */
  }
}

export const listProfiles = (): DeviceProfile[] => read<DeviceProfile[]>(LIST, []).sort((a, b) => b.lastUsed - a.lastUsed)

export function currentProfile(): DeviceProfile | null {
  const id = read<string | null>(CURRENT, null)
  return listProfiles().find((p) => p.id === id) ?? null
}

/** Database of the profile in use (before choosing one: the legacy database, never written by the login screen). */
export const currentDbName = () => currentProfile()?.dbName ?? LEGACY_DB

export function saveProfile(p: DeviceProfile) {
  write(LIST, [...listProfiles().filter((x) => x.id !== p.id), p])
}

export function removeProfile(id: string) {
  write(LIST, listProfiles().filter((x) => x.id !== id))
  if (read<string | null>(CURRENT, null) === id) write(CURRENT, null)
}

/** Switch profile: the app restarts on the other database. */
export function switchProfile(id: string | null, reload = true) {
  const p = listProfiles().find((x) => x.id === id)
  if (p) saveProfile({ ...p, lastUsed: Date.now() })
  write(CURRENT, p ? id : null)
  if (reload) window.location.reload()
}

/** The legacy database (data from before profiles) goes to the first profile created on this phone. */
export const legacyClaimed = () => listProfiles().some((p) => p.dbName === LEGACY_DB)

// ------------------------------------------------------------ server (same for every profile on the phone)

export interface Server { url: string; key: string }

export function getServer(): Server | null {
  const s = read<Server | null>(SERVER, null)
  const url = s?.url || import.meta.env.VITE_SUPABASE_URL || ''
  const key = s?.key || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
  return url && key ? { url, key } : null
}
export const setServer = (s: Server | null) => write(SERVER, s && s.url && s.key ? s : null)
/** Set by the build (APK for friends), not by hand. */
export const serverFromBuild = () => !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)
