import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { toggleFavorite, useAllRecipes, useFavorites } from '../../recipes/data'
import { filterRecipes, matchRecipes, portionMacros, tagsOf } from '../../recipes/logic'
import type { Course, MealKind, Recipe, Tag } from '../../recipes/types'
import { useTodayMeals } from '../../nutrition/data'
import { mealLabel, type Meal } from '../../nutrition/types'
import { pickedFoods } from '../../nutrition/variety'
import { Card, Empty, fmtDate } from '../../ui'
import { optionById } from '../nutrizione/common'
import { RecipeArt } from './art'

export const RC = 'var(--color-ricette)'

const MEALS: { key: MealKind | 'tutti'; label: string }[] = [
  { key: 'tutti', label: 'Tutte' },
  { key: 'colazione', label: 'Colazione' },
  { key: 'pranzo', label: 'Pranzo' },
  { key: 'cena', label: 'Cena' },
  { key: 'spuntino', label: 'Spuntino' },
]
type Pick = { kind: 'tag'; v: Tag } | { kind: 'course'; v: Course } | { kind: 'only'; v: 'preferite' | 'mie' }
const PICKS: { label: string; p: Pick }[] = [
  { label: 'Preferite', p: { kind: 'only', v: 'preferite' } },
  { label: 'Veloci', p: { kind: 'tag', v: 'veloce' } },
  { label: 'Di stagione', p: { kind: 'tag', v: 'di stagione' } },
  { label: 'Vegetariane', p: { kind: 'tag', v: 'vegetariana' } },
  { label: 'Vegane', p: { kind: 'tag', v: 'vegana' } },
  { label: 'Proteiche', p: { kind: 'tag', v: 'proteica' } },
  { label: 'Leggere', p: { kind: 'tag', v: 'leggera' } },
  { label: 'Primi', p: { kind: 'course', v: 'primo' } },
  { label: 'Secondi', p: { kind: 'course', v: 'secondo' } },
  { label: 'Piatti unici', p: { kind: 'course', v: 'piatto unico' } },
  { label: 'Bowl', p: { kind: 'course', v: 'insalata' } },
  { label: 'Zuppe', p: { kind: 'course', v: 'zuppa' } },
  { label: 'Contorni', p: { kind: 'course', v: 'contorno' } },
  { label: 'Le mie', p: { kind: 'only', v: 'mie' } },
]
const same = (a: Pick, b: Pick) => a.kind === b.kind && a.v === b.v

export function Heart({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onClick() }} aria-label={on ? 'Togli dalle preferite' : 'Aggiungi alle preferite'} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full active:scale-90">
      <svg width="20" height="20" viewBox="0 0 24 24">
        <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill={on ? '#d0425f' : 'none'} stroke={on ? '#d0425f' : '#9aa1ac'} strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export function RecipeRow({ r, fav, slot }: { r: Recipe; fav: boolean; slot?: string }) {
  const tags = tagsOf(r).filter((t) => t !== 'veloce' && t !== 'di stagione' && t !== 'leggera').slice(0, 1)
  const m = portionMacros(r)
  return (
    <Link to={`/ricette/r/${r.id}${slot ? `?per=${slot}` : ''}`} className="flex items-center gap-3 py-2.5 active:opacity-70">
      <RecipeArt course={r.course} size={56} radius={16} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-[15px] font-semibold leading-snug">{r.title}</span>
        <span className="mt-0.5 block text-[13px] text-muted">
          <span className="num font-semibold text-ink/80">{Math.round(m.kcal)} kcal</span> · P {Math.round(m.p)} g · {r.minutes} min{tags.length ? ` · ${tags[0]}` : ''}{r.mine ? ' · tua' : ''}
        </span>
      </span>
      <Heart on={fav} onClick={() => toggleFavorite(r.id)} />
    </Link>
  )
}

function ForToday() {
  const data = useTodayMeals()
  const all = useAllRecipes()
  if (!data?.plan || !data.slots.length) return null
  const order = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']
  const rows = [...data.slots]
    .sort((a, b) => order.indexOf(a.meal) - order.indexOf(b.meal))
    .map((s) => {
      const o = optionById(data.plan, s.optionId)
      const kind: MealKind = s.meal === 'merenda' ? 'spuntino' : (s.meal as MealKind)
      const best = o ? matchRecipes(all, pickedFoods(o, s.picks), kind, 1)[0] : undefined
      return { s, best }
    })
    .filter((x) => x.best)
  if (!rows.length) return null
  return (
    <div>
      <h2 className="display mb-2 px-1 text-[18px] font-semibold">Per oggi, dal tuo piano</h2>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {rows.map(({ s, best }) => (
          <Link key={s.meal} to={`/ricette/r/${best!.recipe.id}?per=${s.date}|${s.meal}`} className="surface w-[220px] shrink-0 snap-start p-3 active:scale-[0.98]">
            <RecipeArt course={best!.recipe.course} size={44} radius={14} />
            <div className="mt-2 text-[13px] font-semibold" style={{ color: RC }}>{mealLabel(s.meal as Meal)}</div>
            <div className="line-clamp-2 text-[15px] font-semibold leading-snug">{best!.recipe.title}</div>
            <div className="mt-0.5 text-[12px] text-muted">{best!.recipe.minutes} min</div>
          </Link>
        ))}
      </div>
    </div>
  )
}

