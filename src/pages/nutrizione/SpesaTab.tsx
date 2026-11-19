import { useEffect, useState } from 'react'
import { addManualItem, clearChecked, refreshShopping, removeItem, setFoodAisle, thisMonday, todayKey, toggleItem, useShopping, useWeekMenu } from '../../nutrition/data'
import { AISLES } from '../../nutrition/catalog'
import { formatQty } from '../../nutrition/shopping'
import { addDays } from '../../nutrition/variety'
import { Button, Card, Chip, Empty, fmtDate, inputCls } from '../../ui'
import { NC, NHEX } from './common'

export default function SpesaTab() {
  const [week, setWeek] = useState(thisMonday())
  const list = useShopping(week)
  const menu = useWeekMenu(week)
  const [text, setText] = useState('')
  const [edit, setEdit] = useState(false)
  const isCurrent = week === thisMonday()

  // first visit: create the list from the menu (from today if this week)
  useEffect(() => {
    if (list === null && menu) void refreshShopping(week, { fromDate: isCurrent ? todayKey() : undefined })
  }, [list, menu, week, isCurrent])

  const items = list?.items ?? []
  const done = items.filter((i) => i.checked).length
  const groups = items.reduce<Record<string, typeof items>>((acc, i) => ((acc[i.aisle] ??= []).push(i), acc), {})

  return (
    <>
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, -7))} aria-label="Settimana precedente">‹</button>
        <div className="text-center">
          <div className="font-semibold">Spesa · {isCurrent ? 'questa settimana' : fmtDate(week + 'T12:00')}</div>
          <div className="text-xs text-muted num">{items.length ? `${done} di ${items.length} presi` : 'lista vuota'}</div>
        </div>
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, 7))} aria-label="Settimana successiva">›</button>
      </div>

      {items.length > 0 && (
        <div className="h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full transition-all" style={{ width: `${(done / items.length) * 100}%`, background: NHEX }} />
        </div>
      )}

      <Card>
        <div className="mb-2 text-sm text-muted">Quantità calcolate dal menu</div>
        <div className="flex flex-wrap gap-2">
          {isCurrent && (
            <Chip active={!!list?.fromDate} color={NHEX} onClick={() => refreshShopping(week, { fromDate: todayKey() })}>Da oggi</Chip>
          )}
          <Chip active={!list?.fromDate} color={NHEX} onClick={() => refreshShopping(week, { fromDate: '' })}>Tutta la settimana</Chip>
        </div>
        {!menu && <p className="mt-2 text-xs text-muted">Nessun menu per questa settimana: crea il menu in "Settimana" oppure aggiungi voci a mano.</p>}
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!text.trim()) return
            await addManualItem(week, text)
            setText('')
          }}
        >
          <input className={inputCls} placeholder="Aggiungi (es. detersivo)" value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" color={NC} disabled={!text.trim()}>Aggiungi</Button>
        </form>
      </Card>

      {items.length === 0 ? (
        <Empty>Niente da comprare.</Empty>
      ) : (
        Object.entries(groups).map(([aisle, rows]) => (
          <section key={aisle} className="rounded-[20px] bg-card shadow-[0_1px_2px_rgba(24,34,47,0.06)] ring-1 ring-line/70 px-4 py-2">
            <h3 className="py-1 text-xs font-semibold text-muted">{aisle}</h3>
            <ul>
              {rows.map((i) => (
                <li key={i.key} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
                  <button
                    onClick={() => toggleItem(week, i.key)}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2"
                    style={i.checked ? { background: NHEX, borderColor: NHEX } : { borderColor: '#c5cdd8' }}
                    aria-label={i.checked ? 'Togli spunta' : 'Spunta'}
                  >
                    {i.checked && <svg width="14" height="14" viewBox="0 0 24 24"><path d="M5 12l5 5L19 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>}
                  </button>
                  <span className={`flex-1 ${i.checked ? 'text-muted line-through' : ''}`} onClick={() => toggleItem(week, i.key)}>{i.name}</span>
                  {edit ? (
                    <span className="flex items-center gap-1">
                      <select className="max-w-32 rounded-lg border border-line bg-white px-1 py-1 text-xs" value={i.aisle} onChange={(e) => setFoodAisle(week, i.name, e.target.value)}>
                        {AISLES.map((a) => <option key={a}>{a}</option>)}
                      </select>
                      <button className="px-1 text-sm text-muted" onClick={() => removeItem(week, i.key)} aria-label="Elimina">✕</button>
                    </span>
                  ) : (
                    <span className="num text-sm text-muted">{formatQty(i.qty, i.unit)}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => setEdit(!edit)}>{edit ? 'Fine modifica' : 'Modifica reparti'}</Button>
          <Button variant="ghost" onClick={() => clearChecked(week)}>Azzera spunte</Button>
        </div>
      )}
    </>
  )
}
