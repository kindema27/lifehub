import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { addRecipeToShopping, deleteMyRecipe, toggleFavorite, useAllRecipes, useFavorites, useRecipe } from '../../recipes/data'
import { COURSE_LABEL, fmtIngredient, scale, tagsOf } from '../../recipes/logic'
import { thisMonday, updateSlot } from '../../nutrition/data'
import { mondayOf } from '../../nutrition/variety'
import { mealLabel, type Meal } from '../../nutrition/types'
import { Button, Card, Empty, HeaderButton, Page, fmtDate } from '../../ui'
import { RecipeArt, COURSE_TINT } from './art'
import { Heart, RC } from './Browser'
import { addEntry, useFoodCtx } from '../../food/data'
import { lineMacros, r1, scaleM, sumM } from '../../food/logic'
import { MacroLine } from '../nutrizione/food'
import { MEALS } from '../../nutrition/types'
import { todayKey } from '../../nutrition/data'
import { withUndo } from '../../lib/toast'

export default function Ricetta() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const per = params.get('per')
  const r = useRecipe(id)
  const all = useAllRecipes()
  const favorites = useFavorites()
  const nav = useNavigate()
  const [portions, setPortions] = useState(1)
  const [msg, setMsg] = useState('')
  const [toMeal, setToMeal] = useState(false)
  const ctx = useFoodCtx()

  if (r === undefined) return null
  if (!r) return <Page title="Ricetta"><Empty>Ricetta non trovata.</Empty></Page>
  const tint = COURSE_TINT[r.course]
  const ing = scale(r.ingredients, portions)
  const tags = tagsOf(r)
  const [perDate, perMeal] = per ? per.split('|') : [null, null]
  const lines = ing.map((i) => lineMacros(i.food, i.qty, i.unit, ctx.idx))
  const tot = sumM(lines.map((l) => l.m))
  const one = scaleM(tot, 1 / portions)
  const pairs = (r.pairs ?? []).map((t) => all.find((x) => x.title === t)).filter(Boolean)

  return (
    <Page title={COURSE_LABEL[r.course]} subtitle="Ricetta" action={<HeaderButton onClick={() => nav(-1)}>Indietro</HeaderButton>}>
      <section className="surface overflow-hidden p-0!">
        <div className="flex items-center gap-4 p-5" style={{ background: tint.bg }}>
          <RecipeArt course={r.course} size={72} radius={22} />
          <div className="min-w-0 flex-1">
            <h2 className="display text-[24px] font-bold leading-tight">{r.title}</h2>
            <div className="mt-1 text-sm" style={{ color: tint.fg }}>{r.minutes} minuti · {r.difficulty === 1 ? 'facile' : r.difficulty === 2 ? 'media' : 'impegnativa'}</div>
          </div>
          <Heart on={favorites.includes(r.id)} onClick={() => toggleFavorite(r.id)} />
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-5 py-3">
            {tags.map((t) => <span key={t} className="rounded-full bg-field px-2.5 py-1 text-[12px] font-medium capitalize text-muted">{t}</span>)}
          </div>
        )}
      </section>

      {perDate && perMeal && (
        <Button color={RC} className="w-full py-3" onClick={async () => { await updateSlot(mondayOf(perDate), perDate, perMeal, { recipeId: r.id }); nav(-1) }}>
          Usa per {mealLabel(perMeal as Meal).toLowerCase()} di {fmtDate(perDate + 'T12:00', { weekday: 'long' })}
        </Button>
      )}

      <section className="surface p-4">
        <div className="flex items-baseline justify-between">
          <h2 className="display text-[17px] font-semibold">Valori a porzione</h2>
          <button onClick={() => setToMeal(!toMeal)} className="text-[13px] font-semibold" style={{ color: 'var(--color-nutrizione)' }}>{toMeal ? 'Chiudi' : 'Aggiungi a un pasto'}</button>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2 text-center">
          {[['kcal', Math.round(one.kcal), 'var(--color-ink)'], ['Proteine', `${r1(one.p)} g`, 'var(--color-corpo)'], ['Carboidr.', `${r1(one.c)} g`, 'var(--color-warn)'], ['Grassi', `${r1(one.f)} g`, 'var(--color-acqua)']].map(([l, v, c]) => (
            <div key={l as string} className="rounded-[14px] bg-field py-2"><div className="display num text-[19px] font-semibold" style={{ color: c as string }}>{v}</div><div className="text-[11.5px] text-muted">{l}</div></div>
          ))}
        </div>
        {toMeal && (
          <div className="mt-3 border-t border-line pt-3">
            <div className="mb-2 text-sm text-muted">Aggiungi {portions} {portions === 1 ? 'porzione' : 'porzioni'} ai pasti di oggi:</div>
            <div className="flex flex-wrap gap-2">
              {MEALS.map((m) => (
                <button key={m.key} className="rounded-full bg-field px-3 py-1.5 text-[14px] font-semibold" onClick={async () => {
                  await addEntry(todayKey(), m.key, { kind: 'recipe', ref: r.id, name: r.title, qty: portions, unit: 'porzioni' })
                  setToMeal(false); setMsg(`Aggiunta a ${m.label.toLowerCase()} di oggi.`)
                }}>{m.label}</button>
              ))}
            </div>
          </div>
        )}
      </section>

      <Card title="Ingredienti" right={
        <div className="flex items-center gap-1 rounded-full bg-field p-1">
          <button className="h-7 w-7 rounded-full text-lg leading-none" onClick={() => setPortions(Math.max(1, portions - 1))} aria-label="Meno porzioni">−</button>
          <span className="num min-w-[74px] text-center text-sm font-semibold">{portions} {portions === 1 ? 'porzione' : 'porzioni'}</span>
          <button className="h-7 w-7 rounded-full text-lg leading-none" onClick={() => setPortions(Math.min(12, portions + 1))} aria-label="Più porzioni">+</button>
        </div>
      }>
        <ul className="divide-y divide-line">
          {ing.map((i, k) => {
            const f = fmtIngredient(i)
            const m = lines[k].m
            return (
              <li key={k} className="py-2">
                <div className="flex justify-between gap-3 text-[15px]">
                  <span>{f.name}</span>
                  <span className="num shrink-0 text-muted">{f.qty}</span>
                </div>
                {m.kcal > 0 && <div className="num mt-0.5 text-[12px] text-muted">{Math.round(m.kcal)} kcal · P {r1(m.p)} · C {r1(m.c)} · G {r1(m.f)}</div>}
              </li>
            )
          })}
          <li className="flex items-baseline justify-between gap-3 pt-2.5">
            <span className="text-[14px] font-semibold">Totale{portions > 1 ? ` (${portions} porzioni)` : ''}</span>
            <MacroLine m={tot} />
          </li>
        </ul>
        <Button variant="soft" color={RC} className="mt-3 w-full" onClick={async () => { await addRecipeToShopping(thisMonday(), r, portions); setMsg('Aggiunti alla lista della spesa di questa settimana.') }}>
          Aggiungi alla lista della spesa
        </Button>
        {msg && <p className="mt-2 text-center text-sm text-muted">{msg} <Link className="font-semibold" style={{ color: RC }} to={msg.startsWith('Aggiunta') ? '/nutrizione/oggi' : '/nutrizione/spesa'}>{msg.startsWith('Aggiunta') ? 'Apri Oggi' : 'Apri la lista'}</Link></p>}
      </Card>

      <Card title="Preparazione">
        <ol className="space-y-4">
          {r.steps.map((s, k) => (
            <li key={k} className="flex gap-3">
              <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ background: tint.bg, color: tint.fg }}>{k + 1}</span>
              <p className="pt-0.5 text-[15px] leading-relaxed">{s}</p>
            </li>
          ))}
        </ol>
      </Card>

      {pairs.length > 0 && (
        <Card title="Si abbina a">
          <div className="flex flex-wrap gap-2">
            {pairs.map((p) => <Link key={p!.id} to={`/ricette/r/${p!.id}`} className="rounded-full bg-field px-3 py-1.5 text-sm font-medium">{p!.title}</Link>)}
          </div>
        </Card>
      )}

      {r.mine && (
        <div className="flex gap-2">
          <Button variant="soft" className="flex-1" onClick={() => nav(`/ricette/r/${r.id}/modifica`)}>Modifica</Button>
          <Button variant="ghost" onClick={async () => { await withUndo('Ricetta eliminata', [['myRecipes', r.id]], () => deleteMyRecipe(r.id)); nav('/ricette') }}>Elimina</Button>
        </div>
      )}
    </Page>
  )
}
