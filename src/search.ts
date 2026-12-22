// One search over everything: movements, recipes, exercises, work tasks and meetings, to-dos, deadlines, diary.
import { alive, db } from './db'
import { builtinRecipes } from './recipes/catalog'
import { isShown } from './sections'

export interface Hit { kind: string; area: string; title: string; sub: string; to: string; sort: string }

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const eur = (n: number) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })
const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })

/** Every word must appear (in any order, accents ignored). */
export const matches = (q: string, ...fields: (string | undefined | null)[]) => {
  const words = norm(q).split(/\s+/).filter(Boolean)
  const hay = norm(fields.filter(Boolean).join(' '))
  return words.length > 0 && words.every((w) => hay.includes(w))
}

export async function searchAll(q: string, hidden: string[], limit = 8): Promise<{ group: string; hits: Hit[] }[]> {
  if (norm(q).trim().length < 2) return []
  const shown = (a: string) => isShown(hidden, a)
  const [txns, cats, todos, tasks, meetings, deadlines, logs, exercises, mine, templates] = await Promise.all([
    db.txns.toArray(), db.categories.toArray(), db.todos.toArray(), db.tasks.toArray(), db.meetings.toArray(), db.deadlines.toArray(),
    db.workLogs.toArray(), db.exercises.toArray(), db.myRecipes.toArray(), db.templates.toArray(),
  ])
  const catName = new Map(alive(cats).map((c) => [c.id, c.name]))
  const groups: { group: string; area: string; hits: Hit[] }[] = [
    { group: 'Da fare', area: 'todo', hits: alive(todos).filter((t) => matches(q, t.title, t.tag)).map((t) => ({ kind: 'todo', area: 'todo', title: t.title, sub: [t.done ? 'fatta' : t.date ? day(t.date) : 'quando capita', t.time, t.tag && `#${t.tag}`].filter(Boolean).join(' · '), to: '/todo', sort: t.date ?? '' })) },
    { group: 'Movimenti', area: 'finanze', hits: alive(txns).filter((t) => matches(q, t.description, t.counterparty, t.note, catName.get(t.categoryId ?? ''))).sort((a, b) => b.date.localeCompare(a.date)).map((t) => ({ kind: 'txn', area: 'finanze', title: t.description, sub: `${day(t.date)} · ${eur(t.amount)}${t.categoryId ? ` · ${catName.get(t.categoryId) ?? ''}` : ''}`, to: '/finanze/movimenti', sort: t.date })) },
    { group: 'Ricette', area: 'ricette', hits: [...alive(mine).map((r) => ({ ...r, own: true })), ...builtinRecipes().map((r) => ({ ...r, own: false }))].filter((r) => matches(q, r.title, ...(r.ingredients ?? []).map((i) => i.food))).map((r) => ({ kind: 'recipe', area: 'ricette', title: r.title, sub: `${r.minutes} min${r.own ? ' · tua' : ''}`, to: `/ricette/r/${r.id}`, sort: r.title })) },
    { group: 'Esercizi e schede', area: 'allenamento', hits: [
      ...alive(templates).filter((t) => matches(q, t.name)).map((t) => ({ kind: 'template', area: 'allenamento', title: t.name, sub: `scheda · ${t.exercises.length} esercizi`, to: '/allenamento/schede', sort: 'a' })),
      ...alive(exercises).filter((e) => matches(q, e.name, e.muscle, e.equipment)).map((e) => ({ kind: 'exercise', area: 'allenamento', title: e.name, sub: e.muscle, to: '/allenamento/esercizi', sort: e.name })),
    ] },
    { group: 'Lavoro', area: 'lavoro', hits: [
      ...alive(tasks).filter((t) => matches(q, t.title, t.tag)).map((t) => ({ kind: 'task', area: 'lavoro', title: t.title, sub: [t.done ? 'chiusa' : t.due ? `scade ${day(t.due)}` : 'attività', t.tag].filter(Boolean).join(' · '), to: '/lavoro/attivita', sort: t.due ?? '' })),
      ...alive(meetings).filter((m) => matches(q, m.title, m.tag)).map((m) => ({ kind: 'meeting', area: 'lavoro', title: m.title, sub: `${m.weekly ? 'ogni settimana' : day(m.date)} · ${m.start}`, to: '/lavoro/calendario', sort: m.date })),
      ...alive(logs).filter((l) => matches(q, l.text, l.tag)).map((l) => ({ kind: 'log', area: 'lavoro', title: l.text, sub: `diario · ${day(l.date)}${l.tag ? ` · ${l.tag}` : ''}`, to: '/lavoro/diario', sort: l.date })),
    ] },
    { group: 'Scadenze', area: 'vita', hits: alive(deadlines).filter((d) => matches(q, d.title, d.kind)).map((d) => ({ kind: 'deadline', area: 'vita', title: d.title, sub: `${d.done ? 'fatta' : 'scade'} ${day(d.due)}`, to: '/vita', sort: d.due })) },
  ]
  return groups.filter((g) => shown(g.area) && g.hits.length).map((g) => ({ group: g.group, hits: g.hits.slice(0, limit), total: g.hits.length })) as { group: string; hits: Hit[] }[]
}
