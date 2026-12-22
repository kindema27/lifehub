import { useEffect, useState } from 'react'
import { addManualItem, todayKey, clearChecked, generateAndSaveWeek, refreshShopping, removeItem, setFoodAisle, thisMonday, toggleItem, useActivePlan, useShopping, useWeekMenu } from '../../nutrition/data'
import type { ShopRange } from '../../nutrition/types'
import { AISLES } from '../../nutrition/catalog'
import { aisleSequence, formatQty, inAisleOrder, shoppingToText } from '../../nutrition/shopping'
import { setSetting, useSetting } from '../../settings'
import { useBackClose } from '../../lib/back'
import { saveTextFile, shareText } from '../../lib/files'
import { addDays } from '../../nutrition/variety'
import { Button, Card, Chip, Empty, fmtDate, inputCls } from '../../ui'
import { NC, NHEX } from './common'

export default function SpesaTab() {
  const [week, setWeek] = useState(thisMonday())
  const list = useShopping(week)
  const menu = useWeekMenu(week)
  const [text, setText] = useState('')
  const [edit, setEdit] = useState(false)
  const [note, setNote] = useState('')
  const isCurrent = week === thisMonday()

  // every visit: rebuild from the menu, dropping meals already eaten (date and time)
  useEffect(() => {
    void refreshShopping(week)
    const onVis = () => document.visibilityState === 'visible' && void refreshShopping(week)
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [week])
  const plan = useActivePlan()
  const nextMenu = useWeekMenu(addDays(week, 7))
  const range = list?.range === 'oggi' && !isCurrent ? 'settimana' : list?.range ?? 'settimana'
  const pickRange = async (r: ShopRange) => {
    // two weeks: make sure next week's menu exists
    if (r === '2settimane' && plan && nextMenu === null) await generateAndSaveWeek(addDays(week, 7))
    await refreshShopping(week, { range: r })
  }

  const nutrition = useSetting('nutrition')
  const [aisles, setAisles] = useState(false)
  const items = inAisleOrder(list?.items ?? [], nutrition.aisleOrder)
  const long = (d: string) => fmtDate(d + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })
  const from = isCurrent ? todayKey() : week
  const period = () =>
    range === 'oggi' ? `oggi, ${long(from)}` : `da ${long(from)} a ${long(addDays(week, range === '2settimane' ? 13 : 6))}`
  const listText = () => shoppingToText(items, `Lista della spesa – ${period()}`)
  const send = async () => {
    try {
      const r = await shareText('Lista della spesa', listText())
      setNote(r === 'copied' ? 'Lista copiata: incollala dove vuoi.' : '')
    } catch {
      setNote('Non sono riuscito a condividere la lista.')
    }
  }
  const download = () => saveTextFile(`spesa-${range === 'oggi' ? from : week}${range === '2settimane' ? '-2-settimane' : ''}.txt`, listText())
  const done = items.filter((i) => i.checked).length
  const groups = items.reduce<Record<string, typeof items>>((acc, i) => ((acc[i.aisle] ??= []).push(i), acc), {})

  return (
    <>
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, -7))} aria-label="Settimana precedente">‹</button>
        <div className="text-center">
          <div className="font-semibold">Spesa · {range === 'oggi' ? 'oggi' : range === '2settimane' ? `2 settimane dal ${fmtDate(week + 'T12:00')}` : isCurrent ? 'questa settimana' : fmtDate(week + 'T12:00')}</div>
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
        <div className="mb-2 text-sm text-muted">Quantità calcolate dal menu e dai cibi aggiunti ai pasti</div>
        <div className="flex flex-wrap gap-2">
          {isCurrent && <Chip active={range === 'oggi'} color={NHEX} onClick={() => pickRange('oggi')}>Solo oggi</Chip>}
          <Chip active={range === 'settimana'} color={NHEX} onClick={() => pickRange('settimana')}>Settimana</Chip>
          <Chip active={range === '2settimane'} color={NHEX} onClick={() => pickRange('2settimane')}>2 settimane</Chip>
        </div>
        <p className="mt-2 text-xs text-muted">
          {range === 'oggi' ? 'Solo i pasti di oggi che devono ancora arrivare.' : range === '2settimane' ? `I pasti che restano fino a ${fmtDate(addDays(week, 13) + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })}.` : 'I pasti che restano della settimana.'} I pasti già passati, contando anche l’ora, non entrano in lista.
        </p>
        {!menu && <p className="mt-2 text-xs text-muted">Nessun menu per questa settimana: entrano in lista i cibi che aggiungi ai pasti e le voci a mano.</p>}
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
        <button className="mt-3 text-sm font-semibold" style={{ color: NHEX }} onClick={() => setAisles(true)}>Ordine dei reparti del mio supermercato</button>
      </Card>

      {items.length === 0 ? (
        <Empty>Niente da comprare.</Empty>
      ) : (
        Object.entries(groups).map(([aisle, rows]) => (
          <section key={aisle} className="surface px-4 py-2">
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
                      <select className="max-w-32 rounded-lg border border-line bg-card px-1 py-1 text-xs" value={i.aisle} onChange={(e) => setFoodAisle(week, i.name, e.target.value)}>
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

      {items.some((i) => !i.checked) && (
        <Card>
          <div className="text-sm text-muted">Manda a qualcuno quello che resta da prendere ({range === 'oggi' ? 'solo oggi' : range === '2settimane' ? '2 settimane' : 'settimana'}).</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button color={NC} onClick={send}>Condividi la lista</Button>
            <Button variant="soft" color={NC} onClick={() => void download()}>Scarica .txt</Button>
          </div>
          {note && <p className="mt-2 text-xs text-muted" role="status">{note}</p>}
        </Card>
      )}

      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={() => setEdit(!edit)}>{edit ? 'Fine modifica' : 'Modifica reparti'}</Button>
          <Button variant="ghost" onClick={() => clearChecked(week)}>Azzera spunte</Button>
        </div>
      )}
      {aisles && <AisleOrder onClose={() => setAisles(false)} />}
    </>
  )
}

