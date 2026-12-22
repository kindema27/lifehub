// Small message at the bottom of the screen, optionally with "Annulla": deleting no longer asks
// "are you sure?", it happens at once and can be undone for a few seconds.
import { useEffect, useSyncExternalStore } from 'react'
import { db } from '../db'

interface ToastState { id: number; text: string; undo?: () => Promise<void> | void; ms: number }
let current: ToastState | null = null
let seq = 0
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const useToastState = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => current)

export function toast(text: string, opts: { undo?: () => Promise<void> | void; ms?: number } = {}) {
  current = { id: ++seq, text, undo: opts.undo, ms: opts.ms ?? (opts.undo ? 6000 : 3200) }
  emit()
}
const close = (id: number) => { if (current?.id === id) { current = null; emit() } }

/** Run a deletion (or any change) and offer to undo it: the rows are put back as they were.
 *  `rows`: which records may change, as [table, id]; `after` runs after the undo (e.g. reschedule reminders). */
export async function withUndo(text: string, rows: [string, string][], action: () => Promise<unknown>, after?: () => Promise<unknown> | void) {
  const byTable = new Map<string, string[]>()
  for (const [t, id] of rows) byTable.set(t, [...(byTable.get(t) ?? []), id])
  const before = await Promise.all([...byTable].map(async ([t, ids]) => [t, (await db.table(t).bulkGet(ids)).filter(Boolean)] as const))
  await action()
  toast(text, {
    undo: async () => {
      const now = Date.now()
      for (const [t, recs] of before) await db.table(t).bulkPut(recs.map((r) => ({ ...r, updatedAt: now })))
      await after?.()
    },
  })
}

export function ToastHost() {
  const t = useToastState()
  useEffect(() => {
    if (!t) return
    const h = window.setTimeout(() => close(t.id), t.ms)
    return () => clearTimeout(h)
  }, [t])
  if (!t) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 104px)' }}>
      <div key={t.id} role="status" aria-live="polite" className="toast-in toast-box pointer-events-auto flex max-w-md items-center gap-3 rounded-[18px] bg-[#1b1d33] py-3 pl-4 pr-2 text-[14px] text-white shadow-[0_14px_36px_-12px_rgba(0,0,0,.55)]">
        <span className="min-w-0 flex-1">{t.text}</span>
        {t.undo ? (
          <button className="shrink-0 rounded-full px-3 py-1.5 font-semibold text-[#8fe3d9] active:scale-95" onClick={async () => { const u = t.undo; close(t.id); await u?.(); toast('Ripristinato') }}>
            Annulla
          </button>
        ) : (
          <button className="shrink-0 px-2 text-white/60" onClick={() => close(t.id)} aria-label="Chiudi">✕</button>
        )}
      </div>
    </div>
  )
}
