import { refreshMobilityReminders } from '../mobility/data'
import { useBackClose } from '../lib/back'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  addLog, addSubtask, addTask, deleteLog, deleteMeeting, deleteTask, logHours, removeSubtask, saveMeeting, toggleSubtask, toggleTask, updateTask,
  usePlan, useWorkLogs,
} from '../work/data'
import { STATUS_INFO, addDays, addedAt, capacityMin, fmtHM, hm, isoWeekday, meetingsOn, type Planned, type Status } from '../work/schedule'
import type { Meeting, Task } from '../work/types'
import { dateKey } from '../lib/calc'
import { setSetting } from '../settings'
import { Button, Card, Chip, Empty, Field, Page, fmtDate, inputCls } from '../ui'
import { Tabs } from './nutrizione/common'
import { withUndo } from '../lib/toast'

/** Work hours also set when the mobility breaks fall. */
const saveWork = (patch: Parameters<typeof setSetting<'work'>>[1]) => setSetting('work', patch).then(() => refreshMobilityReminders())

import { DaySummaryCard, FocusCard } from './LavoroFocus'

export const WC = 'var(--color-lavoro)'
const WHEX = 'var(--color-lavoro)'
const PRIO: Record<number, { label: string; color: string }> = {
  1: { label: 'Alta', color: 'var(--color-corpo)' },
  2: { label: 'Media', color: 'var(--color-allenamento)' },
  3: { label: 'Bassa', color: '#8a96a5' },
}
const H = (min: number) => {
  const h = min / 60
  return `${h.toLocaleString('it-IT', { maximumFractionDigits: 2 })} h`
}
const dayLabel = (d: string, today: string) =>
  d === today ? 'oggi' : d === addDays(today, 1) ? 'domani' : fmtDate(d + 'T12:00', { weekday: 'short', day: 'numeric', month: 'short' })
const mondayOf = (d: string) => addDays(d, 1 - isoWeekday(d))

function StatusPill({ s }: { s: Status }) {
  const i = STATUS_INFO[s]
  return <span className="whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: i.color + '1a', color: i.color }}>{i.label}</span>
}

function finishText(p: Planned | undefined, t: Task, today: string) {
  if (!p) return ''
  if (t.done) return t.doneAt ? `chiusa ${dayLabel(t.doneAt.slice(0, 10), today)}` : 'chiusa'
  if (!p.end) return 'non ci sta nei prossimi 3 mesi'
  return `finisce ${dayLabel(p.end.date, today)} alle ${fmtHM(p.end.min)}`
}

// ---------- bottom sheet ----------

function Sheet({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useBackClose(true, onClose)
  return (
    <div className="fixed inset-0 z-40 flex items-end bg-[#0b0c18]/45" onClick={onClose}>
      <div className="mx-auto max-h-[88vh] w-full max-w-xl overflow-auto rounded-t-[28px] bg-card p-5 pb-10" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 28px)' }}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
        {children}
      </div>
    </div>
  )
}

