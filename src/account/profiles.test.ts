import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
})
const reload = vi.fn()
vi.stubGlobal('window', { location: { reload } })

const P = await import('./profiles')
const base = { kind: 'local' as const, createdAt: 1, lastUsed: 1 }

describe('profili sul telefono', () => {
  beforeEach(() => { store.clear(); reload.mockClear() })

  it('no profile: the login screen, legacy database untouched', () => {
    expect(P.currentProfile()).toBeNull()
    expect(P.currentDbName()).toBe(P.LEGACY_DB)
  })

  it('remembers who is using the app and opens their own database', () => {
    P.saveProfile({ ...base, id: 'a', name: 'Ema', dbName: 'lifehub' })
    P.saveProfile({ ...base, id: 'b', name: 'Luca', dbName: 'lifehub-b' })
    P.switchProfile('b')
    expect(reload).toHaveBeenCalled()
    expect(P.currentProfile()?.name).toBe('Luca')
    expect(P.currentDbName()).toBe('lifehub-b')
    expect(P.listProfiles()[0].id).toBe('b') // last used first
    expect(P.legacyClaimed()).toBe(true)
  })

  it('removing the profile in use goes back to the login screen', () => {
    P.saveProfile({ ...base, id: 'a', name: 'Ema', dbName: 'lifehub-a' })
    P.switchProfile('a', false)
    P.removeProfile('a')
    expect(P.currentProfile()).toBeNull()
    expect(P.listProfiles()).toEqual([])
  })

  it('server of the accounts saved on the phone', () => {
    expect(P.getServer()).toBeNull()
    P.setServer({ url: 'https://x.supabase.co', key: 'k' })
    expect(P.getServer()).toEqual({ url: 'https://x.supabase.co', key: 'k' })
    P.setServer({ url: '', key: '' })
    expect(P.getServer()).toBeNull()
  })
})

describe('server address as people paste it', () => {
  it('normalizes the URL', async () => {
    const { normalizeServerUrl, normalizeServerKey } = await import('./profiles')
    expect(normalizeServerUrl('https://abcdefghijklmnopqrst.supabase.co')).toBe('https://abcdefghijklmnopqrst.supabase.co')
    expect(normalizeServerUrl(' "abcdefghijklmnopqrst.supabase.co/" ')).toBe('https://abcdefghijklmnopqrst.supabase.co')
    expect(normalizeServerUrl('https://abcdefghijklmnopqrst.supabase.co/rest/v1/')).toBe('https://abcdefghijklmnopqrst.supabase.co')
    expect(normalizeServerUrl('https://supabase.com/dashboard/project/abcdefghijklmnopqrst/settings/api')).toBe('https://abcdefghijklmnopqrst.supabase.co')
    expect(normalizeServerUrl('abcdefghijklmnopqrst')).toBe('https://abcdefghijklmnopqrst.supabase.co')
    expect(normalizeServerUrl('eyJhbGciOiJIUzI1NiJ9')).toBe('')
    expect(normalizeServerUrl('')).toBe('')
    expect(normalizeServerKey(' Bearer sb_publishable_abc\n123 ')).toBe('sb_publishable_abc123')
  })
})
