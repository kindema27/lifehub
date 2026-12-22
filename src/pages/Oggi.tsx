import { currentProfile } from '../account/profiles'
import { Avatar } from './Welcome'
import { openDownload, useUpdate } from '../lib/update'
import { MobilityRow } from './allenamento/Mobilita'
import { useFoodCtx, useMealLogs } from '../food/data'
import { dayMacros } from '../food/meals'
import { Link } from 'react-router-dom'
import { useTodos } from '../todo/data'
import { useShown } from '../sections'
import { AddTodo, TodoRow } from './Todo'
import { useMemo, type ReactNode } from 'react'
import { toPoints, useWaterToday, useWeights } from '../data'
import { bmi, bmiClass, change, dateKey, maAt } from '../lib/calc'
import { useSetting } from '../settings'
import { Icon } from '../areas'
import { Card, Page, Rings, fmtDate, fmtKg, fmtL, fmtSigned } from '../ui'
import { useRelaxLogs } from '../relax/data'
import { minutesOn } from '../relax/logic'
import { WaterQuick } from './Acqua'
import { useTodayMeals } from '../nutrition/data'
import { MEALS, mealLabel } from '../nutrition/types'
import { optionById, summary } from './nutrizione/common'
import { useSessions, useTemplates } from '../gym/data'
import { weekCount } from '../gym/logic'
import { usePlan } from '../work/data'
import { STATUS_INFO, fmtHM, hm, meetingsOn } from '../work/schedule'
import { useBudgets, useCategories, useDeadlines, useTxns } from '../finance/data'
import { budgetStatus, deadlineState, monthReport } from '../finance/logic'

function greeting(name: string) {
  const h = new Date().getHours()
  const g = h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'
  return name ? `${g}, ${name}` : g
}

const eur = (n: number) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

function More({ to, color, children }: { to: string; color: string; children: ReactNode }) {
  return <Link to={to} className="text-sm font-semibold" style={{ color }}>{children}</Link>
}

function MealsToday() {
  const data = useTodayMeals()
  const day = dateKey()
  const ctx = useFoodCtx()
  const logs = useMealLogs([day])
  if (!data) return null
  const C = 'var(--color-nutrizione)'
  const kcal = Math.round(dayMacros(day, data.slots, logs, data.plan, ctx).kcal)
  const rows = MEALS.map((m) => {
    const s = data.slots.find((x) => x.meal === m.key)
    const added = logs.find((l) => l.meal === m.key)?.items ?? []
    const parts = [s && data.plan ? summary(optionById(data.plan, s.optionId), s.picks) : '', added.map((e) => e.name).join(', ')].filter(Boolean)
    return { key: m.key, text: parts.join(' + ') }
  }).filter((r) => r.text)
  return (
    <Card title="Pasti di oggi" right={<More to="/nutrizione/oggi" color={C}>{kcal ? `${kcal.toLocaleString('it-IT')} kcal` : 'Aggiungi'}</More>}>
      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((r) => (
            <li key={r.key} className="grid grid-cols-[84px_1fr] gap-2 text-[15px]">
              <span className="text-sm font-semibold" style={{ color: C }}>{mealLabel(r.key)}</span>
              <span>{r.text}</span>
            </li>
          ))}
        </ul>
      ) : data.plan ? (
        <Link to="/nutrizione/oggi" className="block rounded-[16px] bg-field px-3 py-4 text-center text-sm text-muted">Crea il menu della settimana o aggiungi cosa mangi</Link>
      ) : (
        <Link to="/nutrizione/oggi" className="block rounded-[16px] bg-field px-3 py-4 text-center text-sm text-muted">Aggiungi cosa mangi oggi, con calorie e macro</Link>
      )}
    </Card>
  )
}

function TodoToday() {
  const todos = useTodos()
  const today = dateKey()
  const items = todos.filter((t) => t.date && t.date <= today && (!t.done || (t.doneAt ?? '').slice(0, 10) === today))
    .sort((a, b) => Number(a.done) - Number(b.done) || (a.date ?? '').localeCompare(b.date ?? '') || a.createdAt - b.createdAt)
  const shown = items.slice(0, 5)
  const done = items.filter((t) => t.done).length
  return (
    <Card title="Da fare oggi" right={<More to="/todo" color="var(--color-todo)">{items.length ? `${done}/${items.length}` : 'Apri'}</More>}>
      {shown.length > 0 && <ul className="-mt-1 divide-y divide-line">{shown.map((t) => <TodoRow key={t.id} t={t} showDate={t.date !== today} />)}</ul>}
      {items.length > shown.length && <Link to="/todo" className="mt-1 block text-sm font-semibold" style={{ color: 'var(--color-todo)' }}>Altre {items.length - shown.length}</Link>}
      <div className="mt-2"><AddTodo defaultDate={today} compact /></div>
    </Card>
  )
}

