// Lavoro: focus timer (records hours on the task and in the diary) and the end-of-day summary.
import { useEffect, useMemo, useState } from 'react'
import { useMeetings, useTasks, useWorkLogs } from '../work/data'
import { cancelFocus, startFocus, stopFocus, useFocus } from '../work/focus'
import { daySummary } from '../work/summary'
import { addDaysKey } from '../todo/logic'
import { dateKey } from '../lib/calc'
import { chime, buzz } from '../lib/sound'
import { toast } from '../lib/toast'
import { useSetting } from '../settings'
import { Button, Card, Chip } from '../ui'

const WHEX = 'var(--color-lavoro)'
const LENGTHS = [25, 50, 90]
const clock = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export function FocusCard() {
  const focus = useFocus()
  const tasks = useTasks()
  const open = useMemo(() => tasks.filter((t) => !t.done).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9')), [tasks])
  const [taskId, setTaskId] = useState<string>('')
  const [minutes, setMinutes] = useState(25)
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!focus) return
    const h = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(h)
  }, [focus])
  const left = focus ? focus.start + focus.minutes * 60_000 - now : 0
  useEffect(() => {
    if (focus && left <= 0) {
      chime(660, 0.08, 1.4)
      buzz([300, 150, 300])
      void stopFocus().then((m) => m && toast(`${m} minuti segnati${focus.taskId ? ' sull\'attività' : ''} e nel diario`))
    }
  }, [focus, left])

  if (focus) {
    const pct = 1 - Math.max(0, left) / (focus.minutes * 60_000)
    return (
      <Card title="Concentrazione">
        <div className="flex items-center gap-4">
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 100 100" className="-rotate-90">
              <circle cx="50" cy="50" r="44" fill="none" stroke={WHEX} strokeOpacity=".15" strokeWidth="9" />
              <circle cx="50" cy="50" r="44" fill="none" stroke={WHEX} strokeWidth="9" strokeLinecap="round" strokeDasharray={276.5} strokeDashoffset={276.5 * (1 - pct)} />
            </svg>
            <div className="display num absolute inset-0 flex items-center justify-center text-[20px] font-semibold">{clock(left)}</div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate font-semibold">{focus.label || 'Lavoro libero'}</div>
            <div className="text-sm text-muted">{focus.minutes} minuti · finisce alle {new Date(focus.start + focus.minutes * 60_000).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</div>
            <div className="mt-2 flex gap-2">
              <Button color={WHEX} onClick={async () => { const m = await stopFocus(); toast(m ? `${m} minuti segnati` : 'Meno di un minuto: niente da segnare') }}>Ho finito</Button>
              <Button variant="ghost" onClick={() => cancelFocus()}>Annulla</Button>
            </div>
          </div>
        </div>
      </Card>
    )
  }
  const task = open.find((t) => t.id === taskId)
  return (
    <Card title="Concentrazione">
      <p className="text-sm text-muted">Un blocco di lavoro senza interruzioni: alla fine i minuti vanno sull'attività e nel diario.</p>
      <select className="mt-3 h-11 w-full rounded-[12px] bg-field px-3 text-[15px] outline-none" value={taskId} onChange={(e) => setTaskId(e.target.value)} aria-label="Su cosa lavori">
        <option value="">Lavoro libero</option>
        {open.map((t) => <option key={t.id} value={t.id}>{t.title}{t.tag ? ` · ${t.tag}` : ''}</option>)}
      </select>
      <div className="mt-2 flex items-center gap-2">
        {LENGTHS.map((m) => <Chip key={m} active={minutes === m} color={WHEX} onClick={() => setMinutes(m)}>{m} min</Chip>)}
        <Button className="ml-auto" color={WHEX} onClick={() => startFocus({ taskId: task?.id ?? null, label: task?.title ?? '', tag: task?.tag ?? '', minutes })}>Inizia</Button>
      </div>
    </Card>
  )
}

export function DaySummaryCard() {
  const tasks = useTasks()
  const logs = useWorkLogs()
  const meetings = useMeetings()
  const work = useSetting('work')
  const today = dateKey()
  const s = useMemo(() => daySummary(today, addDaysKey(today, 1), tasks, logs, meetings), [today, tasks, logs, meetings])
  const late = new Date().getHours() * 60 + new Date().getMinutes() >= Number(work.dayEnd.slice(0, 2)) * 60 + Number(work.dayEnd.slice(3)) - 30
  if (!late && !s.doneToday.length && !s.focusMin) return null
  const h = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}` : `${m} min`)
  return (
    <Card title={late ? 'Fine giornata' : 'Finora oggi'}>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[[String(s.doneToday.length), s.doneToday.length === 1 ? 'attività chiusa' : 'attività chiuse'], [s.focusMin ? h(s.focusMin) : '0', 'di concentrazione'], [String(s.meetingsToday), s.meetingsToday === 1 ? 'impegno' : 'impegni']].map(([v, l]) => (
          <div key={l} className="rounded-[14px] bg-field px-2 py-2.5">
            <div className="display num text-[20px] font-semibold leading-tight">{v}</div>
            <div className="text-[11.5px] text-muted">{l}</div>
          </div>
        ))}
      </div>
      {s.doneToday.length > 0 && <p className="mt-3 text-sm"><span className="text-muted">Chiuse: </span>{s.doneToday.map((t) => t.title).join(', ')}</p>}
      {(s.tomorrowMeetings.length > 0 || s.dueTomorrow.length > 0) && (
        <p className="mt-2 text-sm">
          <span className="text-muted">Domani: </span>
          {[...s.tomorrowMeetings.map((m) => `${m.start} ${m.title}`), ...s.dueTomorrow.map((t) => `scade ${t.title}`)].join(' · ')}
        </p>
      )}
    </Card>
  )
}
