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
  /** favourite colour: avatar and home accent */
  color?: string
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

const unquote = (v: string) => v.trim().replace(/^["'<`\s]+|["'>`\s]+$/g, '')

/** Accepts what people actually paste: "https://abc.supabase.co", "abc.supabase.co", ".../rest/v1/",
 *  the dashboard link ".../dashboard/project/abc" or the bare project ref "abc". '' when it is not a URL. */
export function normalizeServerUrl(raw: string): string {
  let v = unquote(raw)
  if (!v) return ''
  const dash = v.match(/supabase\.com\/dashboard\/project\/([a-z0-9]{10,40})/i)
  if (dash) return `https://${dash[1].toLowerCase()}.supabase.co`
  if (/^[a-z0-9]{15,40}$/.test(v)) return `https://${v}.supabase.co`
  if (!/^https?:\/\//i.test(v)) {
    if (!v.includes('.') && !v.startsWith('localhost')) return ''
    v = `https://${v}`
  }
  try {
    const u = new URL(v)
    return u.hostname ? u.origin : ''
  } catch {
    return ''
  }
}

/** The public key, without quotes, "Bearer " or line breaks picked up while copying. */
export const normalizeServerKey = (raw: string) => unquote(raw).replace(/^bearer\s+/i, '').replace(/\s+/g, '')

const looksLikeKey = (v: string) => /^(eyJ|sb_publishable_|sb_secret_)/.test(unquote(v))

export function getServer(): Server | null {
  const s = read<Server | null>(SERVER, null)
  let url = s?.url || import.meta.env.VITE_SUPABASE_URL || ''
  let key = s?.key || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
  if (looksLikeKey(url) && !looksLikeKey(key)) [url, key] = [key, url] // pasted the other way round
  url = normalizeServerUrl(url)
  key = normalizeServerKey(key)
  return url && key ? { url, key } : null
}
export const setServer = (s: Server | null) => write(SERVER, s && s.url && s.key ? s : null)
/** Set by the build (APK for friends), not by hand. */
export const serverFromBuild = () => !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

/** Change the favourite colour of the profile in use. */
export function setMyColor(color: string | undefined) {
  const p = currentProfile()
  if (!p) return
  saveProfile({ ...p, color })
  window.dispatchEvent(new Event('lifehub-profile'))
}
