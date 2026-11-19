import { Link } from 'react-router-dom'
import { useMemo, type ReactNode } from 'react'
import { toPoints, useWaterToday, useWeights } from '../data'
import { bmi, bmiClass, change, dateKey, maAt } from '../lib/calc'
import { useSetting } from '../settings'
import { Icon } from '../areas'
import { Card, fmtDate, fmtKg, fmtL, fmtSigned } from '../ui'
import { WaterQuick } from './Acqua'
import { useTodayMeals } from '../nutrition/data'
import { mealLabel } from '../nutrition/types'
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
  if (!data) return null
  const order = ['colazione', 'spuntino', 'pranzo', 'merenda', 'cena']
  const slots = [...data.slots].sort((a, b) => order.indexOf(a.meal) - order.indexOf(b.meal))
  const C = 'var(--color-nutrizione)'
  return (
    <Card title="Pasti di oggi" right={<More to="/nutrizione/oggi" color={C}>{data.plan ? 'Cambia' : 'Imposta'}</More>}>
      {!data.plan ? (
        <Link to="/nutrizione" className="block rounded-[12px] bg-paper px-3 py-4 text-center text-sm text-muted">Inserisci il piano nutrizionale</Link>
      ) : slots.length === 0 ? (
        <Link to="/nutrizione/oggi" className="block rounded-[12px] bg-paper px-3 py-4 text-center text-sm text-muted">Crea il menu della settimana</Link>
      ) : (
        <ul className="space-y-2">
          {slots.map((s) => (
            <li key={s.meal} className="grid grid-cols-[84px_1fr] gap-2 text-[15px]">
              <span className="text-sm font-semibold" style={{ color: C }}>{mealLabel(s.meal)}</span>
              <span>{summary(optionById(data.plan, s.optionId), s.picks)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function TrainingToday() {
  const sessions = useSessions()
  const templates = useTemplates()
  const gym = useSetting('gym')
  const today = dateKey()
  const C = 'var(--color-allenamento)'
  const done = sessions.filter((s) => s.date === today)
  const n = weekCount(sessions.map((s) => s.date), today)
  const lastApp = sessions.find((s) => s.source === 'app' && s.templateId)
  const nextTpl = templates.length ? templates[(templates.findIndex((t) => t.id === lastApp?.templateId) + 1) % templates.length] : null
  return (
    <Card title="Allenamento" right={<More to="/allenamento" color={C}>Apri</More>}>
      <div className="flex items-center justify-between gap-3">
        <div>
          {done.length ? (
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
            <span key={i} className="h-3 w-3 rounded-full" style={{ background: i < n ? '#d9780f' : '#e3e8ef' }} />
          ))}
        </div>
      </div>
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

function MoneyAndDeadlines() {
  const txns = useTxns()
  const cats = useCategories()
  const budgets = useBudgets()
  const deadlines = useDeadlines()
  const month = dateKey().slice(0, 7)
  const rep = useMemo(() => monthReport(txns, cats, month), [txns, cats, month])
  const alerts = useMemo(() => budgetStatus(budgets, txns, cats, month).filter((b) => b.level !== 'ok'), [budgets, txns, cats, month])
  const today = dateKey()
  const soon = deadlines.filter((d) => deadlineState(d, today) !== 'ok').slice(0, 3)
  return (
    <div className="grid grid-cols-2 gap-3">
      <Link to="/finanze" className="rounded-[20px] bg-card p-4 shadow-[0_1px_2px_rgba(24,34,47,0.06)] ring-1 ring-line/70">
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--color-finanze)' }}><Icon name="finanze" size={18} /> Spese del mese</div>
        <div className="display num mt-2 text-[26px] font-semibold leading-tight">{eur(rep.expenses)}</div>
        <div className="text-xs text-muted">{alerts.length ? `${alerts.length} budget in allerta` : rep.uncategorized ? `${eur(rep.uncategorized)} da smistare` : 'tutto in ordine'}</div>
      </Link>
      <Link to="/vita" className="rounded-[20px] bg-card p-4 shadow-[0_1px_2px_rgba(24,34,47,0.06)] ring-1 ring-line/70">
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
      </Link>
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
  const plan = usePlan()
  const openTasks = new Set(plan.blocks.filter((b) => b.date === dateKey()).map((b) => b.taskId)).size
  const pct = water.goal ? Math.round((water.drunk / water.goal.total) * 100) : 0

  return (
    <Page2 name={profile.name} band={
      <div className="grid grid-cols-3 gap-2">
        {[
          [`${fmtL(water.drunk)} L`, `acqua · ${pct}%`],
          [current != null ? `${fmtKg(current)}` : '—', 'kg, media 7 giorni'],
          [String(openTasks), openTasks === 1 ? 'attività oggi' : 'attività oggi'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-[14px] bg-white/10 px-3 py-2.5">
            <div className="display num text-[22px] font-bold leading-tight">{v}</div>
            <div className="text-xs text-white/70">{l}</div>
          </div>
        ))}
      </div>
    }>
      <MealsToday />

      <Card title="Acqua" right={<More to="/acqua" color="var(--color-acqua)">Dettagli</More>}>
        <WaterQuick compact />
      </Card>

      <TrainingToday />
      <WorkToday />

      <Card title="Peso" right={<More to="/corpo" color="var(--color-corpo)">{weighedToday ? 'Dettagli' : 'Pesati'}</More>}>
        {current == null ? (
          <Link to="/corpo" className="block rounded-[12px] bg-paper px-3 py-4 text-center text-sm text-muted">Registra la prima pesata</Link>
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
      </Card>

      <MoneyAndDeadlines />
    </Page2>
  )
}

/** Home header: dark band with the date, greeting and the day at a glance. */
function Page2({ name, band, children }: { name: string; band: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="text-white" style={{ background: 'var(--color-ink)', paddingTop: 'calc(env(safe-area-inset-top) + 18px)' }}>
        <div className="mx-auto max-w-xl px-5 pb-10">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-[15px] text-white/70 first-letter:uppercase">{fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>
              <h1 className="display mt-0.5 text-[34px] font-bold leading-[1.05]">{greeting(name)}</h1>
            </div>
            <Link to="/impostazioni" aria-label="Impostazioni" className="mt-1 rounded-full bg-white/10 p-2 text-white"><Icon name="impostazioni" size={20} /></Link>
          </div>
          <div className="mt-4">{band}</div>
        </div>
      </header>
      <div className="relative -mt-6 rounded-t-[28px] bg-paper">
        <div className="mx-auto max-w-xl space-y-4 px-4 pb-32 pt-5">{children}</div>
      </div>
    </div>
  )
}