function TaskSheet({ t, p, tags, onClose }: { t: Task; p?: Planned; tags: string[]; onClose: () => void }) {
  const [sub, setSub] = useState('')
  const today = dateKey()
  const est = t.estimateH ?? 1
  const done = t.doneH ?? 0
  return (
    <Sheet onClose={onClose}>
      <div className="flex items-start justify-between gap-3">
        <input className="display w-full text-[22px] font-semibold outline-none" defaultValue={t.title} onBlur={(e) => e.target.value.trim() && updateTask(t.id, { title: e.target.value.trim() })} />
        {p && <StatusPill s={p.status} />}
      </div>
      <p className="mt-1 text-sm text-muted">
        {finishText(p, t, today)}
        {t.due && !t.done && ` · scadenza ${dayLabel(t.due, today)}`}
        {p?.slackDays != null && !t.done && p.status !== 'scaduta' && (p.slackDays < 0
          ? ` · ${-p.slackDays} ${p.slackDays === -1 ? 'giorno' : 'giorni'} di ritardo`
          : ` · margine ${p.slackDays} ${p.slackDays === 1 ? 'giorno' : 'giorni'}`)}
      </p>

      <div className="mt-4">
        <div className="flex items-baseline justify-between text-sm"><span className="text-muted">Avanzamento</span><span className="num font-semibold">{done.toLocaleString('it-IT')} di {est.toLocaleString('it-IT')} h</span></div>
        <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full" style={{ width: `${Math.min(100, (done / Math.max(est, 0.25)) * 100)}%`, background: p ? STATUS_INFO[p.status].color : WHEX }} />
        </div>
        {!t.done && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <span className="self-center text-sm text-muted">Ho lavorato</span>
            {[0.5, 1, 2].map((h) => <Chip key={h} onClick={() => logHours(t, h)}>+{h.toLocaleString('it-IT')} h</Chip>)}
            {done > 0 && <Chip onClick={() => logHours(t, -0.5)}>−0,5 h</Chip>}
          </div>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label="Ore previste">
          <input className={inputCls} inputMode="decimal" defaultValue={String(est).replace('.', ',')} onBlur={(e) => { const v = Number(e.target.value.replace(',', '.')); if (v > 0) void updateTask(t.id, { estimateH: v }) }} />
        </Field>
        <Field label="Scadenza">
          <input type="date" className={inputCls} defaultValue={t.due ?? ''} onChange={(e) => updateTask(t.id, { due: e.target.value || null })} />
        </Field>
        <Field label="Non iniziare prima del">
          <input type="date" className={inputCls} defaultValue={t.notBefore ?? ''} onChange={(e) => updateTask(t.id, { notBefore: e.target.value || null })} />
        </Field>
        <Field label="Cliente / progetto">
          <input list="work-tags-s" className={inputCls} defaultValue={t.tag} onBlur={(e) => updateTask(t.id, { tag: e.target.value.trim() })} />
          <datalist id="work-tags-s">{tags.map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="self-center text-sm text-muted">Priorità</span>
        {[1, 2, 3].map((n) => <Chip key={n} active={t.priority === n} color={PRIO[n].color} onClick={() => updateTask(t.id, { priority: n as Task['priority'] })}>{PRIO[n].label}</Chip>)}
      </div>
      <p className="mt-2 text-xs text-muted">
        Inserita {new Date(addedAt(t)).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })} alle {new Date(addedAt(t)).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}. A parità di scadenza e priorità, nel Gantt va prima quella inserita prima.
      </p>

      <div className="mt-4">
        <div className="mb-1 text-sm text-muted">Passi</div>
        <ul className="space-y-1">
          {t.subtasks.map((s) => (
            <li key={s.id} className="flex items-center gap-2 text-[15px]">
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

      <div className="mt-5 flex gap-2">
        <Button color={t.done ? undefined : 'var(--color-good)'} variant={t.done ? 'soft' : 'primary'} className="flex-1 py-3" onClick={async () => { await toggleTask(t); onClose() }}>
          {t.done ? 'Riapri attività' : 'Segna come finita'}
        </Button>
        <Button variant="ghost" onClick={async () => { await withUndo('Attività eliminata', [['tasks', t.id]], () => deleteTask(t.id)); onClose() }}>Elimina</Button>
      </div>
    </Sheet>
  )
}

function MeetingSheet({ m, onClose }: { m: Partial<Meeting>; onClose: () => void }) {
  const [d, setD] = useState<Partial<Meeting>>({ title: '', date: dateKey(), start: '10:00', minutes: 60, weekly: false, ...m })
  return (
    <Sheet onClose={onClose}>
      <h2 className="display text-[22px] font-semibold">{m.id ? 'Impegno fisso' : 'Nuovo impegno fisso'}</h2>
      <p className="mb-4 text-sm text-muted">Riunioni e call bloccano il calendario: le attività vengono pianificate attorno.</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><Field label="Cosa"><input className={inputCls} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} placeholder="Es. Call di allineamento" /></Field></div>
        <Field label="Giorno"><input type="date" className={inputCls} value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} /></Field>
        <Field label="Ora"><input type="time" className={inputCls} value={d.start} onChange={(e) => setD({ ...d, start: e.target.value })} /></Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="self-center text-sm text-muted">Durata</span>
        {[15, 30, 45, 60, 90, 120].map((n) => <Chip key={n} active={d.minutes === n} color={WHEX} onClick={() => setD({ ...d, minutes: n })}>{n < 60 ? `${n} min` : `${n / 60} h`.replace('.', ',')}</Chip>)}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={!!d.weekly} onChange={(e) => setD({ ...d, weekly: e.target.checked })} style={{ accentColor: WHEX }} className="h-4 w-4" />Ogni settimana</label>
      <div className="mt-5 flex gap-2">
        <Button color={WC} className="flex-1" disabled={!d.title?.trim()} onClick={async () => { await saveMeeting({ title: d.title!.trim(), date: d.date!, start: d.start!, minutes: d.minutes!, weekly: !!d.weekly, id: d.id }); onClose() }}>Salva</Button>
        {m.id && <Button variant="ghost" onClick={async () => { await withUndo('Impegno eliminato', [['meetings', m.id!]], () => deleteMeeting(m.id!)); onClose() }}>Elimina</Button>}
      </div>
    </Sheet>
  )
}

// ---------- new task ----------

function NewTask({ tags, onCreated }: { tags: string[]; onCreated?: () => void }) {
  const [title, setTitle] = useState('')
  const [est, setEst] = useState(2)
  const [due, setDue] = useState('')
  const [tag, setTag] = useState('')
  const [prio, setPrio] = useState<Task['priority']>(2)
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!title.trim()) return
        await addTask({ title: title.trim(), estimateH: est, due: due || null, tag: tag.trim(), priority: prio })
        setTitle('')
        onCreated?.()
      }}
    >
      <input className={inputCls} placeholder="Nuova attività" value={title} onChange={(e) => setTitle(e.target.value)} />
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm text-muted">Ore previste</span>
        {[0.5, 1, 2, 4, 8, 16].map((h) => <Chip key={h} active={est === h} color={WHEX} onClick={() => setEst(h)}>{h.toLocaleString('it-IT')}</Chip>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Scadenza"><input type="date" className={inputCls} value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <Field label="Cliente / progetto">
          <input list="work-tags-n" className={inputCls} value={tag} onChange={(e) => setTag(e.target.value)} />
          <datalist id="work-tags-n">{tags.map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {[1, 2, 3].map((n) => <Chip key={n} active={prio === n} color={PRIO[n].color} onClick={() => setPrio(n as Task['priority'])}>{PRIO[n].label}</Chip>)}
        <Button type="submit" color={WC} className="ml-auto" disabled={!title.trim()}>Aggiungi e pianifica</Button>
      </div>
    </form>
  )
}

// ---------- calendar (Teams-like week) ----------

const PX = 46 // pixels per hour

function Calendar({ onTask, onMeeting }: { onTask: (id: string) => void; onMeeting: (m: Partial<Meeting>) => void }) {
  const { tasks, meetings, work, blocks, planned } = usePlan()
  const today = dateKey()
  const [week, setWeek] = useState(mondayOf(today))
  const [three, setThree] = useState(false)
  const nextWorkdays = (from: string, n: number) => {
    const out: string[] = []
    for (let d = from; out.length < n; d = addDays(d, 1)) if (work.workdays.includes(isoWeekday(d))) out.push(d)
    return out
  }
  const days = three ? nextWorkdays(week === mondayOf(today) ? today : week, 3) : Array.from({ length: 7 }, (_, i) => addDays(week, i)).filter((d) => work.workdays.includes(isoWeekday(d)))
  const startMin = hm(work.dayStart)
  const endMin = hm(work.dayEnd)
  const hours = Array.from({ length: Math.ceil((endMin - startMin) / 60) + 1 }, (_, i) => startMin + i * 60)
  const height = ((endMin - startMin) / 60) * PX
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const title = (id: string) => tasks.find((t) => t.id === id)?.title ?? ''
  return (
    <>
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, -7))} aria-label="Settimana precedente">‹</button>
        <div className="text-center">
          <div className="font-semibold">{week === mondayOf(today) ? 'Questa settimana' : week === addDays(mondayOf(today), 7) ? 'Prossima settimana' : 'Settimana'}</div>
          <div className="text-xs text-muted">{fmtDate(week + 'T12:00')} – {fmtDate(addDays(week, 6) + 'T12:00')}</div>
        </div>
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setWeek(addDays(week, 7))} aria-label="Settimana successiva">›</button>
      </div>

      <div className="flex gap-1.5">
        <Chip active={!three} color={WHEX} onClick={() => setThree(false)}>Settimana</Chip>
        <Chip active={three} color={WHEX} onClick={() => setThree(true)}>3 giorni</Chip>
      </div>
      <section className="overflow-hidden surface">
        <div className="grid border-b border-line" style={{ gridTemplateColumns: `34px repeat(${days.length}, 1fr)` }}>
          <div />
          {days.map((d) => {
            const used = blocks.filter((b) => b.date === d).reduce((t, b) => t + b.end - b.start, 0)
            return (
              <div key={d} className="px-1 py-2 text-center" style={d === today ? { background: '#5b4fd10f' } : undefined}>
                <div className="text-[11px] capitalize text-muted">{fmtDate(d + 'T12:00', { weekday: 'short' })}</div>
                <div className="display num text-lg font-semibold leading-none" style={d === today ? { color: WHEX } : undefined}>{Number(d.slice(8))}</div>
                <div className="num mt-0.5 text-[10px] text-muted">{d < today ? '' : used ? `${H(used)} di lavoro` : 'libero'}</div>
              </div>
            )
          })}
        </div>
        <div className="relative grid" style={{ gridTemplateColumns: `34px repeat(${days.length}, 1fr)`, height }}>
          <div className="relative">
            {hours.map((h) => (
              <div key={h} className="num absolute right-1 -translate-y-1/2 text-[10px] text-muted" style={{ top: ((h - startMin) / 60) * PX }}>{h <= endMin ? fmtHM(h).slice(0, 2) : ''}</div>
            ))}
          </div>
          {days.map((d) => {
            const lunchTop = ((hm(work.lunchStart) - startMin) / 60) * PX
            return (
              <div key={d} className="relative border-l border-line" style={d === today ? { background: 'color-mix(in srgb, var(--color-lavoro) 6%, transparent)' } : undefined}>
                {hours.map((h) => <div key={h} className="absolute inset-x-0 border-t border-line/60" style={{ top: ((h - startMin) / 60) * PX }} />)}
                <div className="absolute inset-x-0 bg-paper" style={{ top: lunchTop, height: (work.lunchMin / 60) * PX }} />
                {meetingsOn(d, meetings).map((m) => (
                  <button key={m.id} onClick={() => onMeeting(m)} className={`absolute inset-x-0.5 overflow-hidden rounded-[6px] px-1 text-left leading-tight text-ink ${three ? 'text-[12px]' : 'text-[10px]'}`}
                    style={{ top: ((hm(m.start) - startMin) / 60) * PX + 1, height: (m.minutes / 60) * PX - 2, background: 'repeating-linear-gradient(135deg, var(--color-field), var(--color-field) 4px, var(--color-paper) 4px, var(--color-paper) 8px)', border: '1px solid var(--color-line)' }}>
                    {m.title}
                  </button>
                ))}
                {blocks.filter((b) => b.date === d).map((b, i) => {
                  const st = planned.get(b.taskId)?.status ?? 'in linea'
                  const c = STATUS_INFO[st].color
                  return (
                    <button key={b.taskId + i} onClick={() => onTask(b.taskId)} className={`absolute inset-x-0.5 overflow-hidden rounded-[6px] px-1 pt-0.5 text-left font-semibold leading-tight ${three ? 'text-[12px]' : 'text-[10px]'}`}
                      style={{ top: ((b.start - startMin) / 60) * PX + 1, height: Math.max(14, ((b.end - b.start) / 60) * PX - 2), background: `color-mix(in srgb, ${c} 20%, var(--color-card))`, color: 'var(--color-ink)', borderLeft: `3px solid ${c}` }}>
                      {title(b.taskId)}
                    </button>
                  )
                })}
                {d === today && nowMin >= startMin && nowMin <= endMin && (
                  <div className="pointer-events-none absolute inset-x-0 z-10 h-0.5 bg-[#d0425f]" style={{ top: ((nowMin - startMin) / 60) * PX }} />
                )}
              </div>
            )
          })}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {(['in linea', 'a rischio', 'in ritardo', 'scaduta'] as Status[]).map((s) => <span key={s} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: STATUS_INFO[s].color }} />{STATUS_INFO[s].label}</span>)}
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm border border-[#c5cdd8] bg-line" />impegno fisso</span>
      </div>
      <Button variant="soft" color={WC} onClick={() => onMeeting({})}>+ Impegno fisso (riunione, call)</Button>
    </>
  )
}

