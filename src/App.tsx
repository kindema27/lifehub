import { useEffect } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import { App as CapApp } from '@capacitor/app'
import { Icon } from './areas'
import Oggi from './pages/Oggi'
import Corpo from './pages/Corpo'
import Acqua from './pages/Acqua'
import Aree from './pages/Aree'
import Impostazioni from './pages/Impostazioni'
import Nutrizione from './pages/nutrizione/Nutrizione'
import { addWater, refreshWaterReminders } from './data'
import { createChannels, isNative, registerWaterActions } from './lib/notify'
import { getSetting } from './settings'

const NAV = [
  { to: '/', label: 'Oggi', icon: 'oggi' as const, color: 'var(--color-ink)' },
  { to: '/nutrizione', label: 'Cibo', icon: 'cibo' as const, color: 'var(--color-nutrizione)' },
  { to: '/corpo', label: 'Corpo', icon: 'corpo' as const, color: 'var(--color-corpo)' },
  { to: '/acqua', label: 'Acqua', icon: 'acqua' as const, color: 'var(--color-acqua)' },
  { to: '/aree', label: 'Aree', icon: 'aree' as const, color: 'var(--color-ink)' },
]

function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white/95 backdrop-blur" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.to === '/'}
            className="flex flex-col items-center gap-0.5 py-2 text-[11px]"
            style={({ isActive }) => ({ color: isActive ? n.color : '#9b968c' })}
          >
            <Icon name={n.icon} />
            {n.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default function App() {
  useEffect(() => {
    ;(async () => {
      const water = await getSetting('water')
      await createChannels()
      await registerWaterActions(water.dose, () => void addWater(water.dose))
      await refreshWaterReminders()
    })()
    // reschedule when the app comes back to the foreground (new day, new pace)
    if (isNative()) {
      const sub = CapApp.addListener('resume', () => void refreshWaterReminders())
      const back = CapApp.addListener('backButton', ({ canGoBack }) => (canGoBack ? window.history.back() : CapApp.exitApp()))
      return () => {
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
      <main style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <Routes>
          <Route path="/" element={<Oggi />} />
          <Route path="/nutrizione" element={<Nutrizione />} />
          <Route path="/nutrizione/:tab" element={<Nutrizione />} />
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
