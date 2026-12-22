// Global "+" — a bottom sheet with one-tap shortcuts for every area.
import { useBackClose } from './lib/back'
import { useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon, type IconName } from './areas'
import { addWater, addWeight, useWeights } from './data'
import { addManualSession, useSessions } from './gym/data'
import { SPORTS, typicalMinutes } from './gym/logic'
import { addTask } from './work/data'
import { addManualItem, thisMonday } from './nutrition/data'
import { addManualTxn, useCategories } from './finance/data'
import { dateKey } from './lib/calc'
import { useSetting } from './settings'
import { useShown } from './sections'
import { addTodo } from './todo/data'
import { addDaysKey, parseQuick } from './todo/logic'
import { buzz } from './lib/sound'
import { inputCls } from './ui'

type Form = 'peso' | 'allenamento' | 'lavoro' | 'spesa' | 'contanti' | 'todo'

interface Shortcut {
  area?: string
  key: string
  label: string
  sub: string
  icon: IconName
  color: string
  run: { form: Form } | { go: string } | { now: () => Promise<string> }
}

const HEX = {
  acqua: 'var(--color-acqua)', corpo: 'var(--color-corpo)', allenamento: 'var(--color-allenamento)', lavoro: 'var(--color-lavoro)',
  nutrizione: 'var(--color-nutrizione)', finanze: 'var(--color-finanze)', relax: 'var(--color-relax)', vita: 'var(--color-vita)', ricette: 'var(--color-ricette)', todo: 'var(--color-todo)',
}

function Tile({ s, onPick }: { s: Shortcut; onPick: () => void }) {
  return (
    <button onClick={onPick} className="flex flex-col items-start gap-2 rounded-[18px] p-3 text-left transition active:scale-[0.97]" style={{ background: `color-mix(in srgb, ${s.color} 12%, color-mix(in srgb, var(--color-card) 70%, transparent))`, border: '1px solid rgb(255 255 255 / .8)' }}>
      <span className="flex h-9 w-9 items-center justify-center rounded-[12px]" style={{ background: s.color, color: 'var(--on-accent)' }}>
        <Icon name={s.icon} size={19} />
      </span>
      <span>
        <span className="block text-[14px] font-semibold leading-tight">{s.label}</span>
        <span className="mt-0.5 block text-[12px] leading-tight text-muted">{s.sub}</span>
      </span>
    </button>
  )
}

function Pills<T extends string | number>({ items, value, onPick, color, fmt = String }: { items: T[]; value: T; onPick: (v: T) => void; color: string; fmt?: (v: T) => string }) {
  return (
    <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
      {items.map((it) => (
        <button key={String(it)} type="button" onClick={() => onPick(it)} className="shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition"
          style={value === it ? { background: color, color: 'var(--on-accent)' } : { background: 'var(--color-field)', color: 'var(--color-ink)' }}>
          {fmt(it)}
        </button>
      ))}
    </div>
  )
}

function FormShell({ title, color, icon, onBack, onSave, canSave, children }: { title: string; color: string; icon: IconName; onBack: () => void; onSave: () => void; canSave: boolean; children: ReactNode }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (canSave) onSave() }} className="space-y-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Indietro" className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg">‹</button>
        <span className="flex h-9 w-9 items-center justify-center rounded-[12px] text-on-accent" style={{ background: color }}><Icon name={icon} size={19} /></span>
        <div className="display text-[19px] font-semibold">{title}</div>
      </div>
      {children}
      <button type="submit" disabled={!canSave} className="w-full rounded-full py-3 text-[15px] font-semibold transition disabled:opacity-40" style={{ background: color, color: 'var(--on-accent)' }}>Salva</button>
    </form>
  )
}

