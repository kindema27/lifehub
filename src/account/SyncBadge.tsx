// Small always-visible status of the online save (only for accounts with online saving).
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { runSync, useSyncState } from './autosync'

function ago(ms: number) {
  const s = Math.round((Date.now() - ms) / 1000)
  if (s < 60) return 'adesso'
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min fa`
  return `${Math.round(m / 60)} h fa`
}

export function SyncBadge({ dark }: { dark?: boolean }) {
  const s = useSyncState()
  const nav = useNavigate()
  const [, tick] = useState(0)
  useEffect(() => { const h = window.setInterval(() => tick((n) => n + 1), 30_000); return () => clearInterval(h) }, [])
  if (s.status === 'off') return null
  const look = {
    idle: { dot: '#1fae6b', text: s.lastOk ? `Salvato ${ago(s.lastOk)}` : 'Salvato' },
    syncing: { dot: '#f2a600', text: 'Salvo…' },
    offline: { dot: '#8a96a5', text: 'Senza rete: salvo dopo' },
    error: { dot: '#e0484d', text: 'Non salvato: tocca' },
  }[s.status]
  return (
    <button
      onClick={() => (s.status === 'error' ? nav('/impostazioni') : void runSync())}
      aria-label={`Salvataggio online: ${look.text}`}
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[12px] font-medium active:scale-95"
      style={{ color: dark ? 'rgb(255 255 255 / .82)' : 'var(--color-muted)', background: dark ? 'rgb(255 255 255 / .12)' : 'rgb(255 255 255 / .55)' }}
    >
      <span className={`h-2 w-2 rounded-full ${s.status === 'syncing' ? 'animate-pulse' : ''}`} style={{ background: look.dot }} />
      {look.text}
    </button>
  )
}