/** Search + filters + results. Used in the Recipes page and inside Nutrition. */
export default function Browser() {
  const all = useAllRecipes()
  const favorites = useFavorites()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const per = params.get('per') // "YYYY-MM-DD|meal": recipes for one planned meal
  const [q, setQ] = useState('')
  const [meal, setMeal] = useState<MealKind | 'tutti'>('tutti')
  const [picks, setPicks] = useState<Pick[]>([])
  const [limit, setLimit] = useState(30)
  const today = useTodayMeals()

  const perData = useMemo(() => {
    if (!per || !today?.plan) return null
    const [date, m] = per.split('|')
    const slot = today.slots.find((s) => s.date === date && s.meal === m)
    const o = slot ? optionById(today.plan, slot.optionId) : undefined
    if (!slot || !o) return null
    const kind: MealKind = m === 'merenda' ? 'spuntino' : (m as MealKind)
    return { slot, foods: pickedFoods(o, slot.picks), list: matchRecipes(all, pickedFoods(o, slot.picks), kind, 20).map((x) => x.recipe) }
  }, [per, today, all])

  const results = useMemo(() => {
    const course = picks.find((p) => p.kind === 'course')?.v as Course | undefined
    const only = picks.find((p) => p.kind === 'only')?.v as 'preferite' | 'mie' | undefined
    return filterRecipes(all, { q, meal, course: course ?? 'tutte', tags: picks.filter((p) => p.kind === 'tag').map((p) => p.v as Tag), only: only ?? null, favorites })
  }, [all, q, meal, picks, favorites])

  const toggle = (p: Pick) => {
    setLimit(30)
    setPicks((cur) => {
      if (cur.some((x) => same(x, p))) return cur.filter((x) => !same(x, p))
      // one course and one "only" at a time
      return [...cur.filter((x) => !(x.kind === p.kind && p.kind !== 'tag')), p]
    })
  }

  if (perData) {
    return (
      <>
        <Card>
          <div className="text-sm text-muted">Ricette con gli alimenti di</div>
          <div className="display text-[20px] font-semibold">{mealLabel(perData.slot.meal)} · {fmtDate(perData.slot.date + 'T12:00', { weekday: 'long', day: 'numeric' })}</div>
          <div className="mt-1 text-[13px] text-muted">{perData.foods.join(', ')}</div>
          <button className="mt-3 text-sm font-semibold" style={{ color: RC }} onClick={() => setParams({})}>Mostra tutte le ricette</button>
        </Card>
        <Card>
          {perData.list.length === 0 ? <Empty>Nessuna ricetta usa questi alimenti: prova a cercarne una.</Empty> : (
            <div className="divide-y divide-line">{perData.list.map((r) => <RecipeRow key={r.id} r={r} fav={favorites.includes(r.id)} slot={per!} />)}</div>
          )}
        </Card>
      </>
    )
  }

  const filtering = q || meal !== 'tutti' || picks.length
  return (
    <>
      <label className="surface flex items-center gap-2 rounded-full! px-4 py-3">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="6.5" fill="none" stroke="#9aa1ac" strokeWidth="2" /><path d="M16 16l4 4" stroke="#9aa1ac" strokeWidth="2" strokeLinecap="round" /></svg>
        <input className="w-full bg-transparent text-[16px] outline-none" placeholder={`Cerca tra ${all.length} ricette o un ingrediente`} value={q} onChange={(e) => { setQ(e.target.value); setLimit(30) }} />
        {q && <button className="text-sm text-muted" onClick={() => setQ('')}>Annulla</button>}
      </label>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {MEALS.map((m) => (
          <button key={m.key} onClick={() => { setMeal(m.key); setLimit(30) }} className="shrink-0 rounded-full px-4 py-2 text-[14px] font-semibold transition"
            style={meal === m.key ? { background: 'var(--color-solid)', color: 'var(--color-on-solid)' } : { background: 'var(--color-card)', color: 'var(--color-ink)', boxShadow: '0 1px 2px rgba(16,24,40,.06)' }}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {PICKS.map(({ label, p }) => {
          const on = picks.some((x) => same(x, p))
          return (
            <button key={label} onClick={() => toggle(p)} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-medium transition"
              style={on ? { background: `color-mix(in srgb, ${RC} 16%, transparent)`, color: 'var(--deep)' } : { background: 'var(--color-field)', color: 'var(--color-muted)' }}>
              {label}
            </button>
          )
        })}
      </div>

      {!filtering && <ForToday />}

      <Card title={filtering ? `${results.length} ricette` : 'Tutte le ricette'} right={<button className="text-sm font-semibold" style={{ color: RC }} onClick={() => nav('/ricette/nuova')}>+ Crea</button>}>
        {results.length === 0 ? (
          <Empty>Nessuna ricetta con questi filtri.</Empty>
        ) : (
          <>
            <div className="divide-y divide-line">{results.slice(0, limit).map((r) => <RecipeRow key={r.id} r={r} fav={favorites.includes(r.id)} />)}</div>
            {results.length > limit && (
              <button className="mt-2 w-full rounded-full bg-field py-2.5 text-sm font-semibold" onClick={() => setLimit(limit + 40)}>Mostra altre {Math.min(40, results.length - limit)}</button>
            )}
          </>
        )}
      </Card>
    </>
  )
}