function TodoForm({ done, back }: { done: (m: string) => void; back: () => void }) {
  const today = dateKey()
  const [text, setText] = useState('')
  const [pick, setPick] = useState<string | null>(today)
  const parsed = parseQuick(text, today)
  const date = parsed.date ?? pick
  const tomorrow = addDaysKey(today, 1)
  const label = (d: string | null) => (d === today ? 'oggi' : d === tomorrow ? 'domani' : d ? new Date(d + 'T12:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' }) : 'quando capita')
  return (
    <FormShell title="Cosa da fare" color={HEX.todo} icon="todo" onBack={back} canSave={!!parsed.title} onSave={async () => { await addTodo(parsed.title, date, { time: parsed.time, tag: parsed.tag }); done(`Aggiunta per ${label(date)}${parsed.time ? ` alle ${parsed.time}` : ''}`) }}>
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Es. ritirare il pacco domani" className={inputCls} />
      <Pills items={['oggi', 'domani', 'nessuna']} value={parsed.date ? '' : pick === today ? 'oggi' : pick === tomorrow ? 'domani' : 'nessuna'} onPick={(x) => setPick(x === 'oggi' ? today : x === 'domani' ? tomorrow : null)} color={HEX.todo}
        fmt={(x) => (x === 'oggi' ? 'Oggi' : x === 'domani' ? 'Domani' : 'Quando capita')} />
      {parsed.date && <p className="text-xs text-muted">Per {label(parsed.date)}</p>}
    </FormShell>
  )
}

function PesoForm({ done, back }: { done: (m: string) => void; back: () => void }) {
  const w = useWeights()
  const last = w.length ? w[w.length - 1].kg : null
  const [v, setV] = useState('')
  useEffect(() => { if (last != null && !v) setV(String(last).replace('.', ',')) }, [last])
  const kg = Number(v.replace(',', '.'))
  return (
    <FormShell title="Peso di oggi" color={HEX.corpo} icon="corpo" onBack={back} canSave={kg > 20 && kg < 400} onSave={async () => { await addWeight(kg); done(`Peso salvato: ${kg.toLocaleString('it-IT')} kg`) }}>
      <div className="flex items-center gap-2">
        <input autoFocus inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className={inputCls + ' text-[28px] font-semibold'} aria-label="Peso in kg" />
        <span className="text-lg text-muted">kg</span>
      </div>
      {last != null && <p className="text-xs text-muted">Ultimo: {last.toLocaleString('it-IT')} kg</p>}
    </FormShell>
  )
}

function AllenamentoForm({ done, back }: { done: (m: string) => void; back: () => void }) {
  const sessions = useSessions()
  const kinds = [...SPORTS] as string[]
  const [kind, setKind] = useState('Palestra')
  const k = kind
  const usual = typicalMinutes(sessions, k)
  const [picked, setMin] = useState<number | null>(null)
  const min = picked ?? usual
  return (
    <FormShell title="Allenamento fatto" color={HEX.allenamento} icon="palestra" onBack={back} canSave onSave={async () => { await addManualSession(dateKey(), k, min); done(`Segnato: ${k}, ${min} min`) }}>
      <div className="text-xs font-semibold text-muted">Cosa</div>
      <Pills items={kinds} value={k} onPick={(x) => { setKind(x); setMin(null) }} color={HEX.allenamento} />
      <div className="text-xs font-semibold text-muted">Durata</div>
      <Pills items={[...new Set([20, 30, 45, 60, 75, 90, usual])].sort((a, b) => a - b)} value={min} onPick={setMin} color={HEX.allenamento} fmt={(m) => `${m} min`} />
    </FormShell>
  )
}

