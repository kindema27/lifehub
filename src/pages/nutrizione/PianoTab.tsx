import { useEffect, useState } from 'react'
import { newId } from '../../db'
import { deletePlan, emptyDay, loadSamplePlan, newPlan, savePlan, usePlans } from '../../nutrition/data'
import { PROTEIN_GROUPS } from '../../nutrition/catalog'
import { MEALS, mealLabel, type Choice, type Meal, type Plan, type PlanDay, type PlanOption } from '../../nutrition/types'
import { setSetting, useSetting } from '../../settings'
import { Button, Card, Chip, Field, inputCls } from '../../ui'
import { NC, NHEX } from './common'
import { ImportPanel } from './Import'
import { saveTextFile } from '../../lib/files'
import { planToText } from '../../nutrition/planText'
import { withUndo } from '../../lib/toast'

const fileName = (name: string) => {
  const slug = name.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lifehub'
  return `${slug.startsWith('piano') ? slug : `piano-${slug}`}.txt`
}
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']
const UNITS = ['g', 'ml', 'pz', 'q.b.', 'cucchiai', 'cucchiaini', 'fette']

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

function ChoiceRow({ c, onChange, onRemove }: { c: Choice; onChange: (c: Choice) => void; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <input className="min-w-0 flex-1 rounded-lg border border-line px-2 py-1.5 text-sm" value={c.food} placeholder="Alimento" onChange={(e) => onChange({ ...c, food: e.target.value })} />
      <input
        className="w-16 rounded-lg border border-line px-2 py-1.5 text-right text-sm num"
        inputMode="decimal"
        value={c.qty ?? ''}
        placeholder="—"
        onChange={(e) => { const v = e.target.value.replace(',', '.'); onChange({ ...c, qty: v === '' ? null : Number(v) || 0 }) }}
      />
      <select className="w-[74px] rounded-lg border border-line bg-card px-1 py-1.5 text-sm" value={c.unit} onChange={(e) => onChange({ ...c, unit: e.target.value })}>
        {[...new Set([c.unit, ...UNITS])].filter(Boolean).map((u) => <option key={u}>{u}</option>)}
      </select>
      {onRemove && <button className="px-1 text-muted" onClick={onRemove} aria-label="Rimuovi">✕</button>}
    </div>
  )
}

function OptionEditor({ o, onChange, onRemove }: { o: PlanOption; onChange: (o: PlanOption) => void; onRemove: () => void }) {
  return (
    <div className="rounded-xl border border-line p-3">
      <div className="mb-2 flex items-center gap-2">
        <input className="flex-1 rounded-lg border border-transparent px-1 py-1 text-sm font-semibold hover:border-line" value={o.label} onChange={(e) => onChange({ ...o, label: e.target.value })} />
        <button className="text-xs text-muted underline" onClick={onRemove}>elimina opzione</button>
      </div>
      <div className="space-y-2">
        {o.items.map((it, ii) => (
          <div key={it.id} className="rounded-lg bg-paper p-2">
            {it.choices.map((c, ci) => (
              <div key={ci}>
                {ci > 0 && <div className="py-0.5 pl-1 text-[11px] text-muted">oppure</div>}
                <ChoiceRow
                  c={c}
                  onChange={(nc) => { const n = clone(o); n.items[ii].choices[ci] = nc; onChange(n) }}
                  onRemove={() => {
                    const n = clone(o)
                    n.items[ii].choices.splice(ci, 1)
                    if (!n.items[ii].choices.length) n.items.splice(ii, 1)
                    onChange(n)
                  }}
                />
              </div>
            ))}
            <button className="mt-1 text-xs font-medium" style={{ color: NHEX }} onClick={() => { const n = clone(o); n.items[ii].choices.push({ food: '', qty: null, unit: 'g' }); onChange(n) }}>
              + alimento equivalente (oppure)
            </button>
          </div>
        ))}
      </div>
      <button className="mt-2 text-sm font-medium" style={{ color: NHEX }} onClick={() => onChange({ ...o, items: [...o.items, { id: newId(), choices: [{ food: '', qty: null, unit: 'g' }] }] })}>
        + alimento
      </button>
    </div>
  )
}

