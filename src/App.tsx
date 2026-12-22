import { useEffect, useState, type ReactNode } from 'react'
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { SCENES, areaOfPath } from './art/scenes'
import { App as CapApp } from '@capacitor/app'
import { closeTopOverlay } from './lib/back'
import { currentProfile } from './account/profiles'
import { startAutoSync } from './account/autosync'
import { refreshForecast } from './lib/weather'
import { refreshMealReminders } from './nutrition/reminders'
import { refreshTodoReminders } from './todo/data'
import { refreshWorkdayReminders } from './work/reminders'
import { refreshWeeklyReminder } from './week'
import { liveQuery } from 'dexie'
import { db } from './db'
import Welcome from './pages/Welcome'
import Sfide from './pages/Sfide'
import { GuideHost } from './pages/allenamento/Guide'
import { refreshMobilityReminders } from './mobility/data'
import { MobilitySession } from './pages/allenamento/Mobilita'
import { AREAS, Icon, type IconName } from './areas'
import { SECTIONS, isShown, navSections, sectionOfPath } from './sections'
import { getSetting, setSetting, useSetting } from './settings'
import { Button, Card, Page } from './ui'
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
import { startWorkoutSync } from './native/workout'
import { ToastHost } from './lib/toast'
import { useMyColor } from './lib/theme'
import { CelebrationWatcher } from './lib/celebrate'

type NavEntry = { to: string; label: string; icon: IconName; color: string }
const HOME: NavEntry = { to: '/', label: 'Oggi', icon: 'oggi', color: '#3c3e7c' }
const MORE: NavEntry = { to: '/aree', label: 'Altro', icon: 'aree', color: 'var(--color-pietra)' }


/** Bottom bar entries: Oggi, 4 visible sections, Altro. */
function useNav(): NavEntry[] {
  const hidden = useSetting('sections').hidden
  const mine = useMyColor()
  const mid = navSections(hidden).map((k) => {
    const a = AREAS.find((x) => x.key === k)!
    return { to: a.route, label: a.label, icon: a.icon, color: a.color }
  })
  return [mine ? { ...HOME, color: mine } : HOME, ...mid, MORE]
}

/** A hidden section opened from an old link or the widget: say so, and offer to show it again. */
function Guard({ children }: { children: ReactNode }) {
  const loc = useLocation()
  const hidden = useSetting('sections').hidden
  const key = sectionOfPath(loc.pathname)
  if (!key || isShown(hidden, key)) return <>{children}</>
  const label = SECTIONS.find((x) => x.key === key)?.label ?? key
  return (
    <Page title={label} subtitle="Sezione nascosta">
      <Card>
        <p className="text-[15px]">Hai nascosto questa sezione. I dati sono al sicuro: riappare con tutto quello che c'era.</p>
        <div className="mt-3 flex gap-2">
          <Button onClick={() => setSetting('sections', { hidden: hidden.filter((x) => x !== key) })}>Mostra di nuovo</Button>
          <Link to="/" className="rounded-full px-4 py-2.5 text-[15px] font-semibold text-muted">Torna a Oggi</Link>
        </div>
      </Card>
    </Page>
  )
}

function NavItem({ n }: { n: NavEntry }) {
  return (
    <NavLink to={n.to} end={n.to === '/'} className="flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] font-semibold transition active:scale-95">
      {({ isActive }) => (
        <>
          <span className="flex h-7 w-10 items-center justify-center rounded-full transition" style={{ background: isActive ? `color-mix(in srgb, ${n.color} 16%, color-mix(in srgb, var(--color-card) 50%, transparent))` : 'transparent', color: isActive ? n.color : '#7d8196' }}>
            <Icon name={n.icon} size={21} />
          </span>
          <span style={{ color: isActive ? 'var(--color-ink)' : 'var(--color-muted)' }}>{n.label}</span>
        </>
      )}
    </NavLink>
  )
}

