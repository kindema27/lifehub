import { useShown } from '../../sections'
import { useState } from 'react'
import { rerollSlot, updateSlot } from '../../nutrition/data'
import { mealLabel, type MenuSlot, type Plan } from '../../nutrition/types'
import { Link } from 'react-router-dom'
import { Button } from '../../ui'
import { useRecipe } from '../../recipes/data'
import { NC, NHEX, Reasons, choiceText, optionById, pickedLines, slotOptions, summary } from './common'
import { useFoodCtx } from '../../food/data'
import { lineMacros } from '../../food/logic'
import { slotMacros } from '../../food/meals'
import { MealFoods } from './food'

/** One meal of the menu: shows the picked foods, lets you swap equivalents, change option, re-roll, lock. */
export function MealCard({ slot, plan, weekId, compact = false }: { slot: MenuSlot; plan: Plan; weekId: string; compact?: boolean }) {
  const recipesOn = useShown()('ricette')
  const [open, setOpen] = useState(false)
  const option = optionById(plan, slot.optionId)
  const options = slotOptions(plan, slot)
  const recipe = useRecipe(slot.recipeId ?? '__none')
  const ctx = useFoodCtx()
  const base = slotMacros(slot, plan, ctx.idx)

  return (
    <div className="rounded-[18px] bg-field p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold" style={{ color: NHEX }}>
            {mealLabel(slot.meal)}
            {option && options.length > 1 && <span className="ml-1 font-normal normal-case text-muted">· {option.label}</span>}
            {slot.locked && <span className="ml-1 font-normal normal-case text-muted">· bloccato</span>}
          </div>
          {compact && !open ? (
            <div className="mt-0.5 text-[15px]">{summary(option, slot.picks)}</div>
          ) : (
            <ul className="mt-1 space-y-1">
              {option &&
                pickedLines(option, slot.picks).map(({ item, idx, choice }) => (
                  <li key={item.id} className="text-[15px]">
                    {item.choices.length > 1 ? (
                      <div className="flex flex-wrap items-center gap-1">
                        {item.choices.map((c, ci) => (
                          <button
                            key={ci}
                            onClick={() => updateSlot(weekId, slot.date, slot.meal, { picks: { ...slot.picks, [item.id]: ci } })}
                            className="rounded-full px-2.5 py-0.5 text-sm font-medium"
                            style={ci === idx ? { background: NHEX, color: 'var(--on-accent)' } : { background: 'var(--color-card)', color: 'var(--color-muted)' }}
                          >
                            {choiceText(c)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      choice && (
                        <div className="flex items-baseline justify-between gap-2">
                          <span>{choiceText(choice)}</span>
                          <span className="num shrink-0 text-[12.5px] text-muted">{Math.round(lineMacros(choice.food, choice.qty, choice.unit, ctx.idx).m.kcal)} kcal</span>
                        </div>
                      )
                    )}
                  </li>
                ))}
            </ul>
          )}
          {!compact && <Reasons reasons={slot.reasons} />}
          <MealFoods date={slot.date} meal={slot.meal} base={base} compact={compact} />
          {!recipesOn ? null : recipe ? (
            <Link to={`/ricette/r/${recipe.id}`} className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-[13px] font-semibold" style={{ color: 'var(--color-ricette)' }}>
              Ricetta: {recipe.title}
            </Link>
          ) : (
            !compact && <Link to={`/ricette?per=${slot.date}|${slot.meal}`} className="mt-2 inline-block text-[13px] font-semibold" style={{ color: 'var(--color-ricette)' }}>Ricette con questi alimenti</Link>
          )}
        </div>
        <button className="shrink-0 text-sm text-muted" onClick={() => setOpen(!open)}>
          {open ? 'Chiudi' : 'Cambia'}
        </button>
      </div>

      {open && (
        <div className="mt-3 border-t border-line pt-3">
          {options.length > 1 && (
            <div className="space-y-1.5">
              {options.map((o) => (
                <button
                  key={o.id}
                  onClick={() => updateSlot(weekId, slot.date, slot.meal, { optionId: o.id, picks: {} })}
                  className="block w-full rounded-lg border px-3 py-2 text-left text-sm"
                  style={o.id === slot.optionId ? { borderColor: NHEX, background: '#2f8f5b12' } : { borderColor: 'var(--color-line)' }}
                >
                  <b>{o.label}</b> <span className="text-muted">— {summary(o, {})}</span>
                </button>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="soft" color={NC} onClick={() => rerollSlot(weekId, slot.date, slot.meal)}>Proponi un'alternativa</Button>
            <Button variant="ghost" onClick={() => updateSlot(weekId, slot.date, slot.meal, { locked: !slot.locked })}>
              {slot.locked ? 'Sblocca' : 'Blocca'}
            </Button>
          </div>
          {slot.locked ? null : <p className="mt-2 text-xs text-muted">I pasti bloccati restano uguali quando rigeneri la settimana.</p>}
        </div>
      )}
    </div>
  )
}
