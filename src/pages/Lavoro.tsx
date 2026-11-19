import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addLog, addSubtask, addTask, deleteLog, deleteTask, removeSubtask, runCarryOver, toggleSubtask, toggleTask, updateTask, useTasks, useWorkLogs } from '../work/data'
import { progress, sortTasks, workWeek } from '../work/logic'
import type { Task } from '../work/types'
import { dateKey } from '../lib/calc'
import { Button, Card, Chip, Empty, Page, fmtDate, inputCls } from '../ui'
import { Tabs } from './nutrizione/common'

export const WC = 'var(--color-lavoro)'
const WHEX = '#6151c4'
const PRIO: Record<number, { label: string; color: string }> = {
  1: { label: 'Alta', color: '#c83e5d' },
  2: { label: 'Media', color: '#d9780f' },
  3: { label: 'Bassa', color: '#8a96a5' },
}

function TaskRow({ t, tags, days }: { t: Task; tags: string[]; days: string[] }) {
  const [open, setOpen] = useState(false)
  const [sub, setSub] = useState('')
  const p = progress(t)
  const today = dateKey()
  const overdue = t.due && t.due < today && !t.done
  return (
    <li className="py-2.5">
      <div className="flex items-start gap-3">
        <button
          onClick={() => toggleTask(t)}
          className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2"
          style={t.done ? { background: WHEX, borderColor: WHEX } : { borderColor: PRIO[t.priority].color }}
          aria-label={t.done ? 'Segna da fare' : 'Segna fatto'}
        >
          {t.done && <svg width="12" height="12" viewBox="0 0 24 24"><path d="M5 12l5 5L19 7" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /></svg>}
        </button>
        <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(!open)}>
          <div className={t.done ? 'text-muted line-through' : 'font-medium'}>{t.title}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted">
            {t.tag && <span className="rounded-full px-2 py-0.5" style={{ background: '#6151c414', color: WHEX }}>{t.tag}</span>}
            {p.total > 0 && <span className="num">{p.done}/{p.total} passi</span>}
            {t.due && <span style={overdue ? { color: '#c83e5d', fontWeight: 600 } : undefined}>scade {fmtDate(t.due + 'T12:00', { day: 'numeric', month: 'short' })}</span>}
            {t.postponed > 0 && !t.done && <span>rimandato {t.postponed} {t.postponed === 1 ? 'volta' : 'volte'}</span>}
          </div>
        </button>
      </div>
      {open && (
        <div className="ml-9 mt-3 space-y-3">
          <input className={inputCls} defaultValue={t.title} onBlur={(e) => e.target.value.trim() && updateTask(t.id, { title: e.target.value.trim() })} />
          <div className="flex flex-wrap gap-1.5">
            {[1, 2, 3].map((n) => (
              <Chip key={n} active={t.priority === n} color={PRIO[n].color} onClick={() => updateTask(t.id, { priority: n as Task['priority'] })}>{PRIO[n].label}</Chip>
            ))}
          </div>
          <div>
            <div className="mb-1 text-sm text-muted">Giorno</div>
            <div className="flex flex-wrap gap-1.5">
              {days.map((d) => (
                <Chip key={d} active={t.day === d} color={WHEX} onClick={() => updateTask(t.id, { day: d })}>{d === today ? 'Oggi' : fmtDate(d + 'T12:00', { weekday: 'short', day: 'numeric' })}</Chip>
              ))}
              <Chip active={t.day == null} color={WHEX} onClick={() => updateTask(t.id, { day: null })}>Da pianificare</Chip>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm text-muted">Cliente / progetto
              <input list="work-tags" className={inputCls + ' mt-1'} defaultValue={t.tag} onBlur={(e) => updateTask(t.id, { tag: e.target.value.trim() })} />
            </label>
            <label className="text-sm text-muted">Scadenza
              <input type="date" className={inputCls + ' mt-1'} defaultValue={t.due ?? ''} onChange={(e) => updateTask(t.id, { due: e.target.value || null })} />
            </label>
          </div>
          <datalist id="work-tags">{tags.map((x) => <option key={x} value={x} />)}</datalist>
          <div>
            <div className="mb-1 text-sm text-muted">Passi</div>
            <ul className="space-y-1">
              {t.subtasks.map((s) => (
                <li key={s.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={s.done} onChange={() => toggleSubtask(t, s.id)} className="h-4 w-4" style={{ accentColor: WHEX }} />
                  <span className={`flex-1 ${s.done ? 'text-muted line-through' : ''}`}>{s.title}</span>
                  <button className="text-muted" onClick={() => removeSubtask(t, s.id)} aria-label="Rimuovi passo">✕</button>
                </li>
              ))}
            </ul>
            <form className="mt-1 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (sub.trim()) { void addSubtask(t, sub.trim()); setSub('') } }}>
              <input className={inputCls} placeholder="Aggiungi un passo" value={sub} onChange={(e) => setSub(e.target.value)} />
              <Button type="submit" variant="soft" color={WC}>Aggiungi</Button>
            </form>
          </div>
          <button className="text-sm text-muted underline" onClick={() => deleteTask(t.id)}>Elimina attività</button>
        </div>
      )}
    </li>
  )
}

function QuickAdd({ day, tags }: { day: string | null; tags: string[] }) {
  const [title, setTitle] = useState('')
  const [tag, setTag] = useState('')
  const [prio, setPrio] = useState<Task['priority']>(2)
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!title.trim()) return
        await addTask({ title: title.trim(), day, tag: tag.trim(), priority: prio })
        setTitle('')
      }}
    >
      <div className="flex gap-2">
        <input className={inputCls} placeholder="Nuova attività" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Button type="submit" color={WC} disabled={!title.trim()}>Aggiungi</Button>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {[1, 2, 3].map((n) => <Chip key={n} active={prio === n} color={PRIO[n].color} onClick={() => setPrio(n as Task['priority'])}>{PRIO[n].label}</Chip>)}
        <input list="work-tags-q" className="ml-auto w-36 rounded-full border border-line bg-white px-3 py-1.5 text-sm" placeholder="Cliente / progetto" value={tag} onChange={(e) => setTag(e.target.value)} />
        <datalist id="work-tags-q">{tags.map((x) => <option key={x} value={x} />)}</datalist>
      </div>
    </form>
  )
}