function DayEditor({ day, onChange }: { day: PlanDay; onChange: (d: PlanDay) => void }) {
  const present = new Set(day.slots.map((s) => s.meal))
  const sorted = [...day.slots].sort((a, b) => MEALS.findIndex((m) => m.key === a.meal) - MEALS.findIndex((m) => m.key === b.meal))
  const setSlotOptions = (meal: Meal, options: PlanOption[]) =>
    onChange({ ...day, slots: day.slots.map((s) => (s.meal === meal ? { ...s, options } : s)) })
  return (
    <div className="space-y-4">
      {sorted.map((slot) => (
        <div key={slot.meal}>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold" style={{ color: NHEX }}>{mealLabel(slot.meal)}</h3>
            <button className="text-xs text-muted underline" onClick={() => onChange({ ...day, slots: day.slots.filter((s) => s.meal !== slot.meal) })}>rimuovi pasto</button>
          </div>
          <div className="space-y-2">
            {slot.options.map((o, oi) => (
              <OptionEditor
                key={o.id}
                o={o}
                onChange={(no) => setSlotOptions(slot.meal, slot.options.map((x, j) => (j === oi ? no : x)))}
                onRemove={() => setSlotOptions(slot.meal, slot.options.filter((_, j) => j !== oi))}
              />
            ))}
          </div>
          <button
            className="mt-2 text-sm font-medium"
            style={{ color: NHEX }}
            onClick={() => setSlotOptions(slot.meal, [...slot.options, { id: newId(), label: `Opzione ${slot.options.length + 1}`, items: [{ id: newId(), choices: [{ food: '', qty: null, unit: 'g' }] }] }])}
          >
            + opzione per {mealLabel(slot.meal).toLowerCase()}
          </button>
        </div>
      ))}
      {MEALS.some((m) => !present.has(m.key)) && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          <span className="text-sm text-muted">Aggiungi pasto:</span>
          {MEALS.filter((m) => !present.has(m.key)).map((m) => (
            <Chip key={m.key} onClick={() => onChange({ ...day, slots: [...day.slots, { meal: m.key, options: [{ id: newId(), label: 'Opzione 1', items: [{ id: newId(), choices: [{ food: '', qty: null, unit: 'g' }] }] }] }] })}>
              {m.label}
            </Chip>
          ))}
        </div>
      )}
    </div>
  )
}