function TrainingToday() {
  const sessions = useSessions()
  const templates = useTemplates()
  const gym = useSetting('gym')
  const today = dateKey()
  const C = 'var(--color-allenamento)'
  const done = sessions.filter((s) => s.date === today && s.endAt)
  const live = sessions.find((s) => !s.endAt && s.source === 'app')
  const n = weekCount(sessions.map((s) => s.date), today)
  const lastApp = sessions.find((s) => s.source === 'app' && s.templateId)
  const nextTpl = templates.length ? templates[(templates.findIndex((t) => t.id === lastApp?.templateId) + 1) % templates.length] : null
  return (
    <Card title="Sport" right={<More to="/allenamento" color={C}>Apri</More>}>
      <div className="flex items-center justify-between gap-3">
        <div>
          {live ? (
            <Link to="/allenamento/sessione" className="font-semibold" style={{ color: '#c2650b' }}>In corso: {live.kind} · da {new Date(live.startAt).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</Link>
          ) : done.length ? (
            <div className="font-semibold">Fatto oggi: {done.map((s) => s.kind).join(', ')}</div>
          ) : nextTpl ? (
            <div className="font-semibold">Prossima: {nextTpl.name}</div>
          ) : (
            <div className="font-semibold">Crea la tua prima scheda</div>
          )}
          <div className="text-sm text-muted">{n} di {gym.weeklyTarget} questa settimana</div>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: gym.weeklyTarget }, (_, i) => (
            <span key={i} className="h-3 w-3 rounded-full" style={{ background: i < n ? '#e07a12' : '#e3e8ef' }} />
          ))}
        </div>
      </div>
      <MobilityRow />
    </Card>
  )
}

