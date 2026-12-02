import { useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { SCENES, areaOfPath } from './art/scenes'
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
import Lavoro from './pages/Lavoro'
import TodoPage from './pages/Todo'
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
  { to: '/', label: 'Oggi', icon: 'oggi' as const, color: '#3c3e7c' },
  { to: '/nutrizione', label: 'Cibo', icon: 'cibo' as const, color: 'var(--color-nutrizione)' },
  { to: '/allenamento', label: 'Sport', icon: 'palestra' as const, color: 'var(--color-allenamento)' },
  { to: '/lavoro', label: 'Lavoro', icon: 'lavoro' as const, color: 'var(--color-lavoro)' },
  { to: '/finanze', label: 'Spese', icon: 'finanze' as const, color: 'var(--color-finanze)' },
  { to: '/aree', label: 'Altro', icon: 'aree' as const, color: 'var(--color-pietra)' },
]

function NavItem({ n }: { n: (typeof NAV)[number] }) {
  return (
    <NavLink to={n.to} end={n.to === '/'} className="flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition active:scale-95">
      {({ isActive }) => (
        <>
          <span className="flex h-7 w-10 items-center justify-center rounded-full transition" style={{ background: isActive ? `color-mix(in srgb, ${n.color} 16%, rgb(255 255 255 / .5))` : 'transparent', color: isActive ? n.color : '#7d8196' }}>
            <Icon name={n.icon} size={21} />
          </span>
          <span style={{ color: isActive ? 'var(--color-ink)' : '#7d8196' }}>{n.label}</span>
        </>
      )}
    </NavLink>
  )
}

function BottomNav() {
  const [open, setOpen] = useState(false)
  const sc = SCENES[areaOfPath(useLocation().pathname)]
  useEffect(() => {
    const o = () => setOpen(true)
    window.addEventListener('lifehub:quick', o)
    return () => window.removeEventListener('lifehub:quick', o)
  }, [])
  return (
    <>
      <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <div className="glass-bar pointer-events-auto mx-auto flex max-w-md items-center rounded-full px-1.5 py-1.5">
          {/* two equal halves around a fixed slot: the + is always exactly in the middle */}
          <div className="grid flex-1 grid-cols-3">{NAV.slice(0, 3).map((n) => <NavItem key={n.to} n={n} />)}</div>
          <div className="relative flex w-[60px] shrink-0 justify-center self-stretch">
            <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Chiudi aggiunta rapida' : 'Aggiunta rapida'} aria-expanded={open}
              className="absolute left-1/2 top-1/2 flex h-[56px] w-[56px] -translate-x-1/2 -translate-y-[62%] items-center justify-center rounded-full border-[3px] border-white/85 transition-[background,box-shadow] duration-500 active:scale-90"
              style={{ background: `linear-gradient(150deg, ${sc.sky[0]} 0%, ${sc.deep} 78%)`, color: '#fff', boxShadow: `inset 0 1px 0 rgb(255 255 255 / .45), 0 12px 24px -8px ${sc.deep}` }}>
              <span className="transition-transform duration-300" style={{ transform: open ? 'rotate(45deg)' : 'none' }}><Icon name="piu" size={26} /></span>
            </button>
          </div>
          <div className="grid flex-1 grid-cols-3">{NAV.slice(3).map((n) => <NavItem key={n.to} n={n} />)}</div>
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
          <Route path="/todo" element={<TodoPage />} />
          <Route path="/todo/:tab" element={<TodoPage />} />
          <Route path="/nutrizione" element={<Nutrizione />} />
          <Route path="/nutrizione/:tab" element={<Nutrizione />} />
          <Route path="/allenamento" element={<Allenamento />} />
          <Route path="/allenamento/sessione/:id" element={<Allenamento />} />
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
