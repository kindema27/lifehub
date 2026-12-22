// "Mangio fuori" (what fits the planned meal at that place) and the meal reminders settings.
import { useState } from 'react'
import { useFoodCtx } from '../../food/data'
import { PLACES, fitDishes, type Place } from '../../food/eatingOut'
import { slotMacros } from '../../food/meals'
import { MEAL_TIMES } from '../../nutrition/reminders'
import { MEALS, mealLabel, type Meal, type MenuSlot, type Plan } from '../../nutrition/types'
import { ensurePermission } from '../../lib/notify'
import { setSetting, useSetting } from '../../settings'
import { Card, Chip } from '../../ui'
import { NHEX } from './common'

export function EatingOutCard({ slots, plan }: { slots: MenuSlot[]; plan: Plan | null }) {
  const ctx = useFoodCtx()
  const now = new Date().getHours()
  const [meal, setMeal] = useState<Meal>(now < 16 ? 'pranzo' : 'cena')
  const [place, setPlace] = useState<Place>('trattoria')
  const slot = slots.find((s) => s.meal === meal)
  const budget = slot && plan ? Math.round(slotMacros(slot, plan, ctx.idx).kcal) : null
  const dishes = fitDishes(place, budget || null)
  const tip = PLACES.find((p) => p.key === place)!.tip
  return (
    <Card title="Mangio fuori">
      <div className="flex flex-wrap gap-2">
        {(['colazione', 'pranzo', 'cena'] as Meal[]).map((m) => <Chip key={m} active={meal === m} color={NHEX} onClick={() => setMeal(m)}>{mealLabel(m)}</Chip>)}
      </div>
      <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {PLACES.map((p) => <Chip key={p.key} active={place === p.key} color={NHEX} onClick={() => setPlace(p.key)}>{p.label}</Chip>)}
      </div>
      <p className="mt-3 text-sm">
        {budget ? <>Il menu per {mealLabel(meal).toLowerCase()} vale circa <b className="num">{budget} kcal</b>: ecco cosa ci sta.</> : <>Nel menu non c'è {mealLabel(meal).toLowerCase()}: prima le scelte più leggere.</>}
      </p>
      <ul className="mt-2 divide-y divide-line">
        {dishes.map((d) => (
          <li key={d.name} className={`flex items-center justify-between gap-2 py-2 text-[15px] ${d.fits ? '' : 'opacity-50'}`}>
            <span>{d.light && <span className="mr-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold" style={{ background: '#2f8f5b1f', color: NHEX }}>leggero</span>}{d.name}</span>
            <span className="num shrink-0 text-sm text-muted">~{d.kcal} kcal</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 rounded-[14px] bg-field px-3 py-2 text-[13px]">{tip}</p>
      <p className="mt-1.5 text-xs text-muted">Porzioni tipiche, valori indicativi: cambiano molto da un locale all'altro.</p>
    </Card>
  )
}

export function MealRemindersCard() {
  const n = useSetting('nutrition')
  const times = { ...MEAL_TIMES, ...(n.mealTimes ?? {}) }
  return (
    <Card title="Promemoria dei pasti">
      <button role="switch" aria-checked={!!n.mealReminders} className="flex w-full items-center gap-3 text-left"
        onClick={async () => { if (!n.mealReminders) await ensurePermission(); await setSetting('nutrition', { mealReminders: !n.mealReminders }) }}>
        <span className="min-w-0 flex-1 text-sm text-muted">All'ora del pasto una notifica con cosa mangiare e quanto, dal menu della settimana.</span>
        <span className="relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors" style={{ background: n.mealReminders ? NHEX : 'var(--color-line)' }}>
          <span className="absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all" style={{ left: n.mealReminders ? 21 : 3 }} />
        </span>
      </button>
      {n.mealReminders && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {MEALS.map((m) => (
            <label key={m.key} className="flex items-center justify-between gap-2 rounded-[12px] bg-field px-3 py-1.5 text-sm">
              {m.label}
              <input type="time" className="bg-transparent num outline-none" value={times[m.key]}
                onChange={(e) => e.target.value && setSetting('nutrition', { mealTimes: { ...times, [m.key]: e.target.value } })} />
            </label>
          ))}
        </div>
      )}
    </Card>
  )
}
