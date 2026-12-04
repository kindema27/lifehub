// Settings card: what the Android widget shows (live preview) and how the notification buttons work.
import { useLiveQuery } from 'dexie-react-hooks'
import { widgetSnapshot } from '../native/widget'
import { Card } from '../ui'

const liters = (ml: number) => (ml / 1000).toLocaleString('it-IT', { maximumFractionDigits: 2 })

export function WidgetPreview() {
  const w = useLiveQuery(() => widgetSnapshot(), [])
  if (!w) return null
  const pct = Math.min(100, (w.water.ml / Math.max(1, w.water.goal)) * 100)
  const day = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })
  const pill = 'flex h-9 shrink-0 items-center rounded-full px-3.5 text-[14px] font-bold'
  return (
    <div className="mx-auto max-w-[330px] rounded-[26px] bg-white p-3.5 shadow-[0_10px_30px_-12px_rgba(16,24,40,.35)] ring-1 ring-line" aria-label="Anteprima del widget">
      <div className="text-xs text-muted">{day.charAt(0).toUpperCase() + day.slice(1)}</div>
      {w.show.water && <><div className="mt-1.5 flex items-center gap-2">
        <div className="flex-1">
          <div className="text-xs font-bold" style={{ color: '#2b7fd4' }}>Acqua</div>
          <div className="num text-[18px] font-bold">{liters(w.water.ml)} / {liters(w.water.goal)} L</div>
        </div>
        <span className={pill} style={{ background: '#2b7fd4', color: '#fff' }}>+{w.water.dose} ml</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-[#e6eef8]"><div className="h-full rounded" style={{ width: `${pct}%`, background: '#2b7fd4' }} /></div></>}
      {w.show.gym && <div className="mt-2.5 flex items-center gap-2">
        <div className="flex-1">
          <div className="text-xs font-bold" style={{ color: '#e07a12' }}>Sport</div>
          <div className="num text-[15px] font-bold">{w.gym.live ? 'In corso' : `${w.gym.week} di ${w.gym.target} questa settimana`}</div>
        </div>
        <span className={pill} style={{ background: '#e07a12', color: '#fff' }}>{w.gym.live ? 'Apri' : w.gym.today ? 'Fatto ✓' : `${w.gym.sport} fatta`}</span>
      </div>}
      {w.show.work && <div className="mt-2.5 flex items-center gap-2 truncate text-[13px]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: '#5b4fd1' }} /><span className="truncate">{w.work ? `${w.work.when}  ${w.work.title}` : 'Niente in programma'}</span></div>}
      {w.show.deadline && <div className="mt-1 flex items-center gap-2 text-[13px]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: '#b0508c' }} /><span className="truncate">{w.deadline ? `${w.deadline.when}  ${w.deadline.title}` : 'Nessuna scadenza vicina'}</span></div>}
      <div className="mt-2.5 grid grid-flow-col gap-1.5 gap-1.5 text-center text-[13px] font-bold">
        {[w.show.weight && 'Peso', w.show.breathe && 'Respira', '+ Altro'].filter(Boolean).map((x) => <span key={String(x)} className="rounded-full bg-field py-1.5">{x}</span>)}
      </div>
    </div>
  )
}

export default function WidgetCard() {
  return (
    <Card title="Widget e notifiche">
      <WidgetPreview />
      <ol className="mt-4 space-y-1.5 text-sm text-muted">
        <li><b className="text-ink">Aggiungere il widget:</b> tieni premuto su uno spazio vuoto della schermata Home → Widget → Life Hub, e trascinalo dove vuoi. Puoi allargarlo o stringerlo.</li>
        <li><b className="text-ink">Dal widget:</b> "+150 ml" e "Palestra fatta" segnano subito, senza aprire l'app. Peso, Respira e "+ Altro" aprono l'app nel punto giusto.</li>
        <li><b className="text-ink">Dalle notifiche:</b> il promemoria dell'acqua ha "Bevuto 150 ml" e "Tra 30 min"; quello delle scadenze ha "Fatto" e "Domani".</li>
      </ol>
      <p className="mt-2 text-xs text-muted">Quello che segni fuori dall'app viene salvato appena la riapri; il widget si aggiorna subito.</p>
    </Card>
  )
}
