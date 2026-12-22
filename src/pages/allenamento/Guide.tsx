// "Come si fa": popup with the animation and the steps of a gym exercise, openable from anywhere.
import { useSyncExternalStore, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { artCredit, ExerciseArt, hasArt } from '../../anim/art'
import { guideFor } from '../../gym/guide'
import { useBackClose } from '../../lib/back'

const C = 'var(--color-allenamento)'
const DEEP = 'var(--deep-text, #9a4a06)'

let open: { name: string; notes?: string } | null = null
const subs = new Set<() => void>()
export function showGuide(name: string, notes?: string) {
  open = { name, notes }
  subs.forEach((f) => f())
}
const close = () => { open = null; subs.forEach((f) => f()) }

/** Small still picture of the exercise (lists). */
export function GuideThumb({ name, size = 56 }: { name: string; size?: number }) {
  const g = guideFor(name)
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-card" style={{ width: size, height: size }}>
      {g && hasArt(g.key) ? <ExerciseArt k={g.key} size={size - 4} still={0} /> : <span className="text-xs text-muted">—</span>}
    </span>
  )
}

/** Exercise name that opens the guide. */
export function GuideLink({ name, children, className = '' }: { name: string; children?: ReactNode; className?: string }) {
  const has = !!guideFor(name)
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); showGuide(name) }} className={`text-left underline-offset-4 ${has ? 'decoration-dotted hover:underline' : ''} ${className}`}>
      {children ?? name}
      {has && <span aria-hidden className="ml-1 inline-flex h-4 w-4 translate-y-[-1px] items-center justify-center rounded-full align-middle text-[10px] font-bold" style={{ background: 'rgb(224 122 18 / .14)', color: DEEP }}>i</span>}
    </button>
  )
}

export function GuideHost() {
  const cur = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => open)
  if (!cur) return null
  return <GuideSheet name={cur.name} notes={cur.notes} />
}

function GuideSheet({ name, notes }: { name: string; notes?: string }) {
  useBackClose(true, close)
  const g = guideFor(name)
  const art = g && hasArt(g.key) ? g.key : null
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b0c18]/45 sm:items-center" onClick={close} role="dialog" aria-label={`Come si fa: ${name}`}>
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[30px] bg-card sm:rounded-[30px]" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 18px)' }}>
        <div className="relative px-5 pt-3">
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-line sm:hidden" />
          <button onClick={close} className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-field text-lg" aria-label="Chiudi">✕</button>
          <div className="pr-12 text-xs font-semibold" style={{ color: DEEP }}>{g ? `${g.muscle} · ${g.equipment}` : 'Esercizio'}</div>
          <h2 className="display pr-12 text-[24px] font-bold leading-tight">{g?.name ?? name}</h2>
        </div>
        {art ? (
          <div className="mx-5 mt-3 rounded-[24px] bg-card p-3 ring-1 ring-line">
            <ExerciseArt k={art} size="100%" className="mx-auto aspect-square max-w-[300px]" label={`Come si fa: ${g!.name}`} />
            <p className="mt-1 text-center text-[10.5px] text-muted">{artCredit(art)}</p>
          </div>
        ) : (
          <p className="mx-5 mt-3 rounded-[18px] bg-field p-4 text-[14px] text-muted">Per questo esercizio non c’è un disegno: è uno dei tuoi.</p>
        )}
        {g && (
          <div className="px-5 pt-4">
            <h3 className="text-[15px] font-semibold">Come si fa</h3>
            <ol className="mt-2 space-y-2">
              {g.how.map((s, i) => (
                <li key={i} className="flex gap-3 text-[15px] leading-snug">
                  <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-bold text-on-accent" style={{ background: C }}>{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <div className="mt-4 rounded-[16px] p-3 text-[14px]" style={{ background: 'rgb(224 122 18 / .1)' }}>
              <span className="font-semibold" style={{ color: DEEP }}>Attenzione: </span>{g.tip}
            </div>
          </div>
        )}
        {notes && <p className="px-5 pt-3 text-[14px] text-muted">Le tue note: {notes}</p>}
      </div>
    </div>,
    document.body,
  )
}
