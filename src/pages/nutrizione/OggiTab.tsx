import { generateAndSaveWeek, thisMonday, todayKey, useTodayMeals } from '../../nutrition/data'
import { MEALS, type Plan } from '../../nutrition/types'
import { Button, Card, fmtDate } from '../../ui'
import { NC } from './common'
import { MealCard } from './MealCard'
import { EatingOutCard, MealRemindersCard } from './OutCards'
import { DayTotals, FreeMeal, useDayMacros } from './food'

export default function OggiTab({ plan }: { plan: Plan | null }) {
  const data = useTodayMeals()
  const day = todayKey()
  const slots = data?.slots ?? []
  const total = useDayMacros(day, slots, plan)
  if (!data) return null
  const bySlot = new Map(slots.map((s) => [s.meal, s]))
  // With a plan, show its meals; without one, every meal is free.
  const meals = MEALS.filter((m) => bySlot.has(m.key) || !plan || slots.length === 0)
  return (
    <>
      <DayTotals m={total} />
      <Card title={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}>
        {plan && slots.length === 0 && (
          <div className="mb-3 space-y-2 rounded-[18px] bg-field p-3.5">
            <p className="text-sm text-muted">Il menu di questa settimana non è ancora stato creato. Puoi crearlo dal piano o aggiungere i cibi a mano.</p>
            <Button color={NC} className="w-full" onClick={() => generateAndSaveWeek(thisMonday())}>Crea il menu della settimana</Button>
          </div>
        )}
        <div className="space-y-2">
          {meals.map((m) => {
            const s = bySlot.get(m.key)
            return s && plan ? <MealCard key={m.key} slot={s} plan={plan} weekId={data.weekId} /> : <FreeMeal key={m.key} date={day} meal={m.key} />
          })}
          <p className="pt-1 text-xs text-muted">
            {plan ? 'Tocca un’alternativa per cambiarla, o aggiungi altri cibi con “+ Aggiungi cibo”.' : 'Componi i pasti con “+ Aggiungi cibo”: alimenti singoli o ricette, nella quantità che vuoi.'}
          </p>
        </div>
      </Card>
      <EatingOutCard slots={slots} plan={plan} />
      {plan && <MealRemindersCard />}
    </>
  )
}
