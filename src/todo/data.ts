import { useLiveQuery } from 'dexie-react-hooks'
import { alive, db, newId, softDelete } from '../db'
import type { Todo } from './types'

export const useTodos = () => useLiveQuery(async () => alive(await db.todos.toArray()), []) ?? []

export async function addTodo(title: string, date: string | null) {
  const t: Todo = { id: newId(), title: title.trim(), date, done: false, createdAt: Date.now(), updatedAt: Date.now() }
  if (!t.title) return
  await db.todos.put(t)
  return t.id
}

export async function toggleTodo(t: Todo) {
  await db.todos.put({ ...t, done: !t.done, doneAt: t.done ? null : new Date().toISOString(), updatedAt: Date.now() })
}

export async function updateTodo(id: string, patch: Partial<Pick<Todo, 'title' | 'date'>>) {
  const t = await db.todos.get(id)
  if (t) await db.todos.put({ ...t, ...patch, updatedAt: Date.now() })
}

export const deleteTodo = (id: string) => softDelete(db.todos, id)

export async function clearDone() {
  const done = alive(await db.todos.toArray()).filter((t) => t.done)
  for (const t of done) await softDelete(db.todos, t.id)
}
