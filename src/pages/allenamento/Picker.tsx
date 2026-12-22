// Search and add exercises, in the card editor and in the session: several in a row,
// with "create" for a new exercise right there (no need to go to the Esercizi tab).
import { useState } from 'react'
import { saveExercise, useExercises } from '../../gym/data'
import { useBackClose } from '../../lib/back'
import { Empty } from '../../ui'
import { GHEX } from './Allenamento'
import { GuideThumb, showGuide } from './Guide'

const norm = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim()

export function ExercisePicker({ taken, onPick, onClose, title = 'Aggiungi esercizi' }: {
  taken: string[]
  onPick: (exerciseId: string) => Promise<unknown> | void
  onClose: () => void
  title?: string
}) {
  const exercises = useExercises()
  const [q, setQ] = useState('')
  const [added, setAdded] = useState<string[]>([])
  const [muscle, setMuscle] = useState('Altro')
  useBackClose(true, onClose)
  const has = (id: string) => taken.includes(id) || added.includes(id)
  const words = norm(q).split(/\s+/).filter(Boolean)
  const list = exercises.filter((e) => words.every((w) => norm(`${e.name} ${e.muscle} ${e.equipment ?? ''}`).includes(w)))
  const groups = [...new Set(list.map((e) => e.muscle))]
  const muscles = [...new Set([...exercises.map((e) => e.muscle), 'Altro'])]
  const exact = exercises.some((e) => norm(e.name) === norm(q))
  const pick = async (id: string) => {
    if (has(id)) return
    await onPick(id)
    setAdded((a) => [...a, id])
    setQ('')
  }
  const create = async () => {
    const name = q.trim().charAt(0).toUpperCase() + q.trim().slice(1)
    const id = await saveExercise({ name, muscle, kind: muscle === 'Cardio' ? 'cardio' : 'pesi' })
    await pick(id)
  }
  const CREATE = q.trim() && !exact && (
    <div className="surface mb-3 p-4">
      <div className="font-semibold">Nuovo esercizio: “{q.trim()}”</div>
      <div className="mt-1 text-sm text-muted">Scegli il gruppo muscolare, poi aggiungilo. Lo ritrovi anche nelle altre schede.</div>
      <div className="no-scrollbar -mx-1 mt-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {muscles.map((m) => (
          <button key={m} onClick={() => setMuscle(m)} className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold"
            style={muscle === m ? { background: GHEX, color: 'var(--on-accent)' } : { background: 'var(--color-field)' }}>{m}</button>
        ))}
      </div>
      <button onClick={create} className="mt-3 w-full rounded-full py-2.5 font-semibold text-on-accent" style={{ background: GHEX }}>Crea e aggiungi</button>
    </div>
  )
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f6eee9] sheet-bg" role="dialog" aria-label={title}>
      <div className="px-4 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)' }}>
        <div className="mb-2 flex items-center justify-between">
          <div className="display text-[20px] font-semibold">{title}</div>
          <button onClick={onClose} className="rounded-full px-4 py-2 text-[15px] font-semibold text-on-accent" style={{ background: GHEX }}>
            {added.length ? `Fatto · ${added.length}` : 'Chiudi'}
          </button>
        </div>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca: panca, squat, dorsali…" aria-label="Cerca un esercizio"
          className="h-11 w-full rounded-full bg-card px-4 text-[16px] shadow-sm outline-none ring-1 ring-line" />
      </div>
      <div className="flex-1 overflow-y-auto px-4 pb-10">
        {!list.length && CREATE}
        {groups.map((g) => (
          <div key={g} className="mb-3">
            <div className="mb-1 px-1 text-xs font-semibold text-muted">{g}</div>
            <div className="surface divide-y divide-line overflow-hidden">
              {list.filter((e) => e.muscle === g).map((e) => (
                <div key={e.id} className="flex w-full items-center gap-2 px-2 py-1.5">
                  <button onClick={() => showGuide(e.name, e.notes)} aria-label={`Come si fa: ${e.name}`} className="rounded-[12px]"><GuideThumb name={e.name} size={44} /></button>
                  <button onClick={() => pick(e.id)} disabled={has(e.id)} className="flex min-w-0 flex-1 items-center justify-between gap-2 py-1.5 pr-2 text-left active:opacity-70">
                    <span className="truncate text-[15px]">{e.name}</span>
                    <span className="shrink-0 text-sm font-semibold" style={{ color: has(e.id) ? 'var(--color-muted)' : GHEX }}>
                      {added.includes(e.id) ? '✓ aggiunto' : taken.includes(e.id) ? 'già presente' : '+ Aggiungi'}
                    </span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        ))}
        {list.length > 0 && CREATE}
        {!list.length && !q.trim() && <Empty>Nessun esercizio. Scrivi il nome per crearne uno.</Empty>}
      </div>
    </div>
  )
}