function LavoroForm({ done, back }: { done: (m: string) => void; back: () => void }) {
  const [title, setTitle] = useState('')
  const [h, setH] = useState(1)
  const [due, setDue] = useState('')
  return (
    <FormShell title="Nuova attività" color={HEX.lavoro} icon="lavoro" onBack={back} canSave={!!title.trim()} onSave={async () => { await addTask({ title: title.trim(), estimateH: h, due: due || null }); done('Attività aggiunta al calendario') }}>
      <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Cosa devi fare?" className={inputCls} />
      <div className="text-xs font-semibold text-muted">Tempo previsto</div>
      <Pills items={[0.5, 1, 2, 4, 8, 16]} value={h} onPick={setH} color={HEX.lavoro} fmt={(x) => (x < 1 ? '30 min' : `${x} h`)} />
      <label className="block">
        <span className="text-xs font-semibold text-muted">Scadenza (facoltativa)</span>
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls + ' mt-1'} />
      </label>
    </FormShell>
  )
}

function SpesaForm({ done, back }: { done: (m: string) => void; back: () => void }) {
  const [t, setT] = useState('')
  return (
    <FormShell title="Aggiungi alla spesa" color={HEX.nutrizione} icon="cibo" onBack={back} canSave={!!t.trim()} onSave={async () => { await addManualItem(thisMonday(), t); done(`"${t.trim()}" nella lista della settimana`) }}>
      <input autoFocus value={t} onChange={(e) => setT(e.target.value)} placeholder="Es. detersivo, caffè…" className={inputCls} />
    </FormShell>
  )
}

function ContantiForm({ done, back }: { done: (m: string) => void; back: () => void }) {
  const cats = useCategories().filter((c) => c.type === 'spesa' && !c.parentId)
  const [v, setV] = useState('')
  const [desc, setDesc] = useState('')
  const [cat, setCat] = useState<string>('')
  const amount = Number(v.replace(',', '.'))
  const names = cats.map((c) => c.id)
  return (
    <FormShell title="Spesa in contanti" color={HEX.finanze} icon="finanze" onBack={back} canSave={amount > 0}
      onSave={async () => { await addManualTxn({ date: dateKey(), amount: -Math.abs(amount), description: desc.trim() || 'Contanti', categoryId: cat || null }); done(`Spesa di ${amount.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })} registrata`) }}>
      <div className="flex items-center gap-2">
        <span className="text-lg text-muted">€</span>
        <input autoFocus inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} placeholder="0,00" className={inputCls + ' text-[28px] font-semibold'} aria-label="Importo" />
      </div>
      <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Descrizione (es. caffè al bar)" className={inputCls} />
      {names.length > 0 && <Pills items={names} value={cat} onPick={(x) => setCat(x === cat ? '' : x)} color={HEX.finanze} fmt={(id) => cats.find((c) => c.id === id)?.name ?? ''} />}
    </FormShell>
  )
}