function WorkToday() {
  const { tasks, blocks, planned, meetings } = usePlan()
  const today = dateKey()
  const C = 'var(--color-lavoro)'
  const items = [
    ...blocks.filter((b) => b.date === today).map((b) => ({ k: b.taskId + b.start, start: b.start, end: b.end, title: tasks.find((t) => t.id === b.taskId)?.title ?? '', color: STATUS_INFO[planned.get(b.taskId)?.status ?? 'in linea'].color, meeting: false })),
    ...meetingsOn(today, meetings).map((m) => ({ k: m.id, start: hm(m.start), end: hm(m.start) + m.minutes, title: m.title, color: '#8a96a5', meeting: true })),
  ].sort((a, b) => a.start - b.start)
  const late = [...planned.values()].filter((p) => p.status === 'in ritardo' || p.status === 'scaduta').length
  return (
    <Card title="Lavoro oggi" right={<More to="/lavoro" color={C}>Calendario</More>}>
      {late > 0 && <p className="mb-2 rounded-[10px] px-3 py-2 text-sm font-medium" style={{ background: '#e2582f14', color: '#c2410c' }}>{late} {late === 1 ? 'attività finirà' : 'attività finiranno'} dopo la scadenza</p>}
      {items.length === 0 ? (
        <p className="text-sm text-muted">Niente in programma oggi.</p>
      ) : (
        <ul className="space-y-1.5">
          {items.slice(0, 6).map((i) => (
            <li key={i.k} className="flex items-center gap-3 text-[15px]">
              <span className="num w-[92px] shrink-0 text-sm text-muted">{fmtHM(i.start)}–{fmtHM(i.end)}</span>
              <span className="h-4 w-1 shrink-0 rounded-full" style={{ background: i.color }} />
              <span className={`min-w-0 flex-1 truncate ${i.meeting ? 'text-muted' : ''}`}>{i.title}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function MoneyAndDeadlines({ showMoney, showDeadlines }: { showMoney: boolean; showDeadlines: boolean }) {
  const txns = useTxns()
  const cats = useCategories()
  const budgets = useBudgets()
  const deadlines = useDeadlines()
  const month = dateKey().slice(0, 7)
  const rep = useMemo(() => monthReport(txns, cats, month), [txns, cats, month])
  const alerts = useMemo(() => budgetStatus(budgets, txns, cats, month).filter((b) => b.level !== 'ok'), [budgets, txns, cats, month])
  const today = dateKey()
  const soon = deadlines.filter((d) => deadlineState(d, today) !== 'ok').slice(0, 3)
  if (!showMoney && !showDeadlines) return null
  return (
    <div className={`grid gap-3 ${showMoney && showDeadlines ? 'grid-cols-2' : 'grid-cols-1'}`}>
      {showMoney && <Link to="/finanze" className="surface p-4">
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--color-finanze)' }}><Icon name="finanze" size={18} /> Spese del mese</div>
        <div className="display num mt-2 text-[26px] font-semibold leading-tight">{eur(rep.expenses)}</div>
        <div className="text-xs text-muted">{alerts.length ? `${alerts.length} budget in allerta` : rep.uncategorized ? `${eur(rep.uncategorized)} da smistare` : 'tutto in ordine'}</div>
      </Link>}
      {showDeadlines && <Link to="/vita" className="surface p-4">
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--color-vita)' }}><Icon name="vita" size={18} /> Scadenze</div>
        {soon.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {soon.map((d) => (
              <li key={d.id} className="flex justify-between gap-2"><span className="truncate">{d.title}</span><span className="num shrink-0 text-muted">{fmtDate(d.due + 'T12:00', { day: 'numeric', month: 'short' })}</span></li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 text-sm text-muted">Nessuna nelle prossime settimane</div>
        )}
      </Link>}
    </div>
  )
}

export default function Oggi() {
  const profile = useSetting('profile')
  const weights = useWeights()
  const points = useMemo(() => toPoints(weights), [weights])
  const ma = maAt(points, Date.now())
  const last = weights[weights.length - 1]
  const current = ma ?? last?.kg ?? null
  const b = current != null && profile.heightCm ? bmi(current, profile.heightCm) : null
  const cls = b != null ? bmiClass(b) : null
  const weighedToday = last && new Date(last.at).toDateString() === new Date().toDateString()
  const water = useWaterToday()
  const gym = useSetting('gym')
  const sessions = useSessions()
  const gymDone = weekCount(sessions.map((x) => x.date), dateKey())
  const relaxCfg = useSetting('relax')
  const relaxMin = minutesOn(useRelaxLogs(), dateKey())
  const shown = useShown()
  const rings = [
    { key: 'acqua', ring: { value: water.drunk, max: water.goal?.total ?? 1, color: '#5fb0ff' }, row: ['#5fb0ff', 'Acqua', `${fmtL(water.drunk)} / ${fmtL(water.goal?.total ?? 0)} L`, '/acqua'] },
    { key: 'allenamento', ring: { value: gymDone, max: gym.weeklyTarget, color: '#ffa94d' }, row: ['#ffa94d', 'Sport', `${gymDone} / ${gym.weeklyTarget} a settimana`, '/allenamento'] },
    { key: 'relax', ring: { value: relaxMin, max: relaxCfg.dailyGoalMin, color: '#b4a6ff' }, row: ['#b4a6ff', 'Relax', `${Math.round(relaxMin)} / ${relaxCfg.dailyGoalMin} min`, '/relax'] },
  ].filter((r) => shown(r.key))

  const me = currentProfile()
  const update = useUpdate()
  return (
    <Page title={greeting(profile.name)} subtitle={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })} accent="var(--color-ink)" action={<div className="flex items-center gap-2">{me && <Link to="/impostazioni" aria-label={`Account di ${me.name}`} className="rounded-full shadow-sm"><Avatar p={me} size={40} /></Link>}<Link to="/impostazioni" aria-label="Impostazioni" className="surface flex h-10 w-10 items-center justify-center rounded-full! text-ink"><Icon name="impostazioni" size={20} /></Link></div>} band={
      <div className="flex items-center gap-5">
        {rings.length > 0 && <Rings rings={rings.map((r) => r.ring)} />}
        <div className="min-w-0 flex-1 space-y-2">
          {rings.length === 0 && <div className="display text-[20px] font-semibold text-white">Buona giornata</div>}
          {rings.map((r) => r.row).map(([c, l, v, to]) => (
            <Link key={l} to={to} className="block">
              <div className="text-[13px] font-semibold" style={{ color: c }}>{l}</div>
              <div className="display num text-[18px] font-semibold leading-tight text-white">{v}</div>
            </Link>
          ))}
        </div>
      </div>
    }>
      {update && (
        <button onClick={() => openDownload(update)} className="surface flex w-full items-center justify-between gap-3 p-4 text-left">
          <span><span className="block text-[15px] font-semibold">Nuova versione {update.version}</span><span className="block text-[13px] text-muted">Tocca per scaricarla: i tuoi dati restano</span></span>
          <span className="shrink-0 rounded-full bg-solid px-3.5 py-2 text-[13.5px] font-semibold text-on-solid">Scarica</span>
        </button>
      )}
      {shown('nutrizione') && <MealsToday />}

      {shown('acqua') && <Card title="Acqua" right={<More to="/acqua" color="var(--color-acqua)">Dettagli</More>}>
        <WaterQuick compact />
      </Card>}

      {shown('todo') && <TodoToday />}
      {shown('allenamento') && <TrainingToday />}
      {shown('lavoro') && <WorkToday />}

      {shown('corpo') && <Card title="Peso" right={<More to="/corpo" color="var(--color-corpo)">{weighedToday ? 'Dettagli' : 'Pesati'}</More>}>
        {current == null ? (
          <Link to="/corpo" className="block rounded-[16px] bg-field px-3 py-4 text-center text-sm text-muted">Registra la prima pesata</Link>
        ) : (
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="display num text-[30px] font-semibold leading-tight">{fmtKg(current)}<span className="ml-1 text-sm font-normal text-muted">kg</span></div>
              <div className="text-sm text-muted">7 giorni {fmtSigned(change(points, 7))}</div>
            </div>
            {cls && b != null && (
              <span className="whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold text-white" style={{ background: cls.color }}>
                BMI {b.toLocaleString('it-IT', { maximumFractionDigits: 1 })} · {cls.label}
              </span>
            )}
          </div>
        )}
      </Card>}

      <MoneyAndDeadlines showMoney={shown('finanze')} showDeadlines={shown('vita')} />
    </Page>
  )
}
