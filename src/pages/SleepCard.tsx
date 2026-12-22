// Corpo → Sonno: nights from the watch (Health Connect), regularity and one piece of advice.
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '../db'
import { clockOf, sleepStats, type Night } from '../body/sleep'
import { addDaysKey } from '../todo/logic'
import { dateKey } from '../lib/calc'
import { useSetting } from '../settings'
import { Card } from '../ui'

const C = '#6a4ce2'
const H0 = 20 * 60, H1 = 12 * 60 + 24 * 60 // axis 20:00 → 12:00
const minOfDay = (iso: string) => { const d = new Date(iso); const m = d.getHours() * 60 + d.getMinutes(); return m < 12 * 60 ? m + 1440 : m }
const hm = (min: number) => `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`

export function SleepCard() {
  const health = useSetting('health')
  const today = dateKey()
  const from = addDaysKey(today, -20)
  const days = useLiveQuery(() => db.healthDays.where('id').between(from, today, true, true).toArray(), [from, today]) ?? []
  const nights: Night[] = useMemo(() => days.filter((d) => !d.deletedAt && d.sleepMin && d.sleepStart && d.sleepEnd).map((d) => ({ date: d.id, min: d.sleepMin!, start: d.sleepStart!, end: d.sleepEnd! })), [days])
  const st = useMemo(() => sleepStats(nights.slice(-14)), [nights])
  if (!health.connected && !nights.length) return null
  if (!st) return (
    <Card title="Sonno">
      <p className="text-sm text-muted">Servono almeno 4 notti registrate dallo smartwatch (Health Connect) per vedere quanto è regolare il tuo sonno.</p>
    </Card>
  )
  const last = nights.slice(-14)
  const x = (m: number) => ((Math.min(H1, Math.max(H0, m)) - H0) / (H1 - H0)) * 100
  return (
    <Card title="Sonno" right={<span className="text-xs text-muted">ultime {st.nights} notti</span>}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-[14px] bg-field px-2 py-2.5"><div className="display num text-[20px] font-semibold leading-tight">{hm(st.avgMin)}</div><div className="text-[11.5px] text-muted">a notte</div></div>
        <div className="rounded-[14px] bg-field px-2 py-2.5"><div className="display num text-[20px] font-semibold leading-tight">{clockOf(st.bedtime)}</div><div className="text-[11.5px] text-muted">a letto ±{st.bedSd} min</div></div>
        <div className="rounded-[14px] bg-field px-2 py-2.5"><div className="display num text-[20px] font-semibold leading-tight" style={{ color: C }}>{st.score}</div><div className="text-[11.5px] text-muted">regolarità su 100</div></div>
      </div>
      <div className="mt-4" role="img" aria-label={`Notti: in media a letto alle ${clockOf(st.bedtime)}, sveglia alle ${clockOf(st.wake)}`}>
        {last.map((n) => {
          const a = x(minOfDay(n.start)), b = x(minOfDay(n.end))
          return (
            <div key={n.date} className="flex items-center gap-2 py-[3px]">
              <span className="num w-9 shrink-0 text-[11px] text-muted">{new Date(n.date + 'T12:00').toLocaleDateString('it-IT', { weekday: 'short' }).slice(0, 3)}</span>
              <div className="relative h-3 flex-1 rounded-full bg-paper">
                <div className="absolute inset-y-0 rounded-full" style={{ left: `${a}%`, width: `${Math.max(1, b - a)}%`, background: C }} title={`${n.date}: ${hm(n.min)}`} />
              </div>
            </div>
          )
        })}
        <div className="ml-11 mt-1 flex justify-between text-[10.5px] text-muted num"><span>20:00</span><span>00:00</span><span>04:00</span><span>08:00</span><span>12:00</span></div>
      </div>
      <ul className="mt-3 space-y-1.5 text-[14px]">
        {st.advice.map((a) => <li key={a}>{a}</li>)}
      </ul>
    </Card>
  )
}
