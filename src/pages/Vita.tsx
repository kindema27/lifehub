import { useState } from 'react'
import { deleteDeadline, doneDeadline, saveDeadline, scheduleDeadlineReminders, useDeadlines } from '../finance/data'
import { deadlineState } from '../finance/logic'
import type { Deadline } from '../finance/types'
import { dateKey } from '../lib/calc'
import { Button, Card, Chip, Empty, Field, Page, fmtDate, inputCls } from '../ui'
import { withUndo } from '../lib/toast'

export const VC = 'var(--color-vita)'
const VHEX = 'var(--color-vita)'
const KINDS: { key: Deadline['kind']; label: string }[] = [
  { key: 'auto', label: 'Auto' },
  { key: 'casa', label: 'Casa' },
  { key: 'documenti', label: 'Documenti' },
  { key: 'salute', label: 'Salute' },
  { key: 'altro', label: 'Altro' },
]
const REPEAT = [
  { v: null, label: 'Una volta' },
  { v: 1, label: 'Ogni mese' },
  { v: 3, label: 'Ogni 3 mesi' },
  { v: 6, label: 'Ogni 6 mesi' },
  { v: 12, label: 'Ogni anno' },
  { v: 24, label: 'Ogni 2 anni' },
]
const SUGGESTED = [
  { title: 'Bollo auto', kind: 'auto' as const, repeatMonths: 12 },
  { title: 'Assicurazione auto', kind: 'auto' as const, repeatMonths: 12 },
  { title: 'Revisione auto', kind: 'auto' as const, repeatMonths: 24 },
  { title: 'Tagliando', kind: 'auto' as const, repeatMonths: 12 },
  { title: 'Carta d’identità', kind: 'documenti' as const, repeatMonths: null },
  { title: 'Passaporto', kind: 'documenti' as const, repeatMonths: null },
  { title: 'Caldaia: controllo fumi', kind: 'casa' as const, repeatMonths: 12 },
  { title: 'TARI', kind: 'casa' as const, repeatMonths: 12 },
]

function Form({ initial, onClose }: { initial?: Partial<Deadline>; onClose: () => void }) {
  const [d, setD] = useState<Partial<Deadline>>({ kind: 'auto', remindDays: 14, repeatMonths: 12, due: dateKey(), ...initial })
  return (
    <Card title={initial?.id ? 'Modifica scadenza' : 'Nuova scadenza'}>
      <div className="grid gap-3">
        <Field label="Cosa"><input className={inputCls} value={d.title ?? ''} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Es. Bollo auto" /></Field>
        <div className="flex flex-wrap gap-1.5">{KINDS.map((k) => <Chip key={k.key} active={d.kind === k.key} color={VHEX} onClick={() => setD({ ...d, kind: k.key })}>{k.label}</Chip>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Entro il"><input type="date" className={inputCls} value={d.due} onChange={(e) => setD({ ...d, due: e.target.value })} /></Field>
          <Field label="Avvisami (giorni prima)"><input className={inputCls} inputMode="numeric" value={d.remindDays ?? ''} onChange={(e) => setD({ ...d, remindDays: Number(e.target.value) || 0 })} /></Field>
        </div>
        <div className="flex flex-wrap gap-1.5">{REPEAT.map((r) => <Chip key={r.label} active={d.repeatMonths === r.v} color={VHEX} onClick={() => setD({ ...d, repeatMonths: r.v })}>{r.label}</Chip>)}</div>
        <Field label="Importo (facoltativo)"><input className={inputCls} inputMode="decimal" value={d.amount ?? ''} onChange={(e) => setD({ ...d, amount: e.target.value ? Number(e.target.value.replace(',', '.')) : null })} /></Field>
      </div>
      <div className="mt-4 flex gap-2">
        <Button color={VC} disabled={!d.title?.trim() || !d.due} onClick={async () => { await saveDeadline({ title: d.title!.trim(), kind: d.kind!, due: d.due!, repeatMonths: d.repeatMonths ?? null, remindDays: d.remindDays ?? 14, amount: d.amount ?? null, id: d.id }); onClose() }}>Salva</Button>
        <Button variant="ghost" onClick={onClose}>Annulla</Button>
        {initial?.id && <Button variant="ghost" className="ml-auto" onClick={async () => { await withUndo('Scadenza eliminata', [['deadlines', initial.id!]], () => deleteDeadline(initial.id!), scheduleDeadlineReminders); onClose() }}>Elimina</Button>}
      </div>
    </Card>
  )
}

export default function Vita() {
  const list = useDeadlines()
  const today = dateKey()
  const [form, setForm] = useState<Partial<Deadline> | null>(null)
  const next = list[0]
  const days = (d: string) => Math.round((Date.parse(d) - Date.parse(today)) / 86_400_000)
  const missing = SUGGESTED.filter((s) => !list.some((d) => d.title.toLowerCase() === s.title.toLowerCase()))
  return (
    <Page
      title="Casa"
      subtitle="Scadenze di auto, casa e documenti"
      accent={VC}
      band={next ? (
        <div>
          <div className="display num text-[40px] font-bold leading-none">{days(next.due) < 0 ? 'Scaduta' : days(next.due) === 0 ? 'Oggi' : `${days(next.due)} giorni`}</div>
          <div className="text-sm text-white/80">alla prossima: {next.title}</div>
        </div>
      ) : undefined}
    >
      {form ? (
        <Form initial={form} onClose={() => setForm(null)} />
      ) : (
        <Button color={VC} className="w-full" onClick={() => setForm({})}>Aggiungi scadenza</Button>
      )}
      <Card title="In arrivo">
        {list.length === 0 ? (
          <Empty>Nessuna scadenza. Aggiungi bollo, assicurazione, revisione, documenti: ti avviso in anticipo.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((d) => {
              const st = deadlineState(d, today)
              const col = st === 'scaduta' ? 'var(--color-bad)' : st === 'vicina' ? 'var(--color-warn)' : 'var(--color-muted)'
              return (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <div className="w-14 shrink-0 text-center">
                    <div className="display num text-2xl font-bold leading-none" style={{ color: col }}>{new Date(d.due + 'T12:00').getDate()}</div>
                    <div className="text-xs text-muted">{fmtDate(d.due + 'T12:00', { month: 'short', year: '2-digit' })}</div>
                  </div>
                  <button className="min-w-0 flex-1 text-left" onClick={() => setForm(d)}>
                    <div className="font-medium">{d.title}</div>
                    <div className="text-xs" style={{ color: col }}>
                      {st === 'scaduta' ? `scaduta da ${-days(d.due)} giorni` : `tra ${days(d.due)} giorni`}
                      <span className="text-muted">{d.repeatMonths ? ` · ${REPEAT.find((r) => r.v === d.repeatMonths)?.label.toLowerCase() ?? `ogni ${d.repeatMonths} mesi`}` : ''}{d.amount ? ` · € ${d.amount}` : ''}</span>
                    </div>
                  </button>
                  <Button variant="soft" color={VC} onClick={() => doneDeadline(d)}>Fatto</Button>
                </li>
              )
            })}
          </ul>
        )}
      </Card>
      {missing.length > 0 && (
        <Card title="Suggerite">
          <div className="flex flex-wrap gap-1.5">
            {missing.map((s) => <Chip key={s.title} onClick={() => setForm({ ...s, remindDays: 14 })}>+ {s.title}</Chip>)}
          </div>
        </Card>
      )}
    </Page>
  )
}
