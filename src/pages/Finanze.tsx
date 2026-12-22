import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  addManualTxn, connectBank, deleteRule, ensureAccount, ensureFinanceSeed, importBankFile, setBudget, setCategory, syncBank,
  deleteTxns, useAccounts, useBudgets, useCategories, useRules, useTxns,
} from '../finance/data'
import { fileAccept } from '../lib/files'
import { budgetStatus, darkTone, detectRecurring, topMerchants, merchantKey, monthOf, monthReport, prevMonth, type FileDirection } from '../finance/logic'
import type { Category, Txn } from '../finance/types'
import { dateKey } from '../lib/calc'
import { useSetting } from '../settings'
import { Button, Card, Chip, Empty, HeaderButton, Page, fmtDate, inputCls } from '../ui'
import { Tabs } from './nutrizione/common'
import { AreasChart, CalendarChart, FlowChart, PaceChart } from './finanze/Charts'
import { toast, withUndo } from '../lib/toast'
import { monthPdf } from '../finance/pdf'
import { saveBlobFile } from '../lib/files'
import { shiftMonth } from '../finance/charts'
import { currentProfile } from '../account/profiles'
import { useDark } from '../lib/theme'

export const FC = 'var(--color-finanze)'
const FHEX = 'var(--color-finanze)'
const eur = (n: number, d = 0) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d })
const monthLabel = (m: string) => new Date(m + '-15T12:00').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
const nextMonth = (m: string) => { const [y, mm] = m.split('-').map(Number); return mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}` }

function CategoryPicker({ cats, value, onPick }: { cats: Category[]; value: string | null; onPick: (id: string | null) => void }) {
  const macros = cats.filter((c) => !c.parentId)
  const [macro, setMacro] = useState<string | null>(value ? (cats.find((c) => c.id === value)?.parentId ?? value) : null)
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {macros.map((m) => <Chip key={m.id} active={macro === m.id} color={m.color} onClick={() => setMacro(m.id)}>{m.name}</Chip>)}
      </div>
      {macro && (
        <div className="flex flex-wrap gap-1.5 rounded-[12px] bg-paper p-2">
          <Chip active={value === macro} color={cats.find((c) => c.id === macro)?.color} onClick={() => onPick(macro)}>Generico</Chip>
          {cats.filter((c) => c.parentId === macro).map((c) => <Chip key={c.id} active={value === c.id} color={c.color} onClick={() => onPick(c.id)}>{c.name}</Chip>)}
        </div>
      )}
    </div>
  )
}

function TxnRow({ t, cats, open, onToggle }: { t: Txn; cats: Category[]; open: boolean; onToggle: () => void }) {
  const c = cats.find((x) => x.id === t.categoryId)
  const macro = c?.parentId ? cats.find((x) => x.id === c.parentId) : c
  const [similar, setSimilar] = useState(true)
  const [rule, setRule] = useState('')
  const [msg, setMsg] = useState('')
  return (
    <li className="py-2.5">
      <button className="flex w-full items-center gap-3 text-left" onClick={onToggle}>
        <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: macro?.color ?? '#dce2ea' }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px]">{t.description}</span>
          <span className="block text-xs text-muted">{fmtDate(t.date + 'T12:00', { day: 'numeric', month: 'short' })} · {c ? (c.parentId ? `${macro?.name} › ${c.name}` : c.name) : <b style={{ color: 'var(--color-bad)' }}>da smistare</b>}</span>
        </span>
        <span className={`num shrink-0 font-semibold ${t.amount > 0 ? 'text-good' : ''}`}>{t.amount > 0 ? '+' : ''}{eur(t.amount, 2)}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-3 pl-5">
          <CategoryPicker cats={cats} value={t.categoryId} onPick={async (id) => { const n = await setCategory(t, id, { similar, rule }); setMsg(n ? `Aggiornati anche ${n} movimenti simili.` : '') }} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={similar} onChange={(e) => setSimilar(e.target.checked)} style={{ accentColor: FHEX }} />
            Applica anche ai movimenti simili da smistare ({merchantKey(t.description) || '—'})
          </label>
          <input className={inputCls} placeholder="Crea una regola: testo da riconoscere (es. esselunga)" value={rule} onChange={(e) => setRule(e.target.value)} />
          {msg && <p className="text-sm text-muted">{msg}</p>}
        </div>
      )}
    </li>
  )
}

function MeseTab({ month, setMonth }: { month: string; setMonth: (m: string) => void }) {
  const dark = useDark()
  const dk = (c: string) => (dark ? darkTone(c) : c)
  const txns = useTxns()
  const cats = useCategories()
  const budgets = useBudgets()
  const nav = useNavigate()
  const rep = useMemo(() => monthReport(txns, cats, month), [txns, cats, month])
  const bud = useMemo(() => budgetStatus(budgets, txns, cats, month), [budgets, txns, cats, month])
  const max = Math.max(1, ...rep.byMacro.map((b) => Math.max(b.amount, b.prev)))
  const alerts = bud.filter((b) => b.level !== 'ok')
  const [pdfBusy, setPdfBusy] = useState(false)
  const rises = useMemo(() => detectRecurring(txns).filter((r) => r.increase && Date.now() - Date.parse(r.increase.since) < 75 * 86_400_000), [txns])
  return (
    <>
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setMonth(prevMonth(month))} aria-label="Mese precedente">‹</button>
        <div className="display text-lg font-semibold capitalize">{monthLabel(month)}</div>
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setMonth(nextMonth(month))} aria-label="Mese successivo">›</button>
      </div>
      {alerts.length > 0 && (
        <Card>
          {alerts.map((a) => (
            <p key={a.budget.id} className="text-sm" style={{ color: a.level === 'over' ? 'var(--color-bad)' : 'var(--color-warn)' }}>
              {cats.find((c) => c.id === a.budget.categoryId)?.name}: {a.level === 'over' ? 'budget superato' : `${Math.round(a.pct * 100)}% del budget`} ({eur(a.spent)} di {eur(a.budget.monthly)})
            </p>
          ))}
        </Card>
      )}
      {rises.length > 0 && (
        <Card>
          {rises.map((r) => (
            <p key={r.key} className="text-sm">
              <b>{r.name}</b> è aumentato: da {eur(r.increase!.from, 2)} a <b style={{ color: 'var(--color-bad)' }}>{eur(r.increase!.to, 2)}</b> dal {fmtDate(r.increase!.since + 'T12:00', { day: 'numeric', month: 'long' })} (+{eur((r.increase!.to - r.increase!.from) * (r.period === 'mensile' ? 12 : 1))} l'anno).
            </p>
          ))}
        </Card>
      )}
      {txns.length > 0 && <PaceChart txns={txns} cats={cats} month={month} budget={budgets.reduce((t, b) => t + b.monthly, 0)} />}
      <Card title="Spese per area" right={<span className="text-xs text-muted">barra chiara = mese prima</span>}>
        {rep.byMacro.length === 0 ? (
          <Empty>Nessun movimento in questo mese. Importa l'estratto conto in "Conti".</Empty>
        ) : (
          <ul className="space-y-3">
            {rep.byMacro.map((b) => {
              const diff = b.amount - b.prev
              return (
                <li key={b.id}>
                  <div className="flex items-baseline justify-between text-[15px]">
                    <span>{b.name}</span>
                    <span className="num"><b>{eur(b.amount)}</b>{b.prev > 0 && <span className="ml-2 text-xs" style={{ color: diff > 0 ? 'var(--color-bad)' : 'var(--color-good)' }}>{diff > 0 ? '+' : '−'}{eur(Math.abs(diff))}</span>}</span>
                  </div>
                  <div className="relative mt-1 h-2.5 rounded-full bg-paper">
                    <div className="absolute inset-y-0 left-0 rounded-full opacity-30" style={{ width: `${(b.prev / max) * 100}%`, background: dk(b.color ?? '#8a96a5') }} />
                    <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(b.amount / max) * 100}%`, background: dk(b.color ?? '#8a96a5') }} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {rep.uncategorized > 0 && (
          <button className="mt-4 w-full rounded-[12px] px-3 py-2.5 text-sm font-semibold" style={{ background: 'color-mix(in srgb, var(--color-bad) 12%, transparent)', color: 'var(--color-bad)' }} onClick={() => nav('/finanze/movimenti')}>
            {eur(rep.uncategorized)} da smistare: categorizzali
          </button>
        )}
      </Card>
      {txns.length > 0 && (
        <>
          <CalendarChart txns={txns} cats={cats} month={month} />
          <TopShops txns={txns} month={month} />
          <FlowChart txns={txns} cats={cats} month={month} onPick={setMonth} />
          <AreasChart txns={txns} cats={cats} month={month} onPick={setMonth} />
          <Card title="Resoconto del mese">
            <p className="text-sm text-muted">Un PDF con entrate e uscite, spese per area rispetto al mese prima, dove hai speso di più e le spese ricorrenti: da tenere o mandare.</p>
            <Button className="mt-3" color={FHEX} disabled={pdfBusy} onClick={async () => {
              setPdfBusy(true)
              try {
                const blob = await monthPdf(txns, cats, month, currentProfile()?.name ?? '')
                await saveBlobFile(`resoconto-${month}.pdf`, blob)
              } catch { toast('Non sono riuscito a creare il PDF') } finally { setPdfBusy(false) }
            }}>{pdfBusy ? 'Preparo il PDF…' : `Scarica il PDF di ${monthLabel(month)}`}</Button>
          </Card>
        </>
      )}
    </>
  )
}

