import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { App as CapApp } from '@capacitor/app'
import { Icon } from './areas'
import QuickAdd from './QuickAdd'
import Oggi from './pages/Oggi'
import Corpo from './pages/Corpo'
import Acqua from './pages/Acqua'
import Aree from './pages/Aree'
import Impostazioni from './pages/Impostazioni'
import Nutrizione from './pages/nutrizione/Nutrizione'
import Allenamento from './pages/allenamento/Allenamento'
import Sessione from './pages/allenamento/Sessione'
import Lavoro from './pages/Lavoro'
import Finanze from './pages/Finanze'
import Vita from './pages/Vita'
import Ricette from './pages/ricette/Ricette'
import Ricetta from './pages/ricette/Ricetta'
import RecipeEditor from './pages/ricette/Editor'
import Relax from './pages/relax/Relax'
import RelaxSession from './pages/relax/Session'
import { scheduleDeadlineReminders } from './finance/data'
import { syncHealthIfConnected } from './health'
import { refreshWaterReminders } from './data'
import { createChannels, isNative } from './lib/notify'
import { drainQuickActions, openDeepLink, startWidgetSync } from './native/widget'

const NAV = [
  { to: '/', label: 'Oggi', icon: 'oggi' as const, color: '#15181e' },
  { to: '/nutrizione', label: 'Cibo', icon: 'cibo' as const, color: 'var(--color-nutrizione)' },
  { to: '/allenamento', label: 'Sport', icon: 'palestra' as const, color: 'var(--color-allenamento)' },
  { to: '/lavoro', label: 'Lavoro', icon: 'lavoro' as const, color: 'var(--color-lavoro)' },
  { to: '/finanze', label: 'Spese', icon: 'finanze' as const, color: 'var(--color-finanze)' },
  { to: '/aree', label: 'Altro', icon: 'aree' as const, color: '#15181e' },
]

function NavItem({ n }: { n: (typeof NAV)[number] }) {
  return (
    <NavLink to={n.to} end={n.to === '/'} className="flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition active:scale-95">
      {({ isActive }) => (
        <>
          <span className="flex h-7 w-10 items-center justify-center rounded-full transition" style={{ background: isActive ? `color-mix(in srgb, ${n.color} 14%, transparent)` : 'transparent', color: isActive ? n.color : '#8b929d' }}>
            <Icon name={n.icon} size={21} />
          </span>
          <span style={{ color: isActive ? 'var(--color-ink)' : '#8b929d' }}>{n.label}</span>
        </>
      )}
    </NavLink>
  )
}

function BottomNav() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const o = () => setOpen(true)
    window.addEventListener('lifehub:quick', o)
    return () => window.removeEventListener('lifehub:quick', o)
  }, [])
  return (
    <>
      <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <div className="pointer-events-auto mx-auto grid max-w-md grid-cols-7 items-center rounded-full border border-white/60 bg-white/80 p-1.5 shadow-[0_10px_30px_-10px_rgba(16,24,40,0.35)] backdrop-blur-xl backdrop-saturate-150">
          {NAV.slice(0, 3).map((n) => <NavItem key={n.to} n={n} />)}
          <div className="flex justify-center">
            <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Chiudi aggiunta rapida' : 'Aggiunta rapida'} aria-expanded={open}
              className="flex h-[48px] w-[48px] items-center justify-center rounded-full shadow-[0_8px_18px_-6px_rgba(21,24,30,.55)] transition active:scale-90" style={{ background: 'var(--color-ink)', color: '#fff' }}>
              <span className="transition-transform duration-300" style={{ transform: open ? 'rotate(45deg)' : 'none' }}><Icon name="piu" size={24} /></span>
            </button>
          </div>
          {NAV.slice(3).map((n) => <NavItem key={n.to} n={n} />)}
        </div>
      </nav>
      <QuickAdd open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export default function App() {
  useEffect(() => {
    ;(async () => {
      await createChannels()
      await drainQuickActions().catch(() => undefined)
      await refreshWaterReminders()
      await scheduleDeadlineReminders().catch(() => undefined)
      await syncHealthIfConnected().catch(() => undefined)
    })()
    // reschedule when the app comes back to the foreground (new day, new pace)
    if (isNative()) {
      const stopWidget = startWidgetSync()
      void CapApp.getLaunchUrl().then((r) => r?.url && openDeepLink(r.url)).catch(() => undefined)
      const url = CapApp.addListener('appUrlOpen', ({ url }) => openDeepLink(url))
      const sub = CapApp.addListener('resume', () => {
        void drainQuickActions().catch(() => undefined).then(() => refreshWaterReminders())
        void syncHealthIfConnected().catch(() => undefined)
      })
      const back = CapApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? window.history.back() : CapApp.exitApp()))
      return () => {
        stopWidget()
        void url.then((s) => s.remove())
        void sub.then((s) => s.remove())
        void back.then((s) => s.remove())
      }
    }
    const onVis = () => document.visibilityState === 'visible' && void refreshWaterReminders()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  return (
    <HashRouter>
      <main>
        <Routes>
          <Route path="/" element={<Oggi />} />
          <Route path="/nutrizione" element={<Nutrizione />} />
          <Route path="/nutrizione/:tab" element={<Nutrizione />} />
          <Route path="/allenamento" element={<Allenamento />} />
          <Route path="/allenamento/sessione/:id" element={<Sessione />} />
          <Route path="/allenamento/:tab" element={<Allenamento />} />
          <Route path="/lavoro" element={<Lavoro />} />
          <Route path="/lavoro/:tab" element={<Lavoro />} />
          <Route path="/finanze" element={<Finanze />} />
          <Route path="/finanze/:tab" element={<Finanze />} />
          <Route path="/vita" element={<Vita />} />
          <Route path="/ricette" element={<Ricette />} />
          <Route path="/ricette/nuova" element={<RecipeEditor />} />
          <Route path="/ricette/r/:id" element={<Ricetta />} />
          <Route path="/ricette/r/:id/modifica" element={<RecipeEditor />} />
          <Route path="/relax" element={<Relax />} />
          <Route path="/relax/:kind" element={<RelaxSession />} />
          <Route path="/corpo" element={<Corpo />} />
          <Route path="/acqua" element={<Acqua />} />
          <Route path="/aree" element={<Aree />} />
          <Route path="/impostazioni" element={<Impostazioni />} />
          <Route path="*" element={<Oggi />} />
        </Routes>
      </main>
      <BottomNav />
    </HashRouter>
  )
}