/** Reorder the aisles as they come walking through my supermarket: the list follows. */
function AisleOrder({ onClose }: { onClose: () => void }) {
  const nutrition = useSetting('nutrition')
  useBackClose(true, onClose)
  const seq = aisleSequence(nutrition.aisleOrder)
  const move = (i: number, d: number) => {
    const o = [...seq]; const j = i + d
    if (j < 0 || j >= o.length) return
    ;[o[i], o[j]] = [o[j], o[i]]
    void setSetting('nutrition', { aisleOrder: o })
  }
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b0c18]/45 sm:items-center" onClick={onClose} role="dialog" aria-label="Ordine dei reparti">
      <div className="sheet-up max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-card px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
        <h2 className="display text-[24px] font-semibold">Il mio supermercato</h2>
        <p className="mt-1 text-sm text-muted">Metti i reparti nell'ordine in cui li incontri entrando: la lista segue il tuo giro, anche quando la condividi.</p>
        <ol className="mt-3 divide-y divide-line">
          {seq.map((a, i) => (
            <li key={a} className="flex items-center gap-2 py-2">
              <span className="num w-6 text-sm text-muted">{i + 1}</span>
              <span className="flex-1 font-medium">{a}</span>
              <button className="h-9 w-9 rounded-full bg-field text-lg disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Sposta su ${a}`}>↑</button>
              <button className="h-9 w-9 rounded-full bg-field text-lg disabled:opacity-30" disabled={i === seq.length - 1} onClick={() => move(i, 1)} aria-label={`Sposta giù ${a}`}>↓</button>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex gap-2">
          <button className="flex-1 rounded-full bg-paper py-3 font-semibold" onClick={onClose}>Fatto</button>
          <button className="rounded-full px-4 py-3 text-sm text-muted" onClick={() => setSetting('nutrition', { aisleOrder: [] })}>Ordine standard</button>
        </div>
      </div>
    </div>
  )
}
