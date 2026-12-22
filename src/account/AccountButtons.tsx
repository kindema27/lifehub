// Account and settings, always at the top right of every section.
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Icon } from '../areas'
import { useBackClose } from '../lib/back'
import { currentUserEmail } from '../lib/sync'
import { useMyColor } from '../lib/theme'
import { Avatar } from '../pages/Welcome'
import { currentProfile, switchProfile } from './profiles'

function AccountMenu({ onClose }: { onClose: () => void }) {
  const me = currentProfile()!
  const nav = useNavigate()
  const [email, setEmail] = useState<string | null>(null)
  useBackClose(true, onClose)
  useEffect(() => { if (me.kind === 'cloud') void currentUserEmail().then(setEmail).catch(() => undefined) }, [me.kind])
  const go = (to: string) => { onClose(); nav(to) }
  return (
    <div className="fixed inset-0 z-[66]" onClick={onClose}>
      <div role="dialog" aria-label="Account" onClick={(e) => e.stopPropagation()}
        className="sheet-up absolute right-3 w-[272px] rounded-[22px] bg-card p-4 shadow-[0_24px_60px_-18px_rgba(0,0,0,.45)] ring-1 ring-line"
        style={{ top: 'calc(env(safe-area-inset-top) + 72px)' }}>
        <div className="flex items-center gap-3">
          <Avatar p={me} size={46} />
          <div className="min-w-0">
            <div className="truncate font-semibold">{me.name}</div>
            <div className="truncate text-[13px] text-muted">{me.kind === 'cloud' ? (email ?? 'Account online') : 'Solo su questo telefono'}</div>
          </div>
        </div>
        <div className="mt-3 space-y-1">
          <button onClick={() => go('/impostazioni')} className="flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left font-medium active:bg-field">
            <Icon name="impostazioni" size={18} /> Account e impostazioni
          </button>
          <button onClick={() => { onClose(); switchProfile(null) }} className="flex w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left font-medium active:bg-field">
            <span className="w-[18px] text-center text-lg leading-none">⇄</span> Cambia utente
          </button>
        </div>
      </div>
    </div>
  )
}

export function AccountButtons() {
  useMyColor() // re-render when the colour changes
  const me = currentProfile()
  const [open, setOpen] = useState(false)
  const onSettings = useLocation().pathname.startsWith('/impostazioni')
  return (
    <>
      {me && (
        <button onClick={() => setOpen(true)} aria-label={`Account di ${me.name}`} aria-haspopup="dialog" className="rounded-full shadow-sm active:scale-95">
          <Avatar p={me} size={40} />
        </button>
      )}
      {!onSettings && (
        <Link to="/impostazioni" aria-label="Impostazioni" className="surface flex h-10 w-10 items-center justify-center rounded-full! text-ink active:scale-95">
          <Icon name="impostazioni" size={20} />
        </Link>
      )}
      {open && me && <AccountMenu onClose={() => setOpen(false)} />}
    </>
  )
}
