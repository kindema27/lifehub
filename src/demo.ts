// Demo data for the prototype: lets you try every area without typing everything in.
import { db, newId } from './db'
import { DAY_MS } from './lib/calc'
import { setSetting } from './settings'
import { loadSamplePlan } from './nutrition/data'
import { ensureExercises, syncTrainingMinutes } from './gym/data'
import { ensureAccount, ensureFinanceSeed, recategorizePending, scheduleDeadlineReminders } from './finance/data'
import { addMonths } from './finance/logic'
import { dateKey } from './lib/calc'

type Seeder = () => Promise<void>
const extra: Seeder[] = []
/** Later phases register their own demo data here. */
export const registerDemo = (s: Seeder) => extra.push(s)

export async function seedDemo() {
  await setSetting('profile', { name: 'Ema', heightCm: 178, sex: 'M', birthDate: '1994-05-12' })
  const now = Date.now()
  if ((await db.weights.count()) === 0) {
    const rows = []
    for (let d = 44; d >= 0; d -= 2) {
      const kg = 86 - (44 - d) * 0.055 + Math.sin(d * 1.7) * 0.45
      rows.push({ id: newId(), at: new Date(now - d * DAY_MS).toISOString(), kg: Math.round(kg * 10) / 10, updatedAt: now })
    }
    await db.weights.bulkPut(rows)
  }
  if ((await db.waterLogs.count()) === 0) {
    const rows = []
    for (let d = 6; d >= 0; d--) {
      const n = d === 0 ? 5 : 12 + Math.round(Math.sin(d) * 4)
      for (let i = 0; i < n; i++) {
        const t = new Date(now - d * DAY_MS)
        t.setHours(9 + Math.floor((i * 13) / Math.max(n, 1)), (i * 17) % 60, 0, 0)
        if (t.getTime() > now) continue
        rows.push({ id: newId(), at: t.toISOString(), ml: 150, drink: 'acqua', coef: 1, updatedAt: now })
      }
    }
    await db.waterLogs.bulkPut(rows)
  }
  if ((await db.plans.count()) === 0) await loadSamplePlan()
  await seedGym(now)
  await seedWork(now)
  await seedFinance(now)
  await seedRelax(now)
  await seedTodos(now)
  for (const s of extra) await s()
}

declare global {
  interface Window {
    __seedDemo?: () => Promise<void>
  }
}
if (typeof window !== 'undefined') window.__seedDemo = seedDemo

const day = (offset: number) => dateKey(new Date(Date.now() + offset * DAY_MS))

async function seedGym(now: number) {
  await ensureExercises()
  if ((await db.templates.count()) > 0) return
  const ex = await db.exercises.toArray()
  const id = (n: string) => ex.find((e) => e.name === n)!.id
  const te = (n: string, sets: number, reps: string, kg: number | null) => ({ id: newId(), exerciseId: id(n), sets, reps, kg, restSec: 90 })
  const A = { id: newId(), name: 'Scheda A', order: 0, updatedAt: now, exercises: [te('Panca piana', 4, '8-10', 60), te('Lat machine', 3, '10', 50), te('Military press', 3, '8-10', 32.5), te('Curl con manubri', 3, '12', 12)] }
  const B = { id: newId(), name: 'Scheda B', order: 1, updatedAt: now, exercises: [te('Squat', 4, '8', 80), te('Stacco rumeno', 3, '10', 70), te('Leg press', 3, '12', 140), te('Calf raise', 3, '15', 60)] }
  await db.templates.bulkPut([A, B])
  const sessions = []
  let k = 0
  for (let d = 34; d >= 1; d--) {
    const wd = new Date(Date.now() - d * DAY_MS).getDay()
    if (![1, 3, 5].includes(wd)) continue
    const tpl = k % 2 === 0 ? A : B
    const step = Math.floor(k / 4)
    const date = day(-d)
    const start = new Date(date + 'T18:30:00')
    sessions.push({
      id: newId(), date, startAt: start.toISOString(), endAt: new Date(start.getTime() + 65 * 60000).toISOString(), templateId: tpl.id, source: 'app' as const, kind: tpl.name, durationMin: 65, updatedAt: now,
      sets: tpl.exercises.flatMap((e) => Array.from({ length: e.sets }, (_, i) => ({ id: newId(), exerciseId: e.exerciseId, reps: Number(e.reps.split('-').pop()) - (i === e.sets - 1 ? 1 : 0), kg: (e.kg ?? 0) + step * 2.5, done: true }))),
    })
    k++
  }
  sessions.push({ id: newId(), date: day(-2), startAt: new Date(day(-2) + 'T08:00:00').toISOString(), endAt: new Date(day(-2) + 'T08:35:00').toISOString(), source: 'watch' as const, kind: 'Corsa', durationMin: 35, sets: [], externalId: 'demo-run', updatedAt: now })
  await db.sessions.bulkPut(sessions)
  for (const s of sessions) await syncTrainingMinutes(s.date)
  await db.healthDays.put({ id: dateKey(), steps: 6240, sleepMin: 442, updatedAt: now })
}

