// "Da fare": personal things to do, separate from work. Just a checklist and a calendar.
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addTodo, clearDone, deleteTodo, toggleTodo, updateTodo, useTodos } from '../todo/data'
import { GROUP_LABEL, addDaysKey, countsByDay, groupTodos, monthGrid, parseQuick, todosOn } from '../todo/logic'
import type { Todo } from '../todo/types'
import { dateKey } from '../lib/calc'
import { buzz } from '../lib/sound'
import { Tabs } from './nutrizione/common'
import { Empty, Page, fmtDate } from '../ui'
import { withUndo } from '../lib/toast'

export const TC = 'var(--color-todo)'
const THEX = 'var(--color-todo)'

const dayName = (key: string, today: string) => {
  if (key === today) return 'Oggi'
  if (key === addDaysKey(today, 1)) return 'Domani'
  if (key === addDaysKey(today, -1)) return 'Ieri'
  return fmtDate(key + 'T12:00', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** Round checkbox. */
export function Check({ done, onClick, label }: { done: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-label={label} aria-pressed={done}
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-90"
      style={done ? { background: THEX, borderColor: THEX, color: 'var(--on-accent)' } : { borderColor: 'color-mix(in srgb, #a37a06 55%, transparent)', color: 'transparent' }}>
      <svg width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  )
}

/** Input to add a thing: understands "domani", "sabato", "il 12" at the end; pills choose the day otherwise. */
export function AddTodo({ defaultDate, compact }: { defaultDate: string | null; compact?: boolean }) {
  const today = dateKey()
  const [text, setText] = useState('')
  const [pick, setPick] = useState<string | null | undefined>(undefined)
  const parsed = parseQuick(text, today)
  const date = parsed.date ?? (pick === undefined ? defaultDate : pick)
  const save = async () => {
    if (!parsed.title) return
    await addTodo(parsed.title, date, { time: parsed.time, tag: parsed.tag })
    buzz(8)
    setText('')
    setPick(undefined)
  }
  const pill = (label: string, value: string | null) => {
    const on = !parsed.date && date === value
    return (
      <button key={label} type="button" onClick={() => setPick(value)} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold transition"
        style={on ? { background: THEX, color: 'var(--on-accent)' } : { background: 'color-mix(in srgb, var(--color-card) 70%, transparent)', color: 'var(--color-ink)' }}>{label}</button>
    )
  }
  const other = date && date !== today && date !== addDaysKey(today, 1)
  return (
    <form onSubmit={(e) => { e.preventDefault(); void save() }} className="surface p-3">
      <div className="flex items-center gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={compact ? 'Aggiungi…' : 'Es. domani alle 18 idraulico #casa'} aria-label="Cosa devi fare"
          className="h-11 min-w-0 flex-1 rounded-full bg-field px-4 text-[16px] outline-none" />
        <button type="submit" disabled={!parsed.title} aria-label="Aggiungi" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-2xl leading-none transition disabled:opacity-35" style={{ background: THEX, color: 'var(--on-accent)' }}>+</button>
      </div>
      {(parsed.date || parsed.time || parsed.tag) && (
        <div className="mt-2 px-2 text-[13px] font-medium" style={{ color: THEX }} aria-live="polite">
          → {parsed.title || '…'} · {[parsed.date && dayName(parsed.date, today), parsed.time && `alle ${parsed.time}`, parsed.tag && `#${parsed.tag}`].filter(Boolean).join(' · ')}
        </div>
      )}
      {!compact && (
        <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto">
          {pill('Oggi', today)}
          {pill('Domani', addDaysKey(today, 1))}
          {pill('Quando capita', null)}
          <label className="relative shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold" style={other ? { background: THEX, color: 'var(--on-accent)' } : { background: 'color-mix(in srgb, var(--color-card) 70%, transparent)' }}>
            {other ? dayName(date!, today) : 'Altro giorno'}
            <input type="date" value={date ?? ''} onChange={(e) => setPick(e.target.value || null)} className="absolute inset-0 opacity-0" aria-label="Scegli il giorno" />
          </label>

        </div>
      )}
    </form>
  )
}

/** One line of the checklist; tap the text to rename, change day or delete. */
export function TodoRow({ t, showDate }: { t: Todo; showDate?: boolean }) {
  const today = dateKey()
  const [open, setOpen] = useState(false)
  const late = !t.done && t.date && t.date < today
  return (
    <li className="py-2.5">
      <div className="flex items-center gap-3">
        <Check done={t.done} onClick={() => { if (!t.done) buzz(10); void toggleTodo(t) }} label={t.done ? `${t.title}: fatta, tocca per riaprire` : `Segna fatta: ${t.title}`} />
        <button onClick={() => setOpen(!open)} className="min-w-0 flex-1 text-left" aria-expanded={open}>
          <span className={`block text-[16px] leading-snug transition ${t.done ? 'text-faint line-through' : ''}`}>{t.title}</span>
          {((showDate && t.date) || t.time || t.tag) && (
            <span className="flex flex-wrap items-center gap-x-2 text-[12.5px]" style={{ color: late ? 'var(--color-bad)' : 'var(--color-muted)' }}>
              {showDate && t.date && <span>{dayName(t.date, today)}</span>}
              {t.time && <span className="num">⏰ {t.time}</span>}
              {t.tag && <span className="rounded-full px-1.5" style={{ background: 'color-mix(in srgb, #a37a06 14%, transparent)', color: 'var(--color-ink)' }}>#{t.tag}</span>}
            </span>
          )}
        </button>
      </div>
      {open && (
        <div className="ml-10 mt-2 space-y-2">
          <input defaultValue={t.title} onBlur={(e) => e.target.value.trim() && e.target.value !== t.title && updateTodo(t.id, { title: e.target.value.trim() })}
            className="h-10 w-full rounded-[12px] bg-field px-3 text-[15px] outline-none" aria-label="Nome" />
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {([['Oggi', today], ['Domani', addDaysKey(today, 1)], ['Quando capita', null]] as const).map(([l, v]) => (
              <button key={l} onClick={() => updateTodo(t.id, { date: v })} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold"
                style={t.date === v ? { background: THEX, color: 'var(--on-accent)' } : { background: 'color-mix(in srgb, var(--color-card) 70%, transparent)' }}>{l}</button>
            ))}
            <input type="date" value={t.date ?? ''} onChange={(e) => updateTodo(t.id, { date: e.target.value || null })} className="h-8 shrink-0 rounded-full bg-card/70 px-2 text-[13px]" aria-label="Giorno" />
            <input type="time" value={t.time ?? ''} onChange={(e) => updateTodo(t.id, { time: e.target.value || null, date: t.date ?? (e.target.value ? today : null) })} className="h-8 shrink-0 rounded-full bg-card/70 px-2 text-[13px]" aria-label="Ora del promemoria" />
            <button onClick={() => void withUndo('Eliminata', [['todos', t.id]], () => deleteTodo(t.id))} className="ml-auto shrink-0 px-2 text-[13px] font-semibold text-bad">Elimina</button>
          </div>
        </div>
      )}
    </li>
  )
}

function Lista({ todos }: { todos: Todo[] }) {
  const today = dateKey()
  const groups = groupTodos(todos, today)
  return (
    <>
      <AddTodo defaultDate={today} />
      {groups.length === 0 && <Empty>Niente da fare. Scrivi come parli: "domani alle 18 chiamare idraulico #casa" mette giorno, promemoria ed etichetta.</Empty>}
      {groups.map(({ group, items }) => (
        <section key={group} className="surface px-4 pb-1.5 pt-3.5">
          <div className="flex items-baseline justify-between">
            <h2 className="display text-[17px] font-semibold" style={{ color: group === 'ritardo' ? 'var(--color-bad)' : undefined }}>{GROUP_LABEL[group]}</h2>
            {group === 'fatte' ? (
              <button onClick={() => clearDone()} className="text-[13px] font-semibold text-muted">Svuota</button>
            ) : (
              <span className="num text-[13px] text-muted">{items.length}</span>
            )}
          </div>
          <ul className="divide-y divide-line">
            {items.map((t) => <TodoRow key={t.id} t={t} showDate={group === 'ritardo' || group === 'prossimi' || group === 'fatte'} />)}
          </ul>
        </section>
      ))}
    </>
  )
}

const WD = ['L', 'M', 'M', 'G', 'V', 'S', 'D']

function Calendario({ todos }: { todos: Todo[] }) {
  const today = dateKey()
  const [sel, setSel] = useState(today)
  const [ym, setYm] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })
  const grid = useMemo(() => monthGrid(ym.y, ym.m), [ym])
  const counts = useMemo(() => countsByDay(todos), [todos])
  const list = todosOn(todos, sel)
  const someday = todos.filter((t) => !t.done && !t.date).length
  const move = (n: number) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })
  const monthName = new Date(ym.y, ym.m, 1).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  return (
    <>
      <section className="surface p-4">
        <div className="mb-3 flex items-center justify-between">
          <button onClick={() => move(-1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg" aria-label="Mese precedente">‹</button>
          <button onClick={() => { const d = new Date(); setYm({ y: d.getFullYear(), m: d.getMonth() }); setSel(today) }} className="display text-[18px] font-semibold first-letter:uppercase">{monthName}</button>
          <button onClick={() => move(1)} className="flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg" aria-label="Mese successivo">›</button>
        </div>
        <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-muted">
          {WD.map((d, i) => <div key={i} className="pb-1.5">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-y-1">
          {grid.flat().map((k) => {
            const inMonth = Number(k.slice(5, 7)) - 1 === ym.m
            const c = counts.get(k)
            const isSel = k === sel
            const isToday = k === today
            const late = c?.open && k < today
            return (
              <button key={k} onClick={() => setSel(k)} aria-label={`${fmtDate(k + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })}${c ? `, ${c.open} da fare, ${c.done} fatte` : ''}`} aria-pressed={isSel}
                className="mx-auto flex h-12 w-11 flex-col items-center justify-center rounded-[14px] transition"
                style={isSel ? { background: THEX, color: 'var(--on-accent)', boxShadow: '0 8px 18px -8px rgba(120,90,0,.7)' } : isToday ? { background: 'color-mix(in srgb, var(--color-card) 80%, transparent)', boxShadow: `inset 0 0 0 1.5px ${THEX}` } : undefined}>
                <span className={`num text-[15px] leading-none ${inMonth ? 'font-semibold' : 'text-faint'}`} style={isSel ? { color: 'var(--on-accent)' } : undefined}>{Number(k.slice(8))}</span>
                <span className="mt-1 flex h-1.5 gap-0.5">
                  {c && Array.from({ length: Math.min(3, c.open) }, (_, i) => <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: isSel ? '#fff' : late ? 'var(--color-bad)' : THEX }} />)}
                  {c && !c.open && c.done > 0 && <span className="h-1.5 w-1.5 rounded-full" style={{ background: isSel ? 'rgb(255 255 255 / .6)' : 'var(--color-faint)' }} />}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="surface px-4 pb-1.5 pt-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="display text-[17px] font-semibold first-letter:uppercase">{sel === today ? 'Oggi' : fmtDate(sel + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
          <span className="num text-[13px] text-muted">{list.filter((t) => t.done).length}/{list.length}</span>
        </div>
        {list.length ? (
          <ul className="divide-y divide-line">{list.map((t) => <TodoRow key={t.id} t={t} />)}</ul>
        ) : (
          <p className="py-3 text-sm text-muted">Niente in questo giorno.</p>
        )}
      </section>
      <AddTodo key={sel} defaultDate={sel} />
      {someday > 0 && <p className="px-2 text-center text-[13px] text-muted">{someday} {someday === 1 ? 'cosa' : 'cose'} senza data: le trovi nella Lista, in "Quando capita".</p>}
    </>
  )
}

export default function TodoPage() {
  const { tab = 'lista' } = useParams()
  const nav = useNavigate()
  const todos = useTodos()
  const today = dateKey()
  const t = tab === 'calendario' ? 'calendario' : 'lista'
  const open = todos.filter((x) => !x.done)
  const todayN = open.filter((x) => x.date === today).length
  const lateN = open.filter((x) => x.date && x.date < today).length
  const weekStart = addDaysKey(today, -((new Date().getDay() + 6) % 7))
  const doneWeek = todos.filter((x) => x.done && x.doneAt && x.doneAt.slice(0, 10) >= weekStart).length
  return (
    <Page title="Da fare" subtitle="Le tue cose, lavoro escluso" accent={TC} band={
      <div className="grid grid-cols-3 gap-3">
        {[[todayN, 'per oggi'], [lateN, 'in ritardo'], [doneWeek, 'fatte in settimana']].map(([n, l]) => (
          <div key={l}><div className="display num text-[32px] font-semibold leading-none">{n}</div><div className="mt-1 text-[13px] text-white/80">{l}</div></div>
        ))}
      </div>
    }>
      <Tabs value={t} onChange={(k) => nav(`/todo/${k}`, { replace: true })} tabs={[{ key: 'lista', label: 'Lista' }, { key: 'calendario', label: 'Calendario' }]} color={THEX} />
      {t === 'lista' ? <Lista todos={todos} /> : <Calendario todos={todos} />}
    </Page>
  )
}