export default function Lavoro() {
  const { tab = 'oggi' } = useParams()
  const nav = useNavigate()
  const tasks = useTasks()
  const logs = useWorkLogs()
  const today = dateKey()
  const days = workWeek(today)
  const tags = useMemo(() => [...new Set(tasks.map((t) => t.tag).filter(Boolean))].sort(), [tasks])
  const [logText, setLogText] = useState('')
  const [logTag, setLogTag] = useState('')
  useEffect(() => void runCarryOver(), [])

  const todays = sortTasks(tasks.filter((t) => t.day === today && (!t.done || t.doneAt?.slice(0, 10) === today)))
  const open = todays.filter((t) => !t.done).length
  const weekDone = tasks.filter((t) => t.done && t.doneAt && days.includes(t.doneAt.slice(0, 10))).length
  const t = (['oggi', 'settimana', 'log'].includes(tab) ? tab : 'oggi') as 'oggi' | 'settimana' | 'log'

  return (
    <Page
      title="Lavoro"
      subtitle={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}
      accent={WC}
      band={
        <div className="flex gap-8">
          <div><div className="display num text-[40px] font-bold leading-none">{open}</div><div className="text-sm text-white/80">da fare oggi</div></div>
          <div><div className="display num text-[40px] font-bold leading-none">{weekDone}</div><div className="text-sm text-white/80">chiuse questa settimana</div></div>
        </div>
      }
    >
      <Tabs value={t} color={WHEX} onChange={(k) => nav(`/lavoro/${k}`, { replace: true })} tabs={[{ key: 'oggi', label: 'Oggi' }, { key: 'settimana', label: 'Settimana' }, { key: 'log', label: 'Diario' }]} />

      {t === 'oggi' && (
        <>
          <Card><QuickAdd day={today} tags={tags} /></Card>
          <Card title="Oggi">
            {todays.length === 0 ? <Empty>Niente in programma oggi.</Empty> : <ul className="divide-y divide-line">{todays.map((x) => <TaskRow key={x.id} t={x} tags={tags} days={days} />)}</ul>}
          </Card>
          <p className="px-1 text-xs text-muted">Usa nomi generici per clienti e progetti, senza riferimenti ufficiali. Le attività non chiuse passano da sole al giorno dopo.</p>
        </>
      )}

      {t === 'settimana' && (
        <>
          {days.map((d) => {
            const list = sortTasks(tasks.filter((x) => x.day === d))
            return (
              <Card key={d} title={d === today ? 'Oggi' : fmtDate(d + 'T12:00', { weekday: 'long', day: 'numeric' })} right={<span className="num text-sm text-muted">{list.filter((x) => !x.done).length} aperte</span>}>
                {list.length === 0 ? <p className="text-sm text-muted">Libero.</p> : <ul className="divide-y divide-line">{list.map((x) => <TaskRow key={x.id} t={x} tags={tags} days={days} />)}</ul>}
              </Card>
            )
          })}
          <Card title="Da pianificare">
            <QuickAdd day={null} tags={tags} />
            <ul className="mt-2 divide-y divide-line">{sortTasks(tasks.filter((x) => x.day == null && !x.done)).map((x) => <TaskRow key={x.id} t={x} tags={tags} days={days} />)}</ul>
          </Card>
        </>
      )}

      {t === 'log' && (
        <>
          <Card title="Cosa hai fatto oggi">
            <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); if (!logText.trim()) return; await addLog(logText.trim(), logTag.trim()); setLogText('') }}>
              <textarea className="h-24 w-full rounded-[12px] border border-line p-3 outline-none focus:border-ink" placeholder="Es. analisi requisiti, call di allineamento, rilascio in test" value={logText} onChange={(e) => setLogText(e.target.value)} />
              <div className="flex gap-2">
                <input list="work-tags-l" className={inputCls} placeholder="Cliente / progetto" value={logTag} onChange={(e) => setLogTag(e.target.value)} />
                <datalist id="work-tags-l">{tags.map((x) => <option key={x} value={x} />)}</datalist>
                <Button type="submit" color={WC} disabled={!logText.trim()}>Salva</Button>
              </div>
            </form>
          </Card>
          {logs.length === 0 ? (
            <Empty>Il diario è vuoto. Una riga al giorno basta per compilare il timesheet a fine mese.</Empty>
          ) : (
            Object.entries(logs.reduce<Record<string, typeof logs>>((a, l) => ((a[l.date] ??= []).push(l), a), {})).slice(0, 30).map(([date, list]) => (
              <Card key={date} title={fmtDate(date + 'T12:00', { weekday: 'long', day: 'numeric', month: 'long' })}>
                <ul className="space-y-2">
                  {list.map((l) => (
                    <li key={l.id} className="flex items-start justify-between gap-2 text-[15px]">
                      <span>{l.tag && <span className="mr-2 rounded-full px-2 py-0.5 text-xs" style={{ background: '#6151c414', color: WHEX }}>{l.tag}</span>}{l.text}</span>
                      <button className="text-xs text-muted" onClick={() => deleteLog(l.id)} aria-label="Elimina">✕</button>
                    </li>
                  ))}
                </ul>
              </Card>
            ))
          )}
        </>
      )}
    </Page>
  )
}
