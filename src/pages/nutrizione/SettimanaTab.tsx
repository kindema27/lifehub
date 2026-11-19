import { useState } from 'react'
import { generateAndSaveWeek, thisMonday, todayKey, useWeekMenu } from '../../nutrition/data'
import { addDays } from '../../nutrition/variety'
import type { Plan } from '../../nutrition/types'
import { Button, Card, Empty, fmtDate } from '../../ui'
import { NC, NHEX } from './common'
import { MealCard } from './MealCard'

const ORDER = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']

export default function SettimanaTab({ plan }: { plan: Plan }) {
  const [week, setWeek] = useState(thisMonday())
  const menu = useWeekMenu(week)
  const [busy, setBusy] = useState(false)
  const [openDay, setOpenDay] = useState<string>(todayKey())
  const stale = menu && menu.planId !== plan.id

  const gen = async () => {
    setBusy(true)
    try {
      await generateAndSaveWeek(week)
    } finally {
      setBusy(false)
    }
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  return (
    <>
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, -7))} aria-label="Settimana precedente">‹</button>
        <div className="text-center">
          <div className="font-semibold">{week === thisMonday() ? 'Questa settimana' : week === addDays(thisMonday(), 7) ? 'Prossima settimana' : 'Settimana'}</div>
          <div className="text-xs text-muted">{fmtDate(week + 'T12:00')} – {fmtDate(addDays(week, 6) + 'T12:00')}</div>
        </div>
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, 7))} aria-label="Settimana successiva">›</button>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {menu ? (stale ? 'Il menu è di un altro piano: rigeneralo.' : 'Pasti scelti dal piano con le regole di varietà.') : 'Nessun menu per questa settimana.'}
          </p>
          <Button color={NC} disabled={busy} onClick={gen}>{menu ? 'Rigenera' : 'Crea menu'}</Button>
        </div>
        {menu && <p className="mt-2 text-xs text-muted">Rigenera cambia tutti i pasti tranne quelli bloccati.</p>}
      </Card>

      {!menu ? (
        <Empty>Premi "Crea menu" per riempire la settimana.</Empty>
      ) : (
        days.map((d) => {
          const slots = menu.slots.filter((s) => s.date === d).sort((a, b) => ORDER.indexOf(a.meal) - ORDER.indexOf(b.meal))
          const isOpen = openDay === d
          const today = d === todayKey()
          return (
            <section key={d} className="rounded-[20px] bg-card shadow-[0_1px_2px_rgba(24,34,47,0.06)] ring-1 ring-line/70">
              <button className="flex w-full items-center justify-between px-4 py-3" onClick={() => setOpenDay(isOpen ? '' : d)}>
                <span className="font-semibold capitalize">
                  {fmtDate(d + 'T12:00', { weekday: 'long', day: 'numeric' })}
                  {today && <span className="ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium text-white" style={{ background: NHEX }}>oggi</span>}
                </span>
                <span className="text-sm text-muted">{isOpen ? '–' : `${slots.length} pasti`}</span>
              </button>
              {isOpen && (
                <div className="space-y-2 px-3 pb-3">
                  {slots.map((s) => <MealCard key={s.meal} slot={s} plan={plan} weekId={week} compact />)}
                </div>
              )}
            </section>
          )
        })
      )}
    </>
  )
}
