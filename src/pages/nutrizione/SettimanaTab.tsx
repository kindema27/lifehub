import { useState } from 'react'
import { generateAndSaveWeek, thisMonday, todayKey, useWeekMenu } from '../../nutrition/data'
import { addDays } from '../../nutrition/variety'
import { MEALS, type Plan } from '../../nutrition/types'
import { Button, Card, Empty, fmtDate } from '../../ui'
import { NC, NHEX } from './common'
import { MealCard } from './MealCard'
import { FreeMeal } from './food'
import { useFoodCtx, useMealLogs } from '../../food/data'
import { dayMacros } from '../../food/meals'

const ORDER = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']

export default function SettimanaTab({ plan }: { plan: Plan | null }) {
  const [week, setWeek] = useState(thisMonday())
  const menu = useWeekMenu(week)
  const [busy, setBusy] = useState(false)
  const [openDay, setOpenDay] = useState<string>(todayKey())
  const stale = menu && plan && menu.planId !== plan.id
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const ctx = useFoodCtx()
  const logs = useMealLogs(days)

  const gen = async () => {
    setBusy(true)
    try {
      await generateAndSaveWeek(week)
    } finally {
      setBusy(false)
    }
  }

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

      {plan && <Card>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {menu ? (stale ? 'Il menu è di un altro piano: rigeneralo.' : 'Pasti scelti dal piano con le regole di varietà.') : 'Nessun menu per questa settimana.'}
          </p>
          <Button color={NC} disabled={busy} onClick={gen}>{menu ? 'Rigenera' : 'Crea menu'}</Button>
        </div>
        {menu && <p className="mt-2 text-xs text-muted">Rigenera cambia tutti i pasti tranne quelli bloccati.</p>}
      </Card>}

      {plan && !menu && <Empty>Premi "Crea menu" per riempire la settimana, o aggiungi i cibi giorno per giorno.</Empty>}
      {days.map((d) => {
          const slots = (plan && menu ? menu.slots : []).filter((s) => s.date === d).sort((a, b) => ORDER.indexOf(a.meal) - ORDER.indexOf(b.meal))
          const kcal = Math.round(dayMacros(d, slots, logs, plan, ctx).kcal)
          const free = MEALS.filter((m) => !slots.some((s) => s.meal === m.key) && (!slots.length || logs.some((l) => l.date === d && l.meal === m.key && l.items.length)))
          const isOpen = openDay === d
          const today = d === todayKey()
          return (
            <section key={d} className="surface">
              <button className="flex w-full items-center justify-between px-4 py-3" onClick={() => setOpenDay(isOpen ? '' : d)}>
                <span className="font-semibold capitalize">
                  {fmtDate(d + 'T12:00', { weekday: 'long', day: 'numeric' })}
                  {today && <span className="ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium text-on-accent" style={{ background: NHEX }}>oggi</span>}
                </span>
                <span className="num text-sm text-muted">{kcal ? `${kcal.toLocaleString('it-IT')} kcal` : isOpen ? '–' : slots.length ? `${slots.length} pasti` : 'vuoto'}</span>
              </button>
              {isOpen && (
                <div className="space-y-2 px-3 pb-3">
                  {MEALS.map((m) => {
                    const s = slots.find((x) => x.meal === m.key)
                    if (s && plan) return <MealCard key={m.key} slot={s} plan={plan} weekId={week} compact />
                    return free.some((f) => f.key === m.key) ? <FreeMeal key={m.key} date={d} meal={m.key} compact /> : null
                  })}
                </div>
              )}
            </section>
          )
        })}
    </>
  )
}
