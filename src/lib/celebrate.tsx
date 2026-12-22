// Small celebrations when a goal is reached: confetti and a card for a couple of seconds.
// Each goal is celebrated once per period (day or week), remembered on this phone.
import { useEffect, useSyncExternalStore } from 'react'
import { useWaterToday } from '../data'
import { useSessions } from '../gym/data'
import { mondayKey, weekCount } from '../gym/logic'
import { useHealthToday } from '../health'
import { useRelaxLogs } from '../relax/data'
import { minutesOn } from '../relax/logic'
import { useShown } from '../sections'
import { useSetting } from '../settings'
import { dateKey } from './calc'
import { buzz, chime } from './sound'

interface Party { id: number; emoji: string; title: string; sub: string; colors: string[] }
let party: Party | null = null
let seq = 0
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const useParty = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => party)

export function celebrate(p: Omit<Party, 'id'>) {
  party = { ...p, id: ++seq }
  emit()
  buzz([18, 60, 18])
  chime(660, 0.08, 1.2)
  const id = party.id
  window.setTimeout(() => { if (party?.id === id) { party = null; emit() } }, 3200)
}

/** Celebrate `key` once: true the first time in this period. */
function once(key: string): boolean {
  const k = `lifehub-party-${key}`
  try {
    if (localStorage.getItem(k)) return false
    localStorage.setItem(k, '1')
  } catch { return false }
  return true
}

/** Watches the goals and celebrates the moment one is reached. */
export function CelebrationWatcher() {
  const shown = useShown()
  const water = useWaterToday()
  const gym = useSetting('gym')
  const sessions = useSessions()
  const relaxCfg = useSetting('relax')
  const relaxLogs = useRelaxLogs()
  const health = useSetting('health')
  const hToday = useHealthToday()
  const today = dateKey()
  const gymWeek = weekCount(sessions.map((s) => s.date), today)
  const relaxMin = minutesOn(relaxLogs, today)

  useEffect(() => {
    if (!shown('acqua') || !water.goal?.total || water.drunk < water.goal.total) return
    if (once(`acqua-${today}`)) celebrate({ emoji: '💧', title: 'Obiettivo acqua raggiunto', sub: 'Hai bevuto quanto ti serviva oggi.', colors: ['#5fb0ff', '#2b7fd4', '#a9d6ff'] })
  }, [water.drunk, water.goal?.total, today, shown])

  useEffect(() => {
    if (!shown('allenamento') || !sessions.length || gymWeek < gym.weeklyTarget) return
    if (once(`sport-${mondayKey(today)}`)) celebrate({ emoji: '🏆', title: 'Settimana di sport completata', sub: `${gymWeek} allenamenti su ${gym.weeklyTarget}: obiettivo fatto.`, colors: ['#ffa94d', '#e07a12', '#ffd8a8'] })
  }, [gymWeek, gym.weeklyTarget, sessions.length, today, shown])

  useEffect(() => {
    if (!shown('relax') || relaxMin < relaxCfg.dailyGoalMin) return
    if (once(`relax-${today}`)) celebrate({ emoji: '🌙', title: 'Pausa di relax fatta', sub: `${Math.round(relaxMin)} minuti per te oggi.`, colors: ['#b4a6ff', '#3d4f9a', '#e0dbff'] })
  }, [relaxMin, relaxCfg.dailyGoalMin, today, shown])

  useEffect(() => {
    const steps = hToday?.steps ?? 0
    if (!health.stepsGoal || steps < health.stepsGoal) return
    if (once(`passi-${today}`)) celebrate({ emoji: '👟', title: 'Passi del giorno fatti', sub: `${steps.toLocaleString('it-IT')} passi.`, colors: ['#6ee7a8', '#1fae6b', '#c3f5d9'] })
  }, [hToday?.steps, health.stepsGoal, today])

  return <PartyHost />
}

function PartyHost() {
  const p = useParty()
  if (!p) return null
  const bits = Array.from({ length: 36 }, (_, i) => i)
  return (
    <div key={p.id} className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" aria-live="polite">
      {bits.map((i) => {
        const left = (i * 37) % 100
        const delay = (i % 9) * 70
        const dur = 1700 + ((i * 53) % 900)
        const size = 6 + (i % 4) * 2
        return (
          <span key={i} className="confetti absolute top-[-20px] rounded-[2px]"
            style={{ left: `${left}%`, width: size, height: size * 1.6, background: p.colors[i % p.colors.length], animationDelay: `${delay}ms`, animationDuration: `${dur}ms`, ['--drift' as string]: `${((i * 29) % 120) - 60}px`, ['--spin' as string]: `${360 + (i % 5) * 180}deg` }} />
        )
      })}
      <div className="absolute inset-x-0 top-[28%] flex justify-center px-6">
        <div className="party-card rounded-[26px] bg-card px-6 py-5 text-center shadow-[0_24px_60px_-20px_rgba(0,0,0,.45)]">
          <div className="text-[44px] leading-none">{p.emoji}</div>
          <div className="display mt-2 text-[22px] font-semibold">{p.title}</div>
          <div className="mt-1 text-[14px] text-muted">{p.sub}</div>
        </div>
      </div>
    </div>
  )
}