async function seedWork(now: number) {
  if ((await db.tasks.count()) > 0) return
  const wd = (n: number) => {
    // n-th working day from today (0 = today)
    let d = dateKey()
    let k = 0
    while (k < n || [0, 6].includes(new Date(d + 'T12:00').getDay())) {
      d = dateKey(new Date(Date.parse(d + 'T12:00') + DAY_MS))
      if (![0, 6].includes(new Date(d + 'T12:00').getDay())) k++
    }
    return d
  }
  let seq = 0
  const t = (title: string, estimateH: number, due: string | null, priority: 1 | 2 | 3, tag: string, extra = {}) =>
    ({ id: newId(), title, estimateH, doneH: 0, due, priority, tag, done: false, subtasks: [], createdAt: now - 3 * DAY_MS + seq++ * 60_000, updatedAt: now, ...extra })
  await db.tasks.bulkPut([
    t('Preparare la demo del modulo questionari', 6, wd(1), 1, 'Cliente A', { doneH: 2, subtasks: [{ id: newId(), title: 'Dati di test', done: true }, { id: newId(), title: 'Script della demo', done: false }, { id: newId(), title: 'Prova generale', done: false }] }),
    t('Correggere la regola sul punteggio', 3, wd(1), 1, 'Cliente A'),
    t('Aggiornare il documento di rilascio', 2, wd(3), 2, 'Cliente B'),
    t('Revisione update set prima del rilascio', 8, wd(4), 1, 'Cliente B'),
    t('Rispondere alle mail del team', 1, null, 3, 'Interno'),
    t('Analisi nuova dashboard', 12, wd(6), 2, 'Cliente A'),
    t('Studiare la nuova versione della piattaforma', 4, null, 3, 'Formazione'),
    t('Stima per il nuovo modulo', 2, dateKey(new Date(Date.now() - DAY_MS)), 2, 'Cliente B'),
    t('Rilascio in test', 3, wd(-0), 1, 'Cliente A', { done: true, doneAt: new Date(now - DAY_MS).toISOString(), doneH: 3 }),
  ])
  const mon = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dateKey(d) })()
  await db.meetings.bulkPut([
    { id: newId(), title: 'Stand-up', date: mon, start: '09:30', minutes: 30, weekly: true, updatedAt: now },
    { id: newId(), title: 'Stand-up', date: dateKey(new Date(Date.parse(mon + 'T12:00') + 2 * DAY_MS)), start: '09:30', minutes: 30, weekly: true, updatedAt: now },
    { id: newId(), title: 'Allineamento cliente', date: dateKey(new Date(Date.parse(mon + 'T12:00') + 3 * DAY_MS)), start: '15:00', minutes: 60, weekly: true, updatedAt: now },
    { id: newId(), title: 'Review sprint', date: wd(1), start: '11:00', minutes: 90, weekly: false, updatedAt: now },
  ])
  await db.workLogs.bulkPut([
    { id: newId(), date: dateKey(new Date(now - DAY_MS)), text: 'Analisi requisiti e stima del modulo questionari', tag: 'Cliente A', updatedAt: now },
    { id: newId(), date: dateKey(new Date(now - DAY_MS)), text: 'Supporto al test di integrazione', tag: 'Cliente B', updatedAt: now },
  ])
}

