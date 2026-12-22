// Food picker: add simple foods or recipes to a meal, with any quantity, and see calories and macros.
import { useBackClose } from '../../lib/back'
import { useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { addEntry, removeEntry, saveMyFood, updateEntry, useFoodCtx, useMealLogs, useRecentEntries } from '../../food/data'
import { FOOD_CATS, type Food, type FoodCat } from '../../food/foods'
import { addM, fmtKcal, gramsOf, macrosOf, r1, scaleM, searchFoods, type Macros, ZERO } from '../../food/logic'
import { dayMacros, defaultQty, entryMacros, mealFit, recipeMacros, recipeMealKind, type Ctx } from '../../food/meals'
import type { FoodEntry } from '../../food/types'
import { mealLabel, type Meal, type MenuSlot, type Plan } from '../../nutrition/types'
import { buzz } from '../../lib/sound'
import { setSetting, useSetting } from '../../settings'
import { inputCls } from '../../ui'
import { NHEX } from './common'

const C = NHEX
const MACRO_COL = { p: 'var(--color-corpo)', c: 'var(--color-warn)', f: 'var(--color-acqua)' }

export function MacroLine({ m, big }: { m: Macros; big?: boolean }) {
  return (
    <span className={`num inline-flex flex-wrap items-baseline gap-x-2 ${big ? 'text-[15px]' : 'text-[12.5px]'}`}>
      <b className="text-ink">{Math.round(m.kcal)} kcal</b>
      <span style={{ color: MACRO_COL.p }}>P {r1(m.p)}</span>
      <span style={{ color: MACRO_COL.c }}>C {r1(m.c)}</span>
      <span style={{ color: MACRO_COL.f }}>G {r1(m.f)}</span>
    </span>
  )
}

const unitLabel = (e: { qty: number; unit: string }, food?: Food | null) => {
  const q = e.qty.toLocaleString('it-IT', { maximumFractionDigits: 1 })
  if (e.unit === 'porzioni') return `${q} ${e.qty === 1 ? 'porzione' : 'porzioni'}`
  if (e.unit === 'pz') return `${q} ${food?.pz?.label ?? 'pz'}${e.qty !== 1 && food?.pz ? '' : ''}`
  return `${q} ${e.unit}`
}

// ------------------------------------------------------------ quantity

function QtyPanel({ name, food, perPortion, initial, onSave, onBack, saveLabel }: {
  name: string
  food?: Food | null
  perPortion?: Macros // recipes
  initial: { qty: number; unit: string }
  onSave: (q: { qty: number; unit: string }) => void
  onBack: () => void
  saveLabel: string
}) {
  const [qty, setQty] = useState(initial.qty)
  const [unit, setUnit] = useState(initial.unit)
  const isRecipe = !!perPortion
  const m = isRecipe ? scaleM(perPortion!, qty) : macrosOf(food ?? null, gramsOf(qty, unit, food ?? null))
  const step = isRecipe ? 0.5 : unit === 'pz' ? 0.5 : qty >= 100 ? 10 : 5
  const quick = isRecipe ? [0.5, 1, 1.5, 2] : unit === 'pz' ? [0.5, 1, 2, 3] : [30, 50, 80, 100, 150, 200]
  const btn = 'flex h-12 w-12 items-center justify-center rounded-full bg-field font-semibold active:scale-90'
  const big = { fontSize: 26, lineHeight: 1 }
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg" aria-label="Indietro">‹</button>
        <div className="min-w-0 flex-1">
          <div className="display truncate text-[20px] font-semibold">{name}</div>
          {food && <div className="text-[12.5px] text-muted">per 100 g: {food.kcal} kcal · P {r1(food.p)} · C {r1(food.c)} · G {r1(food.f)}{food.pz ? ` · 1 ${food.pz.label} = ${food.pz.g} g` : ''}</div>}
          {isRecipe && <div className="text-[12.5px] text-muted">per porzione: {fmtKcal(perPortion!)}</div>}
        </div>
      </div>
      {!isRecipe && food?.pz && (
        <div className="flex gap-1 rounded-full bg-field p-1">
          {[['g', 'grammi'], ['pz', food.pz.label]].map(([u, l]) => (
            <button key={u} onClick={() => { if (u !== unit) { setUnit(u); setQty(u === 'pz' ? Math.max(0.5, Math.round((qty / food.pz!.g) * 2) / 2) : Math.round(qty * food.pz!.g)) } }}
              className="flex-1 rounded-full py-2 text-[14px] font-semibold" style={unit === u ? { background: 'var(--color-card)', color: C } : { color: 'var(--color-muted)' }}>{l}</button>
          ))}
        </div>
      )}
      <div className="flex items-center justify-center gap-4">
        <button className={btn} style={big} onClick={() => setQty((q) => Math.max(step, +(q - step).toFixed(2)))} aria-label="Meno">−</button>
        <label className="flex items-baseline gap-1">
          <input inputMode="decimal" value={String(qty).replace('.', ',')} onChange={(e) => { const v = Number(e.target.value.replace(',', '.')); if (!Number.isNaN(v)) setQty(v) }}
            className="num w-28 bg-transparent text-center outline-none" style={{ font: '700 44px/1.1 var(--font-display, Outfit), sans-serif' }} aria-label="Quantità" />
          <span className="text-lg text-muted">{isRecipe ? (qty === 1 ? 'porz.' : 'porz.') : unit === 'pz' ? food?.pz?.label : 'g'}</span>
        </label>
        <button className={btn} style={big} onClick={() => setQty((q) => +(q + step).toFixed(2))} aria-label="Più">+</button>
      </div>
      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
        {quick.map((q) => (
          <button key={q} onClick={() => setQty(q)} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold" style={qty === q ? { background: C, color: 'var(--on-accent)' } : { background: 'var(--color-field)' }}>
            {q.toLocaleString('it-IT')}{isRecipe || unit === 'pz' ? '' : ' g'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2 rounded-[18px] bg-field p-3 text-center">
        {[['kcal', Math.round(m.kcal), 'var(--color-ink)'], ['Proteine', `${r1(m.p)} g`, MACRO_COL.p], ['Carboidr.', `${r1(m.c)} g`, '#a87400'], ['Grassi', `${r1(m.f)} g`, MACRO_COL.f]].map(([l, v, col]) => (
          <div key={l as string}><div className="display num text-[20px] font-semibold" style={{ color: col as string }}>{v}</div><div className="text-[11.5px] text-muted">{l}</div></div>
        ))}
      </div>
      <button disabled={!(qty > 0)} onClick={() => onSave({ qty, unit: isRecipe ? 'porzioni' : unit })} className="h-12 w-full rounded-full text-[16px] font-semibold disabled:opacity-40" style={{ background: C, color: 'var(--on-accent)' }}>{saveLabel}</button>
    </div>
  )
}

// ------------------------------------------------------------ create a food

function NewFood({ initialName, onDone, onBack }: { initialName: string; onDone: (f: Food) => void; onBack: () => void }) {
  const [name, setName] = useState(initialName.charAt(0).toUpperCase() + initialName.slice(1))
  const [cat, setCat] = useState<FoodCat>('Dolci e snack')
  const [v, setV] = useState({ kcal: '', p: '', c: '', f: '', pzg: '', pzl: '' })
  const num = (s: string) => Number(s.replace(',', '.')) || 0
  const ok = name.trim() && num(v.kcal) > 0
  const field = (k: keyof typeof v, label: string) => (
    <label className="block"><span className="text-xs font-semibold text-muted">{label}</span>
      <input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={inputCls + ' mt-1'} /></label>
  )
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button onClick={onBack} className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg" aria-label="Indietro">‹</button>
        <div className="display text-[20px] font-semibold">Nuovo alimento</div>
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" className={inputCls} aria-label="Nome" />
      <select value={cat} onChange={(e) => setCat(e.target.value as FoodCat)} className={inputCls} aria-label="Categoria">
        {FOOD_CATS.map((c) => <option key={c}>{c}</option>)}
      </select>
      <p className="text-xs text-muted">Valori per 100 g, li trovi sull'etichetta.</p>
      <div className="grid grid-cols-2 gap-2">
        {field('kcal', 'Calorie (kcal)')}{field('p', 'Proteine (g)')}{field('c', 'Carboidrati (g)')}{field('f', 'Grassi (g)')}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {field('pzg', 'Un pezzo pesa (g), facoltativo')}
        <label className="block"><span className="text-xs font-semibold text-muted">Nome del pezzo</span>
          <input value={v.pzl} onChange={(e) => setV({ ...v, pzl: e.target.value })} placeholder="barretta, fetta…" className={inputCls + ' mt-1'} /></label>
      </div>
      <button disabled={!ok} onClick={async () => {
        const pz = num(v.pzg) > 0 ? { g: num(v.pzg), label: v.pzl.trim() || 'pz' } : undefined
        const data = { name: name.trim(), cat, kcal: num(v.kcal), p: num(v.p), c: num(v.c), f: num(v.f), pz }
        const id = await saveMyFood(data)
        onDone({ id, ...data, mine: true })
      }} className="h-12 w-full rounded-full text-[16px] font-semibold disabled:opacity-40" style={{ background: C, color: 'var(--on-accent)' }}>Salva alimento</button>
    </div>
  )
}

// ------------------------------------------------------------ picker

type Pick = { kind: 'food'; food: Food; qty?: { qty: number; unit: string } } | { kind: 'recipe'; id: string; qty?: number }

export function FoodPicker({ date, meal, onClose }: { date: string; meal: Meal; onClose: () => void }) {
  const ctx = useFoodCtx()
  const recent = useRecentEntries()
  const logs = useMealLogs([date])
  const log = logs.find((l) => l.meal === meal)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<'cibi' | 'ricette'>('cibi')
  const [cat, setCat] = useState<FoodCat | null>(null)
  const [pick, setPick] = useState<Pick | null>(null)
  const [creating, setCreating] = useState(false)
  const [flash, setFlash] = useState('')
  useBackClose(true, () => (creating ? setCreating(false) : pick ? setPick(null) : onClose()))
  const total = (log?.items ?? []).reduce((a, e) => addM(a, entryMacros(e, ctx)), ZERO)

  // foods that suit this meal come first (yogurt and oats at breakfast, chicken and pasta at lunch)
  const fit = useMemo(() => new Map(ctx.foods.map((f) => [f.id, mealFit(f, meal)])), [ctx.foods, meal])
  const foods = useMemo(() => {
    const list = cat ? ctx.foods.filter((f) => f.cat === cat) : ctx.foods.filter((f) => f.cat !== 'Erbe e spezie')
    return searchFoods(q, list, q ? 60 : 400, (f) => fit.get(f.id) ?? 0)
  }, [q, cat, ctx.foods, fit])
  const suggested = !q && !cat ? foods.filter((f) => (fit.get(f.id) ?? 0) >= 2).length : 0
  const recipes = useMemo(() => {
    const kind = recipeMealKind(meal)
    const all = [...ctx.recipeById.values()].map((r, i) => [r.meals.includes(kind as never) ? 0 : 1, i, r] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2])
    const n = q.trim().toLowerCase()
    return (n ? all.filter((r) => r.title.toLowerCase().includes(n)) : all).slice(0, 80)
  }, [q, ctx.recipeById, meal])

  const added = (name: string) => { buzz(10); setFlash(`${name} aggiunto`); setPick(null); setTimeout(() => setFlash(''), 1600) }

  let body: ReactNode
  if (creating) {
    body = <NewFood initialName={q} onBack={() => setCreating(false)} onDone={(f) => { setCreating(false); setPick({ kind: 'food', food: f }) }} />
  } else if (pick?.kind === 'food') {
    const f = pick.food
    body = <QtyPanel name={f.name} food={f} initial={pick.qty ?? defaultQty(f)} saveLabel={`Aggiungi a ${mealLabel(meal).toLowerCase()}`} onBack={() => setPick(null)}
      onSave={async (v) => { await addEntry(date, meal, { kind: 'food', ref: f.id, name: f.name, ...v }); added(f.name) }} />
  } else if (pick?.kind === 'recipe') {
    const r = ctx.recipeById.get(pick.id)!
    body = <QtyPanel name={r.title} perPortion={recipeMacros(r, ctx.idx)} initial={{ qty: pick.qty ?? 1, unit: 'porzioni' }} saveLabel={`Aggiungi a ${mealLabel(meal).toLowerCase()}`} onBack={() => setPick(null)}
      onSave={async (v) => { await addEntry(date, meal, { kind: 'recipe', ref: r.id, name: r.title, ...v }); added(r.title) }} />
  } else {
    body = (
      <>
        <div className="flex gap-1 rounded-full bg-field p-1">
          {([['cibi', 'Alimenti'], ['ricette', 'Ricette']] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className="flex-1 rounded-full py-2 text-[14px] font-semibold" style={tab === k ? { background: 'var(--color-card)', color: C } : { color: 'var(--color-muted)' }}>{l}</button>
          ))}
        </div>
        {tab === 'cibi' && !q && recent.length > 0 && (
          <div>
            <div className="mb-1.5 text-xs font-semibold text-muted">Usati di recente</div>
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
              {recent.map((e) => (
                <button key={e.kind + e.ref} onClick={() => {
                  if (e.kind === 'recipe') { if (ctx.recipeById.has(e.ref)) setPick({ kind: 'recipe', id: e.ref, qty: e.qty }) }
                  else { const f = ctx.foodById.get(e.ref); if (f) setPick({ kind: 'food', food: f, qty: { qty: e.qty, unit: e.unit } }) }
                }} className="shrink-0 rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold shadow-sm">{e.name} · {unitLabel(e, ctx.foodById.get(e.ref))}</button>
              ))}
            </div>
          </div>
        )}
        {tab === 'cibi' && (
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
            {FOOD_CATS.map((c) => (
              <button key={c} onClick={() => setCat(cat === c ? null : c)} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold"
                style={cat === c ? { background: C, color: 'var(--on-accent)' } : { background: 'color-mix(in srgb, var(--color-card) 75%, transparent)' }}>{c}</button>
            ))}
          </div>
        )}
        {tab === 'cibi' ? (
          <ul className="surface divide-y divide-line overflow-hidden">
            {foods.map((f, i) => (
              <li key={f.id}>
                {suggested > 0 && (i === 0 || i === suggested) && (
                  <div className="bg-field/60 px-4 pb-1.5 pt-2.5 text-xs font-semibold" style={{ color: i === 0 ? C : 'var(--color-muted)' }}>
                    {i === 0 ? `Consigliati per ${mealLabel(meal).toLowerCase()}` : 'Tutti gli alimenti'}
                  </div>
                )}
                <button onClick={() => setPick({ kind: 'food', food: f })} className="flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-field">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{f.name}{f.mine && <span className="ml-1.5 text-[11px] font-semibold" style={{ color: C }}>tuo</span>}</span>
                    <span className="block text-[12px] text-muted">{f.pz ? `1 ${f.pz.label} ${Math.round((f.kcal * f.pz.g) / 100)} kcal · ` : ''}100 g {f.kcal} kcal · P {r1(f.p)} g</span>
                  </span>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl" style={{ background: `color-mix(in srgb, ${C} 14%, transparent)`, color: C }}>+</span>
                </button>
              </li>
            ))}
            <li>
              <button onClick={() => setCreating(true)} className="w-full px-4 py-3 text-left text-[14px] font-semibold" style={{ color: C }}>
                {q ? `Non c'è? Crea “${q}”` : '+ Crea un alimento (dall’etichetta)'}
              </button>
            </li>
          </ul>
        ) : (
          <ul className="surface divide-y divide-line overflow-hidden">
            {recipes.map((r) => {
              const m = recipeMacros(r, ctx.idx)
              return (
                <li key={r.id}>
                  <button onClick={() => setPick({ kind: 'recipe', id: r.id })} className="flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-field">
                    <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{r.title}</span><span className="block text-[12px] text-muted">a porzione {Math.round(m.kcal)} kcal · P {r1(m.p)} g</span></span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xl" style={{ background: `color-mix(in srgb, ${C} 14%, transparent)`, color: C }}>+</span>
                  </button>
                </li>
              )
            })}
            {!recipes.length && <li className="px-4 py-3 text-sm text-muted">Nessuna ricetta trovata.</li>}
          </ul>
        )}
      </>
    )
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f3f5f0] sheet-bg" role="dialog" aria-label={`Aggiungi a ${mealLabel(meal)}`}>
      <div className="px-4 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}>
        <div className="mb-2 flex items-center justify-between">
          <div><div className="text-xs font-semibold" style={{ color: C }}>{mealLabel(meal)}</div><div className="display text-[22px] font-bold">Aggiungi cibo</div></div>
          <button onClick={onClose} className="rounded-full bg-card px-4 py-2 text-[15px] font-semibold shadow-sm">Fine</button>
        </div>
        {!pick && !creating && (
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'cibi' ? 'Cerca: pollo, banana, yogurt…' : 'Cerca una ricetta'} aria-label="Cerca"
            className="h-11 w-full rounded-full bg-card px-4 text-[16px] shadow-sm outline-none ring-1 ring-line" />
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-28">{body}</div>
      <div className="absolute inset-x-0 bottom-0 border-t border-line bg-card/90 px-4 pt-3 backdrop-blur" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 14px)' }}>
        {flash ? <div className="text-[14px] font-semibold" style={{ color: C }}>✓ {flash}</div> : (
          <div className="flex items-center justify-between gap-2 text-[14px]">
            <span className="text-muted">Nel pasto: {log?.items.length ?? 0} {log?.items.length === 1 ? 'alimento' : 'alimenti'}</span>
            <MacroLine m={total} />
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

// ------------------------------------------------------------ in the meal card

function EditEntry({ e, date, meal, ctx, onClose }: { e: FoodEntry; date: string; meal: Meal; ctx: Ctx; onClose: () => void }) {
  const f = e.kind === 'food' ? ctx.foodById.get(e.ref) ?? null : null
  const r = e.kind === 'recipe' ? ctx.recipeById.get(e.ref) : undefined
  useBackClose(true, onClose)
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end bg-[#0b0c18]/45" onClick={onClose}>
      <div className="mx-auto w-full max-w-xl rounded-t-[28px] bg-card p-5" onClick={(ev) => ev.stopPropagation()} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
        <QtyPanel name={e.name} food={f} perPortion={r ? recipeMacros(r, ctx.idx) : undefined} initial={{ qty: e.qty, unit: e.unit }} saveLabel="Salva" onBack={onClose}
          onSave={async (v) => { await updateEntry(date, meal, e.id, v); onClose() }} />
        <button onClick={async () => { await removeEntry(date, meal, e.id); onClose() }} className="mt-2 w-full py-2.5 text-[15px] font-semibold text-bad">Togli dal pasto</button>
      </div>
    </div>,
    document.body,
  )
}

/** Foods added to a meal + "Aggiungi cibo" + meal total (plan foods included via `base`). */
export function MealFoods({ date, meal, base, compact }: { date: string; meal: Meal; base?: Macros; compact?: boolean }) {
  const ctx = useFoodCtx()
  const log = useMealLogs([date]).find((l) => l.meal === meal)
  const [picker, setPicker] = useState(false)
  const [edit, setEdit] = useState<FoodEntry | null>(null)
  const items = log?.items ?? []
  const total = items.reduce((a, e) => addM(a, entryMacros(e, ctx)), base ?? ZERO)
  return (
    <div className={items.length || !compact ? 'mt-2' : 'mt-1.5'}>
      {items.length > 0 && (
        <ul className="space-y-1">
          {items.map((e) => {
            const m = entryMacros(e, ctx)
            return (
              <li key={e.id} className="flex items-center gap-2">
                <button onClick={() => setEdit(e)} className="flex min-w-0 flex-1 items-baseline gap-1.5 text-left text-[15px]">
                  <span className="truncate">{e.name}</span>
                  <span className="shrink-0 text-[13px] text-muted">{unitLabel(e, ctx.foodById.get(e.ref))}</span>
                </button>
                <span className="num shrink-0 text-[12.5px] text-muted">{Math.round(m.kcal)} kcal</span>
                <button onClick={() => removeEntry(date, meal, e.id)} className="shrink-0 px-1 text-muted" aria-label={`Togli ${e.name}`}>✕</button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <button onClick={() => setPicker(true)} className="shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 font-semibold" style={{ background: 'var(--color-card)', color: C, fontSize: 13 }}>+ Aggiungi cibo</button>
        {total.kcal > 0 && <MacroLine m={total} />}
      </div>
      {picker && <FoodPicker date={date} meal={meal} onClose={() => setPicker(false)} />}
      {edit && <EditEntry e={edit} date={date} meal={meal} ctx={ctx} onClose={() => setEdit(null)} />}
    </div>
  )
}

// ------------------------------------------------------------ day total and goals

export function DayTotals({ m, title = 'Totale del giorno' }: { m: Macros; title?: string }) {
  const s = useSetting('nutrition')
  const goals = s.goals ?? { kcal: null, p: null, c: null, f: null }
  const [editing, setEditing] = useState(false)
  const bars: [keyof Macros, string, string, number | null][] = [
    ['p', 'Proteine', MACRO_COL.p, goals.p], ['c', 'Carboidrati', '#e0a012', goals.c], ['f', 'Grassi', MACRO_COL.f, goals.f],
  ]
  return (
    <section className="surface p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="display text-[17px] font-semibold">{title}</h2>
        <button onClick={() => setEditing(!editing)} className="text-[13px] font-semibold" style={{ color: C }}>{editing ? 'Fatto' : 'Obiettivi'}</button>
      </div>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="display num text-[34px] font-bold leading-none">{Math.round(m.kcal).toLocaleString('it-IT')}</span>
        <span className="text-muted">{goals.kcal ? `/ ${goals.kcal.toLocaleString('it-IT')} kcal` : 'kcal'}</span>
      </div>
      {goals.kcal ? (
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-field">
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, (m.kcal / goals.kcal) * 100)}%`, background: m.kcal > goals.kcal * 1.05 ? '#d0425f' : C }} />
        </div>
      ) : null}
      <div className="mt-3 grid grid-cols-3 gap-3">
        {bars.map(([k, l, col, g]) => (
          <div key={k}>
            <div className="text-[12px] text-muted">{l}</div>
            <div className="num text-[16px] font-semibold" style={{ color: col }}>{r1(m[k])}{g ? <span className="text-[12px] font-normal text-muted"> / {g} g</span> : ' g'}</div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-field"><div className="h-full rounded-full" style={{ width: `${g ? Math.min(100, (m[k] / g) * 100) : Math.min(100, (m[k] * (k === 'f' ? 9 : 4) / Math.max(1, m.kcal)) * 100)}%`, background: col }} /></div>
          </div>
        ))}
      </div>
      {editing && (
        <div className="mt-3 grid grid-cols-4 gap-2 border-t border-line pt-3">
          {(['kcal', 'p', 'c', 'f'] as const).map((k) => (
            <label key={k} className="block"><span className="text-[11.5px] font-semibold text-muted">{k === 'kcal' ? 'kcal' : k === 'p' ? 'Proteine g' : k === 'c' ? 'Carboidr. g' : 'Grassi g'}</span>
              <input inputMode="numeric" defaultValue={goals[k] ?? ''} onBlur={(e) => setSetting('nutrition', { goals: { ...goals, [k]: Number(e.target.value) || null } })}
                className="num mt-1 h-10 w-full rounded-[10px] bg-field px-2 text-[15px] outline-none" aria-label={`Obiettivo ${k}`} /></label>
          ))}
          <p className="col-span-4 text-[11.5px] text-muted">Facoltativi: se il nutrizionista te li ha dati, inseriscili qui.</p>
        </div>
      )}
      <p className="mt-2 text-[11px] text-muted">Valori indicativi da tabelle di composizione (CREA, USDA). Pasta, riso e legumi secchi a peso crudo.</p>
    </section>
  )
}

/** A meal without a plan slot: just the foods you add. */
export function FreeMeal({ date, meal, compact }: { date: string; meal: Meal; compact?: boolean }) {
  return (
    <div className="rounded-[18px] bg-field p-3.5">
      <div className="text-xs font-semibold" style={{ color: C }}>{mealLabel(meal)}</div>
      <MealFoods date={date} meal={meal} compact={compact} />
    </div>
  )
}

/** Live total of a day (plan picks + added foods). */
export function useDayMacros(date: string, slots: MenuSlot[], plan: Plan | null | undefined): Macros {
  const ctx = useFoodCtx()
  const logs = useMealLogs([date])
  return dayMacros(date, slots, logs, plan, ctx)
}