export default function QuickAdd({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nav = useNavigate()
  const water = useSetting('water')
  const shown = useShown()
  const [form, setForm] = useState<Form | null>(null)
  const [toast, setToast] = useState('')
  useBackClose(open, () => (form ? setForm(null) : onClose()))

  useEffect(() => { if (!open) setForm(null); else setToast('') }, [open])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(''), 2400)
    return () => clearTimeout(id)
  }, [toast])

  const done = (m: string) => { buzz(12); setToast(m); onClose() }

  const shortcuts: Shortcut[] = [
    { area: 'acqua', key: 'acqua', label: `Bicchiere d'acqua`, sub: `+${water.dose} ml`, icon: 'acqua', color: HEX.acqua, run: { now: async () => { await addWater(water.dose); return `+${water.dose} ml d'acqua` } } },
    { area: 'todo', key: 'todo', label: 'Cosa da fare', sub: 'Checklist personale', icon: 'todo', color: HEX.todo, run: { form: 'todo' } },
    { area: 'allenamento', key: 'scheda', label: 'Inizia palestra', sub: 'Cronometro, serie e pesi', icon: 'palestra', color: HEX.allenamento, run: { go: '/allenamento/sessione' } },
    { area: 'allenamento', key: 'mobilita', label: 'Pausa mobilità', sub: 'Pochi minuti di movimento', icon: 'palestra', color: HEX.allenamento, run: { go: '/allenamento/mobilita' } },
    { area: 'allenamento', key: 'allenamento', label: 'Sport già fatto', sub: 'Palestra, corsa, calcetto…', icon: 'palestra', color: HEX.allenamento, run: { form: 'allenamento' } },
    { area: 'corpo', key: 'peso', label: 'Peso', sub: 'Pesata di oggi', icon: 'corpo', color: HEX.corpo, run: { form: 'peso' } },
    { area: 'lavoro', key: 'lavoro', label: 'Attività lavoro', sub: 'Va nel calendario', icon: 'lavoro', color: HEX.lavoro, run: { form: 'lavoro' } },
    { area: 'nutrizione', key: 'spesa', label: 'Lista della spesa', sub: 'Aggiungi una voce', icon: 'cibo', color: HEX.nutrizione, run: { form: 'spesa' } },
    { area: 'finanze', key: 'contanti', label: 'Spesa in contanti', sub: 'Importo e categoria', icon: 'finanze', color: HEX.finanze, run: { form: 'contanti' } },
    { area: 'relax', key: 'respira', label: 'Respira 1 minuto', sub: 'Sospiro fisiologico', icon: 'relax', color: HEX.relax, run: { go: '/relax/breath-sospiro?min=1' } },
    { area: 'vita', key: 'scadenza', label: 'Scadenza casa', sub: 'Bollette, revisioni', icon: 'vita', color: HEX.vita, run: { go: '/vita' } },
    { area: 'ricette', key: 'ricetta', label: 'Nuova ricetta', sub: 'Scrivi o incolla', icon: 'ricette', color: HEX.ricette, run: { go: '/ricette/nuova' } },
  ]

  const pick = async (s: Shortcut) => {
    if ('form' in s.run) return setForm(s.run.form)
    if ('go' in s.run) { onClose(); return nav(s.run.go) }
    done(await s.run.now())
  }
  const back = () => setForm(null)

  return (
    <>
      <div className={`fixed inset-0 z-40 bg-[#15181e]/35 backdrop-blur-[2px] transition-opacity duration-200 ${open ? 'opacity-100' : 'pointer-events-none opacity-0'}`} onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label="Aggiunta rapida"
        className={`fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md rounded-t-[30px] border-t border-white/80 bg-card/80 px-4 pt-2 shadow-[0_-20px_50px_-20px_rgba(30,30,70,.35)] backdrop-blur-2xl backdrop-saturate-150 transition-transform duration-300 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? 'translate-y-0' : 'pointer-events-none translate-y-full'}`}
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 18px)' }}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        {open && !form && (
          <>
            <div className="mb-3 flex items-baseline justify-between px-1">
              <div className="display text-[22px] font-bold">Aggiungi</div>
              <button onClick={onClose} className="text-sm font-semibold text-muted">Chiudi</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {shortcuts.filter((s) => !s.area || shown(s.area)).map((s) => <Tile key={s.key} s={s} onPick={() => void pick(s)} />)}
            </div>
          </>
        )}
        {open && form === 'peso' && <PesoForm done={done} back={back} />}
        {open && form === 'allenamento' && <AllenamentoForm done={done} back={back} />}
        {open && form === 'lavoro' && <LavoroForm done={done} back={back} />}
        {open && form === 'spesa' && <SpesaForm done={done} back={back} />}
        {open && form === 'contanti' && <ContantiForm done={done} back={back} />}
        {open && form === 'todo' && <TodoForm done={done} back={back} />}
      </div>
      <div aria-live="polite" className={`pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-6 transition-all duration-300 ${toast ? 'opacity-100' : 'translate-y-2 opacity-0'}`} style={{ bottom: 'calc(env(safe-area-inset-bottom) + 98px)' }}>
        {toast && <div className="rounded-full px-4 py-2.5 text-[14px] font-semibold shadow-lg" style={{ background: 'var(--color-solid)', color: 'var(--color-on-solid)' }}>✓ {toast}</div>}
      </div>
    </>
  )
}

