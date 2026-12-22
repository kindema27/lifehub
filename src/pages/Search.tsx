// Full-screen search over every section; tap a result to open it.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon, type IconName } from '../areas'
import { useBackClose } from '../lib/back'
import { searchAll, type Hit } from '../search'
import { useSetting } from '../settings'

const ICON: Record<string, [IconName, string]> = {
  todo: ['todo', 'var(--color-todo)'], finanze: ['finanze', 'var(--color-finanze)'], ricette: ['ricette', '#c2742f'],
  allenamento: ['palestra', 'var(--color-allenamento)'], lavoro: ['lavoro', 'var(--color-lavoro)'], vita: ['vita', 'var(--color-vita)'],
}

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState<{ group: string; hits: Hit[]; total?: number }[]>([])
  const hidden = useSetting('sections').hidden
  const nav = useNavigate()
  useBackClose(true, onClose)
  useEffect(() => {
    const h = setTimeout(() => void searchAll(q, hidden).then(setRes), 160)
    return () => clearTimeout(h)
  }, [q, hidden])
  return (
    <div className="sheet-bg fixed inset-0 z-[65] flex flex-col bg-[#f1f0f6]" role="dialog" aria-label="Cerca">
      <div className="flex items-center gap-2 px-4 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca in tutta l'app" aria-label="Cerca in tutta l'app"
          className="h-12 min-w-0 flex-1 rounded-full bg-card px-5 text-[16px] shadow-sm outline-none ring-1 ring-line" />
        <button onClick={onClose} className="px-2 text-[15px] font-semibold text-muted">Chiudi</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-12">
        {q.trim().length < 2 ? (
          <p className="px-2 pt-4 text-sm text-muted">Movimenti, ricette, esercizi e schede, attività e impegni di lavoro, cose da fare, scadenze. Per esempio "esselunga", "pollo", "panca", "bollo".</p>
        ) : !res.length ? (
          <p className="px-2 pt-4 text-sm text-muted">Niente per "{q.trim()}".</p>
        ) : res.map((g) => (
          <section key={g.group} className="mb-4">
            <h2 className="mb-1.5 px-2 text-xs font-semibold text-muted">{g.group}{g.total && g.total > g.hits.length ? ` · ${g.hits.length} di ${g.total}` : ''}</h2>
            <ul className="surface divide-y divide-line overflow-hidden">
              {g.hits.map((h, i) => {
                const [icon, color] = ICON[h.area] ?? ['oggi', 'var(--color-ink)']
                return (
                  <li key={i}>
                    <button onClick={() => { onClose(); nav(h.to) }} className="flex w-full items-center gap-3 px-3 py-2.5 text-left active:bg-field">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] text-on-accent" style={{ background: color }}><Icon name={icon} size={18} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">{h.title}</span>
                        <span className="block truncate text-[12.5px] text-muted">{h.sub}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
