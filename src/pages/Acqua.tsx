import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { addWater, deleteWater, refreshWaterReminders, setDayMeta, useWaterToday, waterHistory } from '../data'
import { db } from '../db'
import { useSetting } from '../settings'
import { Button, Card, Chip, Empty, Page, Ring, fmtDate, fmtL, fmtTime } from '../ui'

const C = 'var(--color-acqua)'
const HEX = '#2878c8'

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

  const drinkInfo = water.drinks.find((d) => d.key === drink) ?? water.drinks[0]
  const maxHist = Math.max(1, ...history.map((h) => Math.max(h.ml, h.goal)))

  return (
    <Page title="Idratazione" subtitle={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })} accent={C}>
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
        <div className="mb-3 flex flex-wrap gap-2">
          {water.drinks.map((d) => (
            <Chip key={d.key} active={drink === d.key} color={HEX} onClick={() => setDrink(d.key)}>
              {d.label}{d.coef !== 1 && <span className="opacity-70"> ×{d.coef}</span>}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {water.doses.map((d) => (
            <Button key={d} variant="soft" color={C} onClick={() => addWater(d, drink)}>+{d} ml</Button>
          ))}
          <div className="flex gap-2">
            <input className="w-24 rounded-xl border border-line px-3 py-2 num" inputMode="numeric" placeholder="ml" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <Button variant="soft" color={C} disabled={!(Number(custom) > 0)} onClick={() => { void addWater(Number(custom), drink); setCustom('') }}>Aggiungi</Button>
          </div>
        </div>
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
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={meta.hot} onChange={(e) => setDayMeta({ hot: e.target.checked }, day)} className="h-4 w-4 accent-[#2878c8]" />
          Giornata calda
        </label>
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
              const d = water.drinks.find((x) => x.key === l.drink)
              return (
                <li key={l.id} className="flex items-center justify-between py-2">
                  <span className="text-sm"><span className="num text-muted">{fmtTime(l.at)}</span> · {d?.label ?? l.drink}</span>
                  <span className="flex items-center gap-3">
                    <span className="num">{l.ml} ml{l.coef !== 1 && <span className="text-xs text-muted"> → {Math.round(l.ml * l.coef)}</span>}</span>
                    <button className="text-xs text-muted underline" onClick={() => deleteWater(l.id)}>annulla</button>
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