/** Every time the page changes, start from the top. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

function BottomNav() {
  const NAV = useNav()
  const left = NAV.slice(0, Math.ceil(NAV.length / 2))
  const right = NAV.slice(left.length)
  const [open, setOpen] = useState(false)
  const path = useLocation().pathname
  const sc = SCENES[areaOfPath(path)]
  useEffect(() => setOpen(false), [path]) // the sheet never stays open on another page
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
          <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${Math.max(left.length, right.length)}, 1fr)` }}>{left.map((n) => <NavItem key={n.to} n={n} />)}</div>
          <div className="flex w-[58px] shrink-0 items-center justify-center">
            <button onClick={() => setOpen((o) => !o)} aria-label={open ? 'Chiudi aggiunta rapida' : 'Aggiunta rapida'} aria-expanded={open}
              className="flex h-[48px] w-[48px] items-center justify-center rounded-full transition-[background,transform] duration-300 active:scale-90"
              style={{ background: `linear-gradient(145deg, color-mix(in srgb, ${sc.deep} 72%, #fff) 0%, ${sc.deep} 100%)`, color: '#fff', boxShadow: `0 6px 14px -6px ${sc.deep}` }}>
              <span className="transition-transform duration-300" style={{ transform: open ? 'rotate(45deg)' : 'none' }}><Icon name="piu" size={26} /></span>
            </button>
          </div>
          <div className="grid flex-1" style={{ gridTemplateColumns: `repeat(${Math.max(left.length, right.length)}, 1fr)` }}>{right.map((n) => <NavItem key={n.to} n={n} />)}</div>
        </div>
      </nav>
      <QuickAdd open={open} onClose={() => setOpen(false)} />
      <GuideHost />
    </>
  )
}

export default function App() {
  // no profile chosen on this phone yet: first screen (accounts are remembered after that)
  if (!currentProfile()) return <Welcome />
  return <MainApp />
}

function MainApp() {
  useEffect(() => {
    const stopSync = startAutoSync()
    ;(async () => {
      // the name given at sign-up becomes the profile name
      const me = currentProfile()
      const prof = await getSetting('profile')
      if (me && !prof.name) await setSetting('profile', { name: me.name })
      await createChannels()
      await drainQuickActions().catch(() => undefined)
      await refreshForecast().catch(() => false)
      await refreshWaterReminders()
      await scheduleDeadlineReminders().catch(() => undefined)
      await refreshMobilityReminders().catch(() => undefined)
      await syncHealthIfConnected().catch(() => undefined)
      await refreshWeeklyReminder().catch(() => undefined)
    })()
    // meal reminders follow the menu and their settings
    let mealTimer = 0
    const meals = liveQuery(async () => {
      const [w, n, t, wk] = await Promise.all([db.weekMenus.toArray(), db.settings.get('nutrition'), db.todos.toArray(), db.settings.get('work')])
      return `${w.map((x) => x.updatedAt).join()}|${n?.updatedAt ?? 0}|${t.map((x) => x.updatedAt).join()}|${wk?.updatedAt ?? 0}`
    }).subscribe({ next: () => { clearTimeout(mealTimer); mealTimer = window.setTimeout(() => { void refreshMealReminders().catch(() => undefined); void refreshTodoReminders().catch(() => undefined); void refreshWorkdayReminders().catch(() => undefined) }, 1500) }, error: () => undefined })
    // reschedule when the app comes back to the foreground (new day, new pace)
    if (isNative()) {
      const stopWidget = startWidgetSync()
      const stopWorkout = startWorkoutSync()
      void CapApp.getLaunchUrl().then((r) => r?.url && openDeepLink(r.url)).catch(() => undefined)
      const url = CapApp.addListener('appUrlOpen', ({ url }) => openDeepLink(url))
      const sub = CapApp.addListener('resume', () => {
        void drainQuickActions().catch(() => undefined).then(() => refreshForecast().catch(() => false)).then(() => refreshWaterReminders()).then(() => refreshMobilityReminders()).then(() => refreshMealReminders())
        void syncHealthIfConnected().catch(() => undefined)
      })
      const back = CapApp.addListener('backButton', ({ canGoBack }) => {
        if (closeTopOverlay()) return // a sheet or picker is open: close it
        const home = !window.location.hash || window.location.hash === '#/' || window.location.hash === '#'
        if (canGoBack && !home) window.history.back()
        else if (!home) window.location.hash = '#/'
        else void CapApp.minimizeApp()
      })
      return () => {
        stopSync()
        meals.unsubscribe()
        stopWidget()
        stopWorkout()
        void url.then((s) => s.remove())
        void sub.then((s) => s.remove())
        void back.then((s) => s.remove())
      }
    }
    const onVis = () => document.visibilityState === 'visible' && void refreshWaterReminders().then(() => refreshMobilityReminders())
    document.addEventListener('visibilitychange', onVis)
    return () => { stopSync(); meals.unsubscribe(); document.removeEventListener('visibilitychange', onVis) }
  }, [])

  return (
    <HashRouter>
      <main>
        <ScrollToTop />
        <Guard>
        <Routes>
          <Route path="/" element={<Oggi />} />
          <Route path="/todo" element={<TodoPage />} />
          <Route path="/todo/:tab" element={<TodoPage />} />
          <Route path="/nutrizione" element={<Nutrizione />} />
          <Route path="/nutrizione/:tab" element={<Nutrizione />} />
          <Route path="/allenamento" element={<Allenamento />} />
          <Route path="/allenamento/sessione/:id" element={<Allenamento />} />
          <Route path="/allenamento/mobilita/:id" element={<MobilitySession />} />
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
          <Route path="/sfide" element={<Sfide />} />
          <Route path="*" element={<Oggi />} />
        </Routes>
        </Guard>
      </main>
      <BottomNav />
      <ToastHost />
      <CelebrationWatcher />
    </HashRouter>
  )
}
