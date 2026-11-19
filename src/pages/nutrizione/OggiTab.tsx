import { generateAndSaveWeek, thisMonday, useTodayMeals } from '../../nutrition/data'
import type { Plan } from '../../nutrition/types'
import { Button, Card, Empty, fmtDate } from '../../ui'
import { NC } from './common'
import { MealCard } from './MealCard'

export default function OggiTab({ plan }: { plan: Plan }) {
  const data = useTodayMeals()
  if (!data) return null
  const order = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']
  const slots = [...data.slots].sort((a, b) => order.indexOf(a.meal) - order.indexOf(b.meal))
  return (
    <Card title={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}>
      {slots.length === 0 ? (
        <div className="space-y-3">
          <Empty>Il menu di questa settimana non è ancora stato creato.</Empty>
          <Button color={NC} className="w-full" onClick={() => generateAndSaveWeek(thisMonday())}>Crea il menu della settimana</Button>
        </div>
      ) : (
        <div className="space-y-2">
          {slots.map((s) => <MealCard key={s.meal} slot={s} plan={plan} weekId={data.weekId} />)}
          <p className="pt-1 text-xs text-muted">Tocca un'alternativa per cambiarla: la lista della spesa si aggiorna da sola.</p>
        </div>
      )}
    </Card>
  )
}