// ---------- Gantt ----------

function Gantt({ onTask }: { onTask: (id: string) => void }) {
  const { tasks, planned, work } = usePlan()
  const today = dateKey()
  const [start, setStart] = useState(mondayOf(today))
  const days = Array.from({ length: 21 }, (_, i) => addDays(start, i))
  const open = tasks.filter((t) => !t.done).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999') || a.priority - b.priority)
  const closed = tasks.filter((t) => t.done && t.doneAt && t.doneAt.slice(0, 10) >= addDays(today, -14)).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))
  const COL = 30
  return (
    <>
      <div className="flex items-center justify-between">
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setStart(addDays(start, -7))} aria-label="Indietro">‹</button>
        <div className="text-sm font-semibold">{fmtDate(start + 'T12:00')} – {fmtDate(days[days.length - 1] + 'T12:00')}</div>
        <button className="px-3 py-2 text-xl text-muted" onClick={() => setStart(addDays(start, 7))} aria-label="Avanti">›</button>
      </div>
      <section className="overflow-hidden surface">
        {open.length === 0 ? (
          <div className="p-4"><Empty>Nessuna attività aperta.</Empty></div>
        ) : (
          <div className="flex">
            <div className="w-[132px] shrink-0 border-r border-line">
              <div className="h-10 border-b border-line" />
              {open.map((t) => {
                const p = planned.get(t.id)
                return (
                  <button key={t.id} onClick={() => onTask(t.id)} className="flex h-12 w-full items-center gap-1.5 border-b border-line/60 px-2 text-left">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: p ? STATUS_INFO[p.status].color : WHEX }} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium leading-tight">{t.title}</span>
                      <span className="block truncate text-[10px] text-muted">{t.tag || ' '}{t.due ? ` · ${fmtDate(t.due + 'T12:00', { day: 'numeric', month: 'short' })}` : ''}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div className="overflow-x-auto">
              <div style={{ width: days.length * COL }}>
                <div className="flex h-10 border-b border-line">
                  {days.map((d) => {
                    const wd = isoWeekday(d)
                    return (
                      <div key={d} className="flex shrink-0 flex-col items-center justify-center text-[10px]" style={{ width: COL, color: d === today ? WHEX : work.workdays.includes(wd) ? 'var(--color-muted)' : '#b5bfcc', fontWeight: d === today ? 700 : 400, borderLeft: wd === 1 ? '1px solid #dce2ea' : undefined }}>
                        <span>{'LMMGVSD'[wd - 1]}</span>
                        <span className="num">{Number(d.slice(8))}</span>
                      </div>
                    )
                  })}
                </div>
                {open.map((t) => {
                  const p = planned.get(t.id)
                  const c = p ? STATUS_INFO[p.status].color : WHEX
                  return (
                    <div key={t.id} className="relative flex h-12 border-b border-line/60">
                      {days.map((d) => {
                        const mins = p?.blocks.filter((b) => b.date === d).reduce((s, b) => s + b.end - b.start, 0) ?? 0
                        const wd = isoWeekday(d)
                        return (
                          <div key={d} className="relative shrink-0" style={{ width: COL, background: d === today ? '#5b4fd10c' : !work.workdays.includes(wd) ? '#f5f7fa' : undefined, borderLeft: wd === 1 ? '1px solid #dce2ea' : undefined }}>
                            {mins > 0 && <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2" style={{ background: c, opacity: 0.35 + Math.min(1, mins / 480) * 0.65 }} />}
                            {t.due === d && <div className="absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-white" style={{ background: '#18222f' }} title="Scadenza" />}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </section>
      <p className="px-1 text-xs text-muted">Barre = giorni in cui l'attività è pianificata (più scura = più ore). Rombo nero = scadenza. Colore = stato.</p>
      {closed.length > 0 && (
        <Card title="Finite di recente">
          <ul className="divide-y divide-line">
            {closed.map((t) => (
              <li key={t.id} className="flex items-center justify-between py-2 text-[15px]">
                <button className="text-left text-muted line-through" onClick={() => onTask(t.id)}>{t.title}</button>
                <span className="text-xs text-muted">{t.due && t.doneAt && t.doneAt.slice(0, 10) > t.due ? <b style={{ color: 'var(--color-warn)' }}>in ritardo</b> : 'in tempo'}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  )
}

// ---------- task list by status ----------

function TaskList({ onTask, tags }: { onTask: (id: string) => void; tags: string[] }) {
  const { tasks, planned } = usePlan()
  const today = dateKey()
  const groups = (Object.keys(STATUS_INFO) as Status[])
    .sort((a, b) => STATUS_INFO[a].order - STATUS_INFO[b].order)
    .map((s) => [s, tasks.filter((t) => planned.get(t.id)?.status === s && (s !== 'fatta' || (t.doneAt ?? '') >= addDays(today, -7)))] as const)
    .filter(([, l]) => l.length)
  return (
    <>
      <Card title="Nuova attività"><NewTask tags={tags} /></Card>
      {groups.length === 0 && <Empty>Nessuna attività. Aggiungine una con ore previste e scadenza: la pianifico io.</Empty>}
      {groups.map(([s, list]) => (
        <Card key={s} title={STATUS_INFO[s].label} right={<span className="num text-sm text-muted">{list.length}</span>}>
          <ul className="divide-y divide-line">
            {list.map((t) => {
              const p = planned.get(t.id)
              const rem = p?.remainingMin ?? 0
              return (
                <li key={t.id} className="flex items-center gap-3 py-2.5">
                  <button
                    onClick={() => toggleTask(t)}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2"
                    style={t.done ? { background: '#8a96a5', borderColor: '#8a96a5' } : { borderColor: STATUS_INFO[s].color }}
                    aria-label={t.done ? 'Riapri' : 'Segna come finita'}
                  >
                    {t.done && <svg width="12" height="12" viewBox="0 0 24 24"><path d="M5 12l5 5L19 7" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" /></svg>}
                  </button>
                  <button className="min-w-0 flex-1 text-left" onClick={() => onTask(t.id)}>
                    <div className={t.done ? 'text-muted line-through' : 'font-medium'}>{t.title}</div>
                    <div className="mt-0.5 text-xs text-muted">
                      {t.tag && <span className="mr-1.5 rounded-full px-1.5 py-0.5" style={{ background: '#5b4fd114', color: WHEX }}>{t.tag}</span>}
                      {t.due && <>scade {dayLabel(t.due, today)} · </>}
                      {!t.done && <>{H(rem)} rimaste · </>}
                      {finishText(p, t, today)}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
      ))}
    </>
  )
}

function WorkHoursCard() {
  const { work } = usePlan()
  return (
    <Card title="Orario di lavoro">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Inizio"><input type="time" className={inputCls} defaultValue={work.dayStart} onBlur={(e) => e.target.value && saveWork({ dayStart: e.target.value })} /></Field>
        <Field label="Fine"><input type="time" className={inputCls} defaultValue={work.dayEnd} onBlur={(e) => e.target.value && saveWork({ dayEnd: e.target.value })} /></Field>
        <Field label="Pausa pranzo"><input type="time" className={inputCls} defaultValue={work.lunchStart} onBlur={(e) => e.target.value && saveWork({ lunchStart: e.target.value })} /></Field>
        <Field label="Durata pausa (min)"><input className={inputCls} inputMode="numeric" defaultValue={work.lunchMin} onBlur={(e) => saveWork({ lunchMin: Math.max(0, Number(e.target.value) || 0) })} /></Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((l, i) => {
          const d = i + 1
          const on = work.workdays.includes(d)
          return <Chip key={l} active={on} color={WHEX} onClick={() => saveWork({ workdays: on ? work.workdays.filter((x) => x !== d) : [...work.workdays, d].sort() })}>{l}</Chip>
        })}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4" style={{ accentColor: WHEX }} checked={work.endSummary !== false} onChange={(e) => saveWork({ endSummary: e.target.checked })} />
        Promemoria "Fine giornata" con il riepilogo all'ora di fine
      </label>
    </Card>
  )
}

function Diario({ tags }: { tags: string[] }) {
  const logs = useWorkLogs()
  const [text, setText] = useState('')
  const [tag, setTag] = useState('')
  return (
    <>
      <Card title="Cosa hai fatto oggi">
        <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); if (!text.trim()) return; await addLog(text.trim(), tag.trim()); setText('') }}>
          <textarea className="h-24 w-full rounded-[12px] border border-line p-3 outline-none focus:border-ink" placeholder="Es. analisi requisiti, call di allineamento, rilascio in test" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex gap-2">
            <input list="work-tags-l" className={inputCls} placeholder="Cliente / progetto" value={tag} onChange={(e) => setTag(e.target.value)} />
            <datalist id="work-tags-l">{tags.map((x) => <option key={x} value={x} />)}</datalist>
            <Button type="submit" color={WC} disabled={!text.trim()}>Salva</Button>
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
                  <span>{l.tag && <span className="mr-2 rounded-full px-2 py-0.5 text-xs" style={{ background: '#5b4fd114', color: WHEX }}>{l.tag}</span>}{l.text}</span>
                  <button className="text-xs text-muted" onClick={() => void withUndo('Nota eliminata', [['workLogs', l.id]], () => deleteLog(l.id))} aria-label="Elimina">✕</button>
                </li>
              ))}
            </ul>
          </Card>
        ))
      )}
    </>
  )
}

type Tab = 'calendario' | 'gantt' | 'attivita' | 'diario'

export default function Lavoro() {
  const { tab = 'calendario' } = useParams()
  const nav = useNavigate()
  const { tasks, planned, blocks, meetings, work } = usePlan()
  const [taskId, setTaskId] = useState<string | null>(null)
  const [meeting, setMeeting] = useState<Partial<Meeting> | null>(null)
  const today = dateKey()
  const tags = useMemo(() => [...new Set(tasks.map((t) => t.tag).filter(Boolean))].sort(), [tasks])
  const t = (['calendario', 'gantt', 'attivita', 'diario'].includes(tab) ? tab : 'calendario') as Tab
  const late = [...planned.values()].filter((p) => p.status === 'in ritardo' || p.status === 'scaduta').length
  const risk = [...planned.values()].filter((p) => p.status === 'a rischio').length
  const todayMin = blocks.filter((b) => b.date === today).reduce((s, b) => s + b.end - b.start, 0)
  const capToday = capacityMin(today, work, meetings)
  const sel = tasks.find((x) => x.id === taskId)

  return (
    <Page
      title="Lavoro"
      subtitle={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}
      accent={WC}
      band={
        <div className="grid grid-cols-3 gap-2">
          {[
            [String(late), 'in ritardo', late ? '#ffd2c4' : undefined],
            [String(risk), 'a rischio', undefined],
            [`${H(todayMin)}`, `di lavoro oggi su ${H(capToday)}`, undefined],
          ].map(([v, l, col]) => (
            <div key={l} className="rounded-[14px] bg-white/10 px-3 py-2.5">
              <div className="display num text-[24px] font-bold leading-tight" style={col ? { color: col } : undefined}>{v}</div>
              <div className="text-xs text-white/75">{l}</div>
            </div>
          ))}
        </div>
      }
    >
      <Tabs value={t} color={WHEX} onChange={(k) => nav(`/lavoro/${k}`, { replace: true })}
        tabs={[{ key: 'calendario', label: 'Calendario' }, { key: 'gantt', label: 'Gantt' }, { key: 'attivita', label: 'Attività' }, { key: 'diario', label: 'Diario' }]} />

      <FocusCard />
      {t === 'calendario' && <DaySummaryCard />}
      {t === 'calendario' && <Calendar onTask={setTaskId} onMeeting={setMeeting} />}
      {t === 'gantt' && <Gantt onTask={setTaskId} />}
      {t === 'attivita' && (
        <>
          <TaskList onTask={setTaskId} tags={tags} />
          <WorkHoursCard />
          <p className="px-1 text-xs text-muted">Usa nomi generici per clienti e progetti, senza riferimenti ufficiali.</p>
        </>
      )}
      {t === 'diario' && <Diario tags={tags} />}


      {sel && <TaskSheet t={sel} p={planned.get(sel.id)} tags={tags} onClose={() => setTaskId(null)} />}
      {meeting && <MeetingSheet m={meeting} onClose={() => setMeeting(null)} />}
    </Page>
  )
}
