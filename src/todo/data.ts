import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId, softDelete } from '../db'
import type { Todo } from './types'

export const useTodos = () => useLiveQuery(async () => alive(await db.todos.toArray()), []) ?? []

export async function addTodo(title: string, date: string | null, extra: { time?: string | null; tag?: string | null } = {}) {
  const t: Todo = { id: newId(), title: title.trim(), date, done: false, createdAt: Date.now(), updatedAt: Date.now(), time: extra.time ?? null, tag: extra.tag ?? null }
  if (!t.title) return
  await db.todos.put(t)
  return t.id
}

export async function toggleTodo(t: Todo) {
  await db.todos.put({ ...t, done: !t.done, doneAt: t.done ? null : new Date().toISOString(), updatedAt: Date.now() })
}

export async function updateTodo(id: string, patch: Partial<Pick<Todo, 'title' | 'date' | 'time' | 'tag'>>) {
  const t = await db.todos.get(id)
  if (t) await db.todos.put({ ...t, ...patch, updatedAt: Date.now() })
}

export const deleteTodo = (id: string) => softDelete(db.todos, id)

export async function clearDone() {
  const done = alive(await db.todos.toArray()).filter((t) => t.done)
  for (const t of done) await softDelete(db.todos, t.id)
}

// ------------------------------------------------------------ reminders at the time written in the to-do

const BASE_ID = 5400
const MAX = 30
let webTimers: number[] = []

export async function refreshTodoReminders(now = Date.now()) {
  const [{ getSetting }, { isShown }, { isNative }, { LifeHub }] = await Promise.all([import('../settings'), import('../sections'), import('../lib/notify'), import('../native/plugin')])
  const sections = await getSetting('sections')
  webTimers.forEach((t) => clearTimeout(t))
  webTimers = []
  const items = isShown(sections.hidden, 'todo')
    ? alive(await db.todos.toArray())
      .filter((t) => !t.done && t.date && t.time)
      .map((t) => ({ t, at: new Date(`${t.date}T${t.time}`).getTime() }))
      .filter((x) => x.at > now)
      .sort((a, b) => a.at - b.at)
      .slice(0, MAX)
      .map((x, i) => ({ id: BASE_ID + i, at: x.at, title: x.t.title, body: `Da fare alle ${x.t.time}${x.t.tag ? ` · #${x.t.tag}` : ''}` }))
    : []
  if (isNative()) {
    await LifeHub.schedule({ group: 'todos', items: items.map((i) => ({ ...i, type: 'plain' as const, route: 'todo' })) }).catch(() => undefined)
    return items
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted')
    for (const i of items) {
      const delay = i.at - Date.now()
      if (delay > 0 && delay < 2 ** 31 - 1) webTimers.push(window.setTimeout(() => new Notification(i.title, { body: i.body }), delay))
    }
  return items
}
