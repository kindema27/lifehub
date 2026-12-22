import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addWater, deleteWater, refreshWaterReminders, setDayMeta, useWaterToday, waterHistory } from '../data'
import { db, newId } from '../db'
import { DEFAULTS, allDrinks, setSetting, useSetting } from '../settings'
import { isHot, maxTemp, refreshForecast, searchCity, setCity, useForecastVersion } from '../lib/weather'
import { withUndo } from '../lib/toast'
import { Button, Card, Chip, Empty, Page, Ring, fmtDate, fmtL, fmtTime } from '../ui'

const C = 'var(--color-acqua)'
const HEX = 'var(--color-acqua)'

export function WaterQuick({ compact = false }: { compact?: boolean }) {
  const water = useSetting('water')
  const { goal, drunk } = useWaterToday()
  const total = goal?.total ?? 0
  const missing = Math.max(0, total - drunk)
  return (
    <div className="flex items-center gap-4">
      <Ring value={drunk} max={total} color={HEX} size={compact ? 104 : 148} stroke={compact ? 10 : 13}>
        <div className={`num font-semibold ${compact ? 'text-xl' : 'text-3xl'}`}>{fmtL(drunk)}</div>
        <div className="text-xs text-muted">di {fmtL(total)} L</div>
      </Ring>
      <div className="flex-1">
        <div className="text-sm text-muted">{missing > 0 ? `Mancano ${fmtL(missing)} L` : 'Obiettivo raggiunto'}</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button color={C} onClick={() => addWater(water.dose)}>+{water.dose} ml</Button>
          {!compact && water.doses.filter((d) => d !== water.dose).map((d) => (
            <Button key={d} variant="soft" color={C} onClick={() => addWater(d)}>+{d}</Button>
          ))}
        </div>
      </div>
    </div>
  )
}

const TRAINING = [0, 30, 60, 90, 120]

function BottleIcon({ ml }: { ml: number }) {
  const h = Math.round(14 + Math.min(1, ml / 1000) * 14)
  return (
    <svg width="22" height="30" viewBox="0 0 22 30" aria-hidden className="shrink-0">
      <rect x="6" y={30 - h - 3} width="10" height="3" rx="1" fill={HEX} opacity=".55" />
      <rect x="3" y={30 - h} width="16" height={h} rx="4" fill="none" stroke={HEX} strokeWidth="1.8" />
      <rect x="5" y={30 - h * 0.62} width="12" height={h * 0.62 - 2} rx="2.5" fill={HEX} opacity=".35" />
    </svg>
  )
}

