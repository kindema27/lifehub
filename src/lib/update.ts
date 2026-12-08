// New version on the GitHub Releases page? The APK built by the "Rilascio" workflow knows its repository.
import { useEffect, useState } from 'react'
import { isNative } from './notify'

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0'
const REPO = (import.meta.env.VITE_GITHUB_REPO as string | undefined) ?? ''
const KEY = 'lifehub-update'

export interface Update { version: string; url: string; page: string }

/** 1.10.0 > 1.9.2 */
export function newer(a: string, b: string): boolean {
  const pa = a.replace(/^v/, '').split('.').map(Number)
  const pb = b.replace(/^v/, '').split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0)
  return false
}

export async function checkUpdate(force = false): Promise<Update | null> {
  if (!REPO) return null
  try {
    const cached = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { at: number; u: Update | null } | null
    if (!force && cached && Date.now() - cached.at < 6 * 3600_000) return cached.u && newer(cached.u.version, APP_VERSION) ? cached.u : null
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    if (!r.ok) return null // private repository or no release yet
    const j = (await r.json()) as { tag_name: string; html_url: string; assets: { name: string; browser_download_url: string }[] }
    const apk = j.assets.find((a) => a.name.endsWith('.apk'))
    const u: Update | null = apk ? { version: j.tag_name.replace(/^v/, ''), url: apk.browser_download_url, page: j.html_url } : null
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), u }))
    return u && newer(u.version, APP_VERSION) ? u : null
  } catch {
    return null
  }
}

/** Only in the Android app: the web version is always up to date. */
export function useUpdate() {
  const [u, setU] = useState<Update | null>(null)
  useEffect(() => {
    if (isNative()) void checkUpdate().then(setU)
  }, [])
  return u
}

export const openDownload = (u: Update) => window.open(u.url, '_blank')
export const canCheckUpdates = () => !!REPO