async function seedFinance(now: number) {
  await ensureFinanceSeed()
  if ((await db.txns.count()) > 0) return
  const acc = await ensureAccount('Intesa Sanpaolo')
  const rows: { date: string; amount: number; description: string }[] = []
  const today = new Date()
  for (let m = 3; m >= 0; m--) {
    const base = addMonths(dateKey(new Date(today.getFullYear(), today.getMonth(), 1)), -m)
    const at = (d: number) => base.slice(0, 8) + String(d).padStart(2, '0')
    rows.push({ date: at(1), amount: -750, description: 'Bonifico Affitto appartamento' })
    rows.push({ date: at(3), amount: -10.99, description: 'Pagamento carta SPOTIFY' })
    rows.push({ date: at(5), amount: -39, description: 'Addebito SDD PALESTRA MCFIT' })
    rows.push({ date: at(15), amount: -12.99, description: 'Pagamento carta NETFLIX.COM' })
    rows.push({ date: at(18), amount: -29.9, description: 'Addebito SDD FASTWEB SPA' })
    rows.push({ date: at(27), amount: 2150, description: 'Bonifico in entrata STIPENDIO' })
    for (const d of [4, 11, 18, 25]) rows.push({ date: at(d), amount: -(52 + ((d * 7 + m * 3) % 30)), description: 'Pagamento carta ESSELUNGA MILANO' })
    for (const d of [6, 13, 20]) rows.push({ date: at(d), amount: -(3 + (d % 4)), description: 'Pagamento carta BAR CENTRALE' })
    rows.push({ date: at(9), amount: -55, description: 'Pagamento carta ENI STATION' })
    rows.push({ date: at(22), amount: -34.5, description: 'Pagamento carta TRATTORIA DA GINO' })
    if (m % 2 === 0) rows.push({ date: at(12), amount: -86.4, description: 'Addebito SDD ENEL ENERGIA' })
  }
  const todayKey = dateKey()
  const list = rows.filter((r) => r.date <= todayKey)
  await db.txns.bulkPut(list.map((r, i) => ({ id: newId(), accountId: acc.id, ...r, categoryId: null, categorizedBy: null, source: 'file' as const, hash: `demo-${i}`, updatedAt: now })))
  await recategorizePending()
  await db.budgets.bulkPut([
    { id: 'alimentari', categoryId: 'alimentari', monthly: 300, updatedAt: now },
    { id: 'ristoranti', categoryId: 'ristoranti', monthly: 120, updatedAt: now },
  ])
  if ((await db.deadlines.count()) === 0) {
    await db.deadlines.bulkPut([
      { id: newId(), title: 'Bollo auto', kind: 'auto', due: day(9), repeatMonths: 12, remindDays: 14, amount: 210, updatedAt: now },
      { id: newId(), title: 'Assicurazione auto', kind: 'auto', due: day(41), repeatMonths: 12, remindDays: 21, amount: 480, updatedAt: now },
      { id: newId(), title: 'Revisione auto', kind: 'auto', due: day(160), repeatMonths: 24, remindDays: 30, updatedAt: now },
      { id: newId(), title: 'Carta d’identità', kind: 'documenti', due: day(400), repeatMonths: null, remindDays: 60, updatedAt: now },
    ])
    await scheduleDeadlineReminders()
  }
}

async function seedRelax(now: number) {
  if ((await db.relaxLogs.count()) > 0) return
  const rows = [
    { d: -4, kind: 'breath-rilassante', minutes: 2, pathDay: 1 },
    { d: -3, kind: 'breath-rilassante', minutes: 3, pathDay: 2 },
    { d: -2, kind: 'breath-quadrato', minutes: 3, pathDay: 3 },
    { d: -2, kind: 'koi', minutes: 2 },
    { d: -1, kind: 'breath-sospiro', minutes: 2, pathDay: 4 },
    { d: 0, kind: 'lanterne', minutes: 3 },
  ]
  await db.relaxLogs.bulkPut(rows.map((r) => ({ id: newId(), date: day(r.d), at: new Date(now + r.d * DAY_MS).toISOString(), kind: r.kind, minutes: r.minutes, pathDay: r.pathDay, updatedAt: now })))
  await setSetting('recipes', { favorites: ['porridge-con-mela-e-cannella', 'farro-con-ceci-e-rosmarino', 'salmone-al-cartoccio-con-pomodorini', 'vellutata-di-zucca'] })
}

async function seedTodos(now: number) {
  if ((await db.todos.count()) > 0) return
  const rows: [string, number | null, boolean?][] = [
    ['Ritirare il pacco in posta', -1],
    ['Comprare il regalo per Giulia', 0],
    ['Chiamare il meccanico', 0],
    ['Prenotare il dentista', 0, true],
    ['Lavatrice dei colorati', 1],
    ['Cena da mamma', 3],
    ['Rinnovare abbonamento palestra', 6],
    ['Sistemare le foto delle vacanze', null],
    ['Leggere "Il nome della rosa"', null],
  ]
  await db.todos.bulkPut(rows.map(([title, d, done], i) => ({
    id: newId(), title, date: d == null ? null : day(d), done: !!done, doneAt: done ? new Date(now).toISOString() : null, createdAt: now - 1000 * (rows.length - i), updatedAt: now,
  })))
}