function BottlesEditor() {
  const water = useSetting('water')
  const list = water.bottles ?? DEFAULTS.water.bottles!
  const [label, setLabel] = useState('')
  const [ml, setMl] = useState('')
  const save = (bottles: typeof list) => setSetting('water', { bottles })
  return (
    <div className="mt-3 rounded-[16px] bg-paper p-3">
      <ul className="space-y-1.5">
        {list.map((b) => (
          <li key={b.key} className="flex items-center gap-2 text-sm">
            <span className="flex-1">{b.label}</span><span className="num text-muted">{b.ml} ml</span>
            <button className="px-2 text-muted" onClick={() => save(list.filter((x) => x.key !== b.key))} aria-label={`Togli ${b.label}`}>✕</button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <input className="min-w-0 flex-1 rounded-xl bg-field px-3 py-2 text-sm outline-none" placeholder="Nome (es. Borraccia rossa)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <input className="w-20 rounded-xl bg-field px-3 py-2 text-sm num outline-none" inputMode="numeric" placeholder="ml" value={ml} onChange={(e) => setMl(e.target.value)} />
        <Button variant="soft" color={C} disabled={!label.trim() || !(Number(ml) > 0)} onClick={() => { void save([...list, { key: newId(), label: label.trim(), ml: Number(ml) }].sort((a, b) => a.ml - b.ml)); setLabel(''); setMl('') }}>+</Button>
      </div>
    </div>
  )
}

/** Hot day: decided by the forecast of the chosen city, or by hand. */
function HeatRow({ explicit, day }: { explicit: boolean | null; day: string }) {
  const water = useSetting('water')
  useForecastVersion()
  const [q, setQ] = useState('')
  const [found, setFound] = useState<Awaited<ReturnType<typeof searchCity>>>([])
  const [picking, setPicking] = useState(false)
  const t = maxTemp(day)
  const auto = isHot(null, day, water)
  useEffect(() => { void refreshForecast() }, [water.city?.lat])
  useEffect(() => {
    if (!picking) return
    const h = setTimeout(() => void searchCity(q).then(setFound).catch(() => setFound([])), 350)
    return () => clearTimeout(h)
  }, [q, picking])
  const opt = (v: boolean | null, label: string) => (
    <Chip active={explicit === v} color={HEX} onClick={() => setDayMeta({ hot: v }, day)}>{label}</Chip>
  )
  return (
    <div className="mb-3">
      <div className="mb-1 text-sm text-muted">Giornata calda</div>
      <div className="flex flex-wrap gap-2">
        {opt(null, water.city ? `Dal meteo${t != null ? ` · ${Math.round(t)}°` : ''}${auto ? ' · sì' : ''}` : 'Dal meteo')}
        {opt(true, 'Sì')}
        {opt(false, 'No')}
      </div>
      <div className="mt-1.5 text-xs text-muted">
        {water.city ? <>Meteo di <b className="text-ink">{water.city.name}</b>: da {water.hotFrom ?? 28}° conta come caldo (+{water.hotExtraMl} ml). </> : 'Scegli la città: nei giorni caldi l\'obiettivo sale da solo. '}
        <button className="font-semibold underline" style={{ color: HEX }} onClick={() => setPicking(!picking)}>{water.city ? 'Cambia città' : 'Scegli la città'}</button>
      </div>
      {picking && (
        <div className="mt-2 rounded-[16px] bg-paper p-3">
          <input autoFocus className="w-full rounded-xl bg-field px-3 py-2 text-[15px] outline-none" placeholder="Cerca la città" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Città" />
          <ul className="mt-1">
            {found.map((c) => (
              <li key={`${c.lat},${c.lon}`}><button className="w-full py-2 text-left text-sm" onClick={async () => { await setCity({ name: c.name, lat: c.lat, lon: c.lon }); setPicking(false); setQ('') }}>{c.label}</button></li>
            ))}
          </ul>
          {water.city && <button className="mt-1 text-sm text-muted underline" onClick={async () => { await setCity(null); setPicking(false) }}>Non usare il meteo</button>}
        </div>
      )}
    </div>
  )
}

export default function Acqua() {
  const water = useSetting('water')
  const { goal, drunk, logs, meta, day } = useWaterToday()
  const [drink, setDrink] = useState('acqua')
  const [custom, setCustom] = useState('')
  const [next, setNext] = useState<Date[]>([])
  const history = useLiveQuery(() => waterHistory(7), [day, logs.length, goal?.total]) ?? []
  const dayMetaRow = useLiveQuery(() => db.dayMeta.get(day), [day])

  useEffect(() => {
    void refreshWaterReminders().then(setNext)
  }, [drunk, goal?.total, water.remindersOn, water.start, water.end, water.dose])

  const [editBottles, setEditBottles] = useState(false)
  const drinks = allDrinks(water.drinks)
  const bottles = water.bottles ?? DEFAULTS.water.bottles!
  const drinkInfo = drinks.find((d) => d.key === drink) ?? drinks[0]
  const maxHist = Math.max(1, ...history.map((h) => Math.max(h.ml, h.goal)))

  return (
    <Page title="Acqua" subtitle={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })} accent={C}>
      <Card>
        <WaterQuick />
        <div className="mt-4 text-sm text-muted">
          {water.remindersOn
            ? next.length
              ? <>Prossimo promemoria alle <b className="text-ink">{fmtTime(next[0])}</b> · poi ogni ~{next.length > 1 ? Math.round((next[1].getTime() - next[0].getTime()) / 60000) : '—'} min</>
              : 'Nessun altro promemoria oggi'
            : 'Promemoria disattivati (Impostazioni)'}
        </div>
      </Card>

      <Card title="Registra">
        <div className="no-scrollbar -mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {drinks.map((d) => (
            <Chip key={d.key} active={drink === d.key} color={HEX} onClick={() => setDrink(d.key)}>
              {d.label}{d.coef !== 1 && <span className="opacity-70"> ×{String(d.coef).replace('.', ',')}</span>}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {bottles.map((b) => (
            <button key={b.key} onClick={() => addWater(b.ml, drink)} className="flex items-center gap-2 rounded-[16px] px-3 py-2.5 text-left active:scale-[.97]" style={{ background: `color-mix(in srgb, ${HEX} 12%, transparent)` }}>
              <BottleIcon ml={b.ml} />
              <span className="min-w-0"><span className="block truncate text-[14px] font-semibold">{b.label}</span><span className="num block text-[12.5px] text-muted">{b.ml} ml</span></span>
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input className="w-24 rounded-xl bg-field px-3 py-2 num outline-none" inputMode="numeric" placeholder="ml" value={custom} onChange={(e) => setCustom(e.target.value)} aria-label="Millilitri" />
          <Button variant="soft" color={C} disabled={!(Number(custom) > 0)} onClick={() => { void addWater(Number(custom), drink); setCustom('') }}>Aggiungi</Button>
          <button className="ml-auto text-sm font-semibold" style={{ color: HEX }} onClick={() => setEditBottles(!editBottles)}>{editBottles ? 'Fatto' : 'Le mie borracce'}</button>
        </div>
        {editBottles && <BottlesEditor />}
        {drinkInfo.coef !== 1 && <p className="mt-2 text-xs text-muted">{drinkInfo.label}: conta al {Math.round(drinkInfo.coef * 100)}% (modificabile in Impostazioni).</p>}
      </Card>

      <Card title="Obiettivo di oggi">
        <div className="mb-1 text-sm text-muted">Allenamento oggi</div>
        <div className="mb-3 flex flex-wrap gap-2">
          {TRAINING.map((m) => (
            <Chip key={m} active={meta.trainingMin === m} color={HEX} onClick={() => setDayMeta({ trainingMin: m }, day)}>
              {m === 0 ? 'Riposo' : `${m} min`}
            </Chip>
          ))}
        </div>
        <HeatRow explicit={meta.hot} day={day} />
        {goal && (
          <table className="w-full text-sm num">
            <tbody className="[&_td]:py-1">
              <tr><td className="text-muted">{goal.fromWeight ? `Base: peso × ${water.mlPerKg} ml` : 'Base (riferimento EFSA, manca il peso)'}</td><td className="text-right">{goal.base} ml</td></tr>
              <tr><td className="text-muted">Allenamento ({meta.trainingMin} min)</td><td className="text-right">+{goal.training} ml</td></tr>
              <tr><td className="text-muted">Caldo</td><td className="text-right">+{goal.hot} ml</td></tr>
              <tr className="border-t border-line font-semibold"><td className="pt-2">Totale</td><td className="pt-2 text-right">{fmtL(goal.total)} L</td></tr>
            </tbody>
          </table>
        )}
        {!dayMetaRow && <p className="mt-2 text-xs text-muted">Dalla fase 3 l'allenamento verrà letto in automatico dalle sessioni e dal Google Watch.</p>}
      </Card>

      <Card title="Oggi">
        {logs.length === 0 ? (
          <Empty>Ancora niente. Il primo bicchiere?</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {logs.map((l) => {
              const d = drinks.find((x) => x.key === l.drink)
              return (
                <li key={l.id} className="flex items-center justify-between py-2">
                  <span className="text-sm"><span className="num text-muted">{fmtTime(l.at)}</span> · {d?.label ?? l.drink}</span>
                  <span className="flex items-center gap-3">
                    <span className="num">{l.ml} ml{l.coef !== 1 && <span className="text-xs text-muted"> → {Math.round(l.ml * l.coef)}</span>}</span>
                    <button className="text-xs text-muted underline" onClick={() => void withUndo('Tolto', [['waterLogs', l.id]], () => deleteWater(l.id), refreshWaterReminders)}>togli</button>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      <Card title="Ultimi 7 giorni">
        <div className="flex h-32 items-end gap-2">
          {history.map((h) => {
            const ok = h.ml >= h.goal
            return (
              <div key={h.day} className="flex h-full flex-1 flex-col items-center gap-1">
                <div className="relative w-full flex-1">
                  <div className="absolute inset-x-0 border-t border-dashed border-muted/40" style={{ bottom: `${(h.goal / maxHist) * 100}%` }} />
                  <div className="absolute inset-x-1 bottom-0 rounded-t-md" style={{ height: `${(h.ml / maxHist) * 100}%`, background: ok ? HEX : `${HEX}66` }} />
                </div>
                <div className="text-[10px] text-muted">{fmtDate(h.day + 'T12:00', { weekday: 'narrow' })}</div>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-xs text-muted">Tratteggio = obiettivo del giorno. Barre piene = obiettivo raggiunto.</p>
      </Card>
    </Page>
  )
}