function VarietyCard() {
  const s = useSetting('nutrition')
  return (
    <Card title="Regole di varietà">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Non ripetere entro (giorni)">
          <input className={inputCls} inputMode="numeric" defaultValue={s.rotationDays} key={s.rotationDays} onBlur={(e) => { const n = Number(e.target.value); if (n >= 1 && n <= 7) void setSetting('nutrition', { rotationDays: n }) }} />
        </Field>
        <label className="flex items-end gap-2 pb-3 text-sm">
          <input type="checkbox" className="h-4 w-4" checked={s.avoidSameLunchDinner} onChange={(e) => setSetting('nutrition', { avoidSameLunchDinner: e.target.checked })} />
          Pranzo e cena diversi
        </label>
      </div>
      <div className="mt-3 text-sm text-muted">Volte a settimana per fonte proteica (0 = nessun obiettivo). Usa i valori del nutrizionista.</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {PROTEIN_GROUPS.map((g) => (
          <label key={g} className="flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-1.5 text-sm capitalize">
            {g}
            <input
              className="w-12 rounded-md border border-line bg-card px-2 py-1 text-right num"
              inputMode="numeric"
              defaultValue={s.targets[g] ?? 0}
              key={`${g}${s.targets[g] ?? 0}`}
              onBlur={(e) => { const n = Math.max(0, Math.min(14, Number(e.target.value) || 0)); void setSetting('nutrition', { targets: { ...s.targets, [g]: n } }) }}
            />
          </label>
        ))}
      </div>
      <div className="mt-3 grid gap-3">
        <Field label="Alimenti da evitare (separati da virgola)">
          <input className={inputCls} defaultValue={s.excluded.join(', ')} key={s.excluded.join()} onBlur={(e) => setSetting('nutrition', { excluded: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
        </Field>
        <Field label="Preferiti (separati da virgola)">
          <input className={inputCls} defaultValue={s.favorites.join(', ')} key={s.favorites.join()} onBlur={(e) => setSetting('nutrition', { favorites: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} />
        </Field>
      </div>
    </Card>
  )
}

export default function PianoTab({ plan }: { plan: Plan }) {
  const plans = usePlans()
  const nutrition = useSetting('nutrition')
  const [draft, setDraft] = useState<Plan>(() => clone(plan))
  const [dayIdx, setDayIdx] = useState(0)
  const [saved, setSaved] = useState(true)
  const [showImport, setShowImport] = useState(false)

  useEffect(() => {
    setDraft(clone(plan))
    setSaved(true)
    setDayIdx(0)
  }, [plan.id, plan.updatedAt])

  const change = (p: Plan) => {
    setDraft(p)
    setSaved(false)
  }
  const day = draft.days[Math.min(dayIdx, draft.days.length - 1)]

  return (
    <>
      <Card title="Piano attivo">
        <input className={inputCls + ' font-semibold'} value={draft.name} onChange={(e) => change({ ...draft, name: e.target.value })} />
        {draft.notes && (
          <details className="mt-2 text-sm text-muted">
            <summary className="cursor-pointer">Note e regole del piano</summary>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">{draft.notes.split('\n').filter(Boolean).map((n, i) => <li key={i}>{n}</li>)}</ul>
          </details>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {draft.days.map((d, i) => (
            <Chip key={d.id} active={i === dayIdx} color={NHEX} onClick={() => setDayIdx(i)}>{d.label}</Chip>
          ))}
          <button className="text-sm font-medium" style={{ color: NHEX }} onClick={() => { change({ ...draft, days: [...draft.days, emptyDay(`Giorno ${draft.days.length + 1}`)] }); setDayIdx(draft.days.length) }}>+ giorno</button>
        </div>

        {draft.days.length > 1 && (
          <div className="mt-3">
            <div className="mb-1 text-sm text-muted">Quale giorno del piano usare in ogni giorno della settimana</div>
            <div className="grid grid-cols-7 gap-1">
              {WEEKDAYS.map((w, i) => (
                <label key={w} className="text-center text-[11px] text-muted">
                  {w}
                  <select
                    className="mt-0.5 w-full rounded-md border border-line bg-card px-0.5 py-1 text-[11px]"
                    value={draft.weekMap[i] ?? ''}
                    onChange={(e) => { const wm = [...draft.weekMap]; wm[i] = e.target.value || null; change({ ...draft, weekMap: wm }) }}
                  >
                    <option value="">auto</option>
                    {draft.days.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
                  </select>
                </label>
              ))}
            </div>
          </div>
        )}

        {day && (
          <div className="mt-4 border-t border-line pt-4">
            <div className="mb-3 flex items-center gap-2">
              <input className={inputCls} value={day.label} onChange={(e) => change({ ...draft, days: draft.days.map((d) => (d.id === day.id ? { ...d, label: e.target.value } : d)) })} />
              {draft.days.length > 1 && (
                <Button variant="ghost" onClick={() => { change({ ...draft, days: draft.days.filter((d) => d.id !== day.id), weekMap: draft.weekMap.map((w) => (w === day.id ? null : w)) }); setDayIdx(0) }}>Elimina giorno</Button>
              )}
            </div>
            <DayEditor day={day} onChange={(nd) => change({ ...draft, days: draft.days.map((d) => (d.id === nd.id ? nd : d)) })} />
          </div>
        )}
      </Card>

      {!saved && (
        <>
          <div className="h-20" aria-hidden />
          <div className="fixed inset-x-0 z-30 px-4" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
            <div className="mx-auto flex max-w-md items-center gap-3 rounded-full bg-solid py-2 pl-5 pr-2 text-on-solid shadow-[0_12px_30px_-10px_rgba(16,24,40,0.5)]">
              <span className="flex-1 whitespace-nowrap text-sm font-medium">Non salvato</span>
              <button className="rounded-full px-3 py-2 text-sm font-semibold text-white/70" onClick={() => { setDraft(clone(plan)); setSaved(true) }}>Annulla</button>
              <button className="rounded-full px-5 py-2 text-sm font-semibold text-on-accent" style={{ background: NHEX }} onClick={async () => { await savePlan({ ...draft, active: true }); setSaved(true) }}>Salva piano</button>
            </div>
          </div>
        </>
      )}

      <VarietyCard />

      <Card title="Altri piani">
        <ul className="divide-y divide-line">
          {plans.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2 text-sm">
              <span>{p.name}{p.active && <span className="ml-2 text-xs" style={{ color: NHEX }}>attivo</span>}</span>
              <span className="flex gap-3">
                {!p.active && <button className="underline" onClick={() => savePlan({ ...p, active: true })}>Attiva</button>}
                <button className="underline" onClick={() => void saveTextFile(fileName(p.name), planToText(p, p.active ? nutrition.targets : {}))}>Esporta</button>
                <button className="text-muted underline" onClick={() => void withUndo(`Piano "${p.name}" eliminato`, [['plans', p.id]], () => deletePlan(p.id))}>Elimina</button>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="soft" color={NC} onClick={() => setShowImport(!showImport)}>{showImport ? 'Chiudi import' : 'Importa un piano'}</Button>
          <Button variant="ghost" onClick={() => savePlan(newPlan())}>Nuovo piano vuoto</Button>
          {!plans.some((p) => p.name === 'Piano di esempio') && <Button variant="ghost" onClick={() => loadSamplePlan()}>Piano di esempio</Button>}
        </div>
      </Card>
      {showImport && <ImportPanel onDone={() => setShowImport(false)} />}
    </>
  )
}
