// Light / dark theme. "auto" follows the phone's setting and changes with it (e.g. at sunset).
// The choice is per device (localStorage), the resolved theme sits on <html data-theme>.
import { useSyncExternalStore } from 'react'
import { currentProfile } from '../account/profiles'

export type ThemeChoice = 'auto' | 'light' | 'dark'
const KEY = 'lifehub-theme'
const subs = new Set<() => void>()
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null

export function themeChoice(): ThemeChoice {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto' } catch { return 'auto' }
}
const resolve = (): 'light' | 'dark' => { const c = themeChoice(); return c === 'auto' ? (mq?.matches ? 'dark' : 'light') : c }

function apply() {
  const t = resolve()
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0e1020' : '#f1f0f6')
  subs.forEach((f) => f())
}

export function setThemeChoice(c: ThemeChoice) {
  try { if (c === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, c) } catch { /* private mode */ }
  apply()
}

export function startTheme() {
  apply()
  mq?.addEventListener?.('change', apply)
}

const sub = (f: () => void) => { subs.add(f); return () => subs.delete(f) }
export const useDark = () => useSyncExternalStore(sub, () => resolve() === 'dark')
export const useThemeChoice = () => useSyncExternalStore(sub, themeChoice)

/** Favourite colour of the profile in use (undefined = none chosen). */
export const useMyColor = () => useSyncExternalStore(
  (f) => { window.addEventListener('lifehub-profile', f); return () => window.removeEventListener('lifehub-profile', f) },
  () => currentProfile()?.color,
)