/** Shops and payees by money spent: this month, the last 3 months or the year. */
function TopShops({ txns, month }: { txns: Txn[]; month: string }) {
  const [span, setSpan] = useState<1 | 3 | 12>(1)
  const last = `${month}-31`
  const first = span === 1 ? `${month}-01` : `${shiftMonth(month, -(span - 1))}-01`
  const top = useMemo(() => topMerchants(txns, first, last, 8), [txns, first, last])
  if (!top.length) return null
  const max = top[0].total
  return (
    <Card title="Dove spendi di più" right={<div className="flex gap-1">{([[1, 'Mese'], [3, '3 mesi'], [12, 'Anno']] as const).map(([k, l]) => <Chip key={k} active={span === k} color={FHEX} onClick={() => setSpan(k)}>{l}</Chip>)}</div>}>
      <ol className="space-y-2.5">
        {top.map((m, i) => (
          <li key={m.key}>
            <div className="flex items-baseline justify-between gap-2 text-[15px]">
              <span className="min-w-0 truncate"><span className="num mr-2 text-muted">{i + 1}</span>{m.name}</span>
              <span className="num shrink-0"><b>{eur(m.total)}</b><span className="ml-2 text-xs text-muted">{m.count}×</span></span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-paper"><div className="h-full rounded-full" style={{ width: `${(m.total / max) * 100}%`, background: FHEX }} /></div>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function MovimentiTab({ month }: { month: string }) {
  const txns = useTxns()
  const cats = useCategories()
  const [q, setQ] = useState('')
  const [only, setOnly] = useState<'mese' | 'smistare' | 'tutti'>('mese')
  const [openId, setOpenId] = useState<string | null>(null)
  const [add, setAdd] = useState(false)
  const list = txns.filter((t) => (only === 'mese' ? monthOf(t.date) === month : only === 'smistare' ? !t.categoryId : true)).filter((t) => !q || t.description.toLowerCase().includes(q.toLowerCase())).slice(0, 300)
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        <Chip active={only === 'mese'} color={FHEX} onClick={() => setOnly('mese')}>{monthLabel(month)}</Chip>
        <Chip active={only === 'smistare'} color={FHEX} onClick={() => setOnly('smistare')}>Da smistare ({txns.filter((t) => !t.categoryId).length})</Chip>
        <Chip active={only === 'tutti'} color={FHEX} onClick={() => setOnly('tutti')}>Tutti</Chip>
      </div>
      <input className={inputCls} placeholder="Cerca un movimento" value={q} onChange={(e) => setQ(e.target.value)} />
      <Card title={`${list.length} movimenti`} right={<button className="text-sm font-semibold" style={{ color: FHEX }} onClick={() => setAdd(!add)}>+ spesa in contanti</button>}>
        {add && (
          <form
            className="mb-3 grid grid-cols-[1fr_100px] gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              const amt = Number(String(f.get('amount')).replace(',', '.'))
              if (!amt) return
              await addManualTxn({ date: String(f.get('date')) || dateKey(), amount: -Math.abs(amt), description: String(f.get('desc')) || 'Contanti', categoryId: null })
              setAdd(false)
            }}
          >
            <input name="desc" className={inputCls} placeholder="Cosa (es. caffè)" />
            <input name="amount" className={inputCls} inputMode="decimal" placeholder="€" />
            <input name="date" type="date" className={inputCls} defaultValue={dateKey()} />
            <Button type="submit" color={FC}>Salva</Button>
          </form>
        )}
        {list.length === 0 ? <Empty>Nessun movimento.</Empty> : (
          <ul className="divide-y divide-line">
            {list.map((t) => <TxnRow key={t.id} t={t} cats={cats} open={openId === t.id} onToggle={() => setOpenId(openId === t.id ? null : t.id)} />)}
          </ul>
        )}
      </Card>
    </>
  )
}

function BudgetTab({ month }: { month: string }) {
  const dark = useDark()
  const dk = (c: string) => (dark ? darkTone(c) : c)
  const cats = useCategories()
  const txns = useTxns()
  const budgets = useBudgets()
  const status = budgetStatus(budgets, txns, cats, month)
  const macros = cats.filter((c) => !c.parentId && c.type === 'spesa')
  return (
    <Card title={`Budget di ${monthLabel(month)}`}>
      <p className="mb-3 text-sm text-muted">Imposta un tetto mensile per area: ti avviso all'80% e quando lo superi.</p>
      <ul className="space-y-4">
        {macros.map((m) => {
          const s = status.find((x) => x.budget.categoryId === m.id)
          const b = budgets.find((x) => x.categoryId === m.id)
          return (
            <li key={m.id}>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: dk(m.color ?? '#8a96a5') }} />{m.name}</span>
                <span className="flex items-center gap-1 text-sm text-muted">
                  €<input className="w-20 rounded-[10px] border border-line bg-card px-2 py-1 text-right num text-ink" inputMode="numeric" defaultValue={b?.monthly ?? ''} placeholder="—" key={b?.monthly ?? 'x'} onBlur={(e) => setBudget(m.id, Number(e.target.value) || 0)} />
                </span>
              </div>
              {s && (
                <>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, s.pct * 100)}%`, background: s.level === 'over' ? '#d0425f' : s.level === 'warn' ? '#e07a12' : m.color }} />
                  </div>
                  <div className="mt-0.5 text-xs text-muted num">{eur(s.spent)} di {eur(s.budget.monthly)} · {Math.round(s.pct * 100)}%</div>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

function AbbonamentiTab() {
  const txns = useTxns()
  const subs = useMemo(() => detectRecurring(txns), [txns])
  const total = subs.reduce((s, x) => s + x.yearly, 0)
  return (
    <Card title="Spese ricorrenti" right={subs.length ? <span className="num text-sm text-muted">{eur(total)} l'anno</span> : undefined}>
      {subs.length === 0 ? (
        <Empty>Le trovo da sole dai movimenti: servono almeno 3 mesi di estratto conto.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {subs.map((s) => (
            <li key={s.key} className="flex items-center justify-between py-2.5">
              <span>
                <span className="block font-medium">{s.name}</span>
                <span className="block text-xs text-muted">{s.period} · prossimo addebito circa il {fmtDate(s.nextDate + 'T12:00', { day: 'numeric', month: 'short' })}</span>
                {s.increase && <span className="block text-xs font-semibold" style={{ color: 'var(--color-bad)' }}>Aumentato da {eur(s.increase.from, 2)} dal {fmtDate(s.increase.since + 'T12:00', { day: 'numeric', month: 'short' })}</span>}
              </span>
              <span className="text-right num">
                <span className="block font-semibold">{eur(s.amount, 2)}</span>
                <span className="block text-xs text-muted">{eur(s.yearly)} l'anno</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function DeleteTxnsCard() {
  const txns = useTxns()
  const [which, setWhich] = useState<'importati' | 'tutti'>('importati')
  const rows = txns.filter((t) => which === 'tutti' || t.source !== 'manuale')
  if (!txns.length) return null
  return (
    <Card title="Cancella i movimenti">
      <p className="mb-3 text-sm text-muted">
        Per ricominciare da capo, per esempio prima di reimportare l'anno intero. Categorie, regole e budget restano; i movimenti si possono
        reimportare dagli stessi file. Subito dopo puoi ancora annullare.
      </p>
      <div className="mb-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Quali movimenti">
        {([['importati', 'Importati (file e banca)'], ['tutti', 'Tutti, anche contanti e a mano']] as const).map(([k, label]) => (
          <button key={k} role="radio" aria-checked={which === k} onClick={() => setWhich(k)}
            className="rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-black/10"
            style={which === k ? { background: FHEX, color: 'var(--on-accent)' } : undefined}>{label}</button>
        ))}
      </div>
      <Button variant="soft" color="var(--color-bad)" disabled={!rows.length}
        onClick={() => void withUndo(`${rows.length} movimenti cancellati`, rows.map((t) => ['txns', t.id] as [string, string]), () => deleteTxns(which))}>
        Cancella {rows.length} movimenti
      </Button>
    </Card>
  )
}

function ContiTab() {
  const accounts = useAccounts()
  const rules = useRules()
  const cats = useCategories()
  const bank = useSetting('bank')
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [dir, setDir] = useState<FileDirection>('auto')
  const run = async (fn: () => Promise<string>) => {
    setBusy(true); setMsg('')
    try { setMsg(await fn()) } catch (e) { setMsg((e as Error).message) } finally { setBusy(false) }
  }
  const daysLeft = bank.validUntil ? Math.ceil((Date.parse(bank.validUntil) - Date.now()) / 86_400_000) : null
  return (
    <>
      <Card title="Collegamento con la banca">
        <p className="mb-3 text-sm text-muted">
          {bank.bankName} in sola lettura tramite Enable Banking: l'app vede i movimenti, non può fare pagamenti. Il login avviene sul sito della banca.
          Serve la sincronizzazione Supabase con la funzione "bank" installata (vedi README).
        </p>
        {daysLeft != null && (
          <p className="mb-3 rounded-[10px] px-3 py-2 text-sm" style={daysLeft <= 7 ? { background: 'color-mix(in srgb, var(--color-bad) 12%, transparent)', color: 'var(--color-bad)' } : { background: '#0e8f8614', color: FHEX }}>
            {daysLeft > 0 ? `Accesso valido ancora ${daysLeft} giorni.` : 'Accesso scaduto: ricollega la banca.'}
            {bank.lastSync && ` Ultimo aggiornamento ${new Date(bank.lastSync).toLocaleString('it-IT')}.`}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button color={FC} disabled={busy} onClick={() => run(async () => { await connectBank(bank.bankName); return 'Completa l’accesso nella pagina della banca, poi torna qui e premi Aggiorna.' })}>
            {daysLeft != null ? 'Ricollega la banca' : 'Collega la banca'}
          </Button>
          <Button variant="soft" color={FC} disabled={busy} onClick={() => run(async () => { const r = await syncBank(); return `Aggiornato: ${r.added ?? 0} movimenti nuovi.` })}>Aggiorna</Button>
        </div>
      </Card>

      <Card title="Importa l'estratto conto">
        <p className="mb-3 text-sm text-muted">
          Dall'app o dal sito Intesa Sanpaolo esporta la lista movimenti in Excel (.xlsx o .xls) o CSV (Scarica PDF / Excel; con il filtro Periodo arrivi fino a 13 mesi
          indietro) e caricala qui. Puoi scegliere più file insieme: i movimenti già presenti vengono saltati.
        </p>
        <div className="mb-3">
          <div className="mb-1.5 text-sm text-muted">Il file contiene</div>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Il file contiene">
            {([['auto', 'Entrate e uscite'], ['entrate', 'Solo entrate'], ['uscite', 'Solo uscite']] as const).map(([k, label]) => (
              <button key={k} role="radio" aria-checked={dir === k} onClick={() => setDir(k)}
                className="rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-black/10"
                style={dir === k ? { background: FHEX, color: 'var(--on-accent)' } : undefined}>{label}</button>
            ))}
          </div>
          {dir !== 'auto' && <p className="mt-1.5 text-xs text-muted">Gli importi di questo file diventano tutti {dir === 'entrate' ? 'entrate (+)' : 'uscite (−)'}, con o senza segno.</p>}
        </div>
        <Button color={FC} disabled={busy} onClick={() => fileRef.current?.click()}>Scegli i file</Button>
        <input ref={fileRef} type="file" multiple accept={fileAccept('.csv,.xlsx,.xls,.txt,text/csv,text/plain,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')} className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            e.target.value = ''
            if (files.length) void run(async () => {
              const acc = await ensureAccount(bank.bankName)
              const out: string[] = []
              let added = 0, dup = 0, cat = 0
              for (const f of files) {
                try {
                  const r = await importBankFile(f, acc.id, dir)
                  added += r.added; dup += r.duplicates; cat += r.categorized
                  if (files.length > 1) out.push(`${f.name}: ${r.added} ${r.added === 1 ? "nuovo" : "nuovi"}`)
                } catch (err) {
                  out.push(`${f.name}: ${(err as Error).message}`)
                }
              }
              const total = `${added} movimenti importati (${cat} già categorizzati), ${dup} doppi saltati.`
              return out.length ? `${total} ${out.join(' · ')}` : total
            })
          }} />
        {accounts.length > 0 && <p className="mt-3 text-xs text-muted">Conti: {accounts.map((a) => a.name).join(', ')}</p>}
      </Card>
      {msg && <Card><p className="text-sm">{msg}</p></Card>}

      <DeleteTxnsCard />

      <Card title="Regole di categoria">
        <p className="mb-2 text-sm text-muted">Se la descrizione contiene il testo, il movimento va nella categoria. Le crei anche dalla scheda di un movimento.</p>
        <ul className="max-h-80 divide-y divide-line overflow-auto">
          {rules.map((r) => (
            <li key={r.id} className="flex items-center justify-between py-1.5 text-sm">
              <span><b>{r.contains.trim()}</b> <span className="text-muted">→ {cats.find((c) => c.id === r.categoryId)?.name ?? r.categoryId}</span></span>
              <button className="text-muted" onClick={() => void withUndo('Regola eliminata', [['rules', r.id]], () => deleteRule(r.id))} aria-label="Elimina regola">✕</button>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

type Tab = 'mese' | 'movimenti' | 'budget' | 'ricorrenti' | 'conti'

export default function Finanze() {
  const { tab = 'mese' } = useParams()
  const nav = useNavigate()
  const txns = useTxns()
  const cats = useCategories()
  const [month, setMonth] = useState(dateKey().slice(0, 7))
  useEffect(() => void ensureFinanceSeed(), [])
  const rep = useMemo(() => monthReport(txns, cats, month), [txns, cats, month])
  const prev = useMemo(() => monthReport(txns, cats, prevMonth(month)), [txns, cats, month])
  const t = (['mese', 'movimenti', 'budget', 'ricorrenti', 'conti'].includes(tab) ? tab : 'mese') as Tab
  const delta = rep.expenses - prev.expenses
  return (
    <Page
      title="Spese"
      subtitle={monthLabel(month)}
      accent={FC}
      action={<HeaderButton onClick={() => nav('/finanze/conti')}>Banca e import</HeaderButton>}
      band={
        <div className="flex gap-8">
          <div>
            <div className="display num text-[40px] font-bold leading-none">{eur(rep.expenses)}</div>
            <div className="text-sm text-white/80">spese{prev.expenses > 0 ? ` · ${delta >= 0 ? '+' : '−'}${eur(Math.abs(delta))} sul mese prima` : ''}</div>
          </div>
          <div>
            <div className="display num text-[40px] font-bold leading-none">{eur(rep.income)}</div>
            <div className="text-sm text-white/80">entrate</div>
          </div>
        </div>
      }
    >
      <Tabs value={t} color={FHEX} onChange={(k) => nav(`/finanze/${k}`, { replace: true })}
        tabs={[{ key: 'mese', label: 'Mese' }, { key: 'movimenti', label: 'Movimenti' }, { key: 'budget', label: 'Budget' }, { key: 'ricorrenti', label: 'Ricorrenti' }]} />
      {t === 'mese' && <MeseTab month={month} setMonth={setMonth} />}
      {t === 'movimenti' && <MovimentiTab month={month} />}
      {t === 'budget' && <BudgetTab month={month} />}
      {t === 'ricorrenti' && <AbbonamentiTab />}
      {t === 'conti' && <><button className="text-sm font-semibold" style={{ color: FHEX }} onClick={() => nav('/finanze/mese')}>‹ Torna al mese</button><ContiTab /></>}
    </Page>
  )
}
