// Automatic cloud save for cloud profiles: at start, a few seconds after every change,
// when the app comes back to the foreground and every 5 minutes.
import { useSyncExternalStore } from 'react'
import { App as CapApp } from '@capacitor/app'
import { db, SYNCED_TABLES } from '../db'
import { isNative } from '../lib/notify'
import { applyingRemote, syncNow } from '../lib/sync'
import { currentProfile } from './profiles'

export interface SyncState { status: 'off' | 'idle' | 'syncing' | 'error' | 'offline'; lastOk: number; error: string }
let state: SyncState = { status: 'off', lastOk: 0, error: '' }
const subs = new Set<() => void>()
const set = (p: Partial<SyncState>) => { state = { ...state, ...p }; subs.forEach((f) => f()) }
export const useSyncState = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)

let timer = 0
let running: Promise<void> | null = null
let again = false
let lastChallengePush = 0

export function syncSoon(ms = 8000) {
  if (state.status === 'off') return
  clearTimeout(timer)
  timer = window.setTimeout(() => void runSync(), ms)
}

export async function runSync(): Promise<void> {
  if (state.status === 'off') return
  if (running) { again = true; return running }
  running = (async () => {
    set({ status: 'syncing' })
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) { set({ status: 'offline' }); return }
      await syncNow()
      set({ status: 'idle', lastOk: Date.now(), error: '' })
      // challenges with friends: send my totals now and then
      if (Date.now() - lastChallengePush > 10 * 60_000) {
        lastChallengePush = Date.now()
        void import('./challenges').then((m) => m.pushProgress()).catch(() => undefined)
      }
    } catch (e) {
      const m = (e as Error).message
      set({ status: /fetch|network/i.test(m) ? 'offline' : 'error', error: m })
    } finally {
      running = null
      if (again) { again = false; syncSoon(2000) }
    }
  })()
  return running
}

let started = false
export function startAutoSync(): () => void {
  const p = currentProfile()
  if (!p || p.kind !== 'cloud' || started) return () => undefined
  started = true
  set({ status: 'idle' })
  const onChange = () => { if (!applyingRemote) syncSoon() }
  for (const name of SYNCED_TABLES) {
    const t = db.table(name)
    t.hook('creating', onChange)
    t.hook('updating', onChange)
  }
  void runSync()
  const tick = window.setInterval(() => void runSync(), 5 * 60_000)
  const onVis = () => {
    if (document.visibilityState === 'visible') void runSync()
    else void runSync() // going to the background: save what is pending
  }
  document.addEventListener('visibilitychange', onVis)
  window.addEventListener('online', onVis)
  const sub = isNative() ? CapApp.addListener('pause', () => void runSync()) : null
  return () => {
    clearInterval(tick)
    document.removeEventListener('visibilitychange', onVis)
    window.removeEventListener('online', onVis)
    void sub?.then((s) => s.remove())
  }
}
