import { useRef, useState } from 'react'
import { loadSamplePlan, newPlan, savePlan } from '../../nutrition/data'
import { textFromImage, textFromPdf } from '../../nutrition/extract'
import { parsePlanText, type ParsedPlan } from '../../nutrition/parse'
import { mealLabel } from '../../nutrition/types'
import { getSetting, setSetting } from '../../settings'
import { fileAccept, saveTextFile } from '../../lib/files'
import { PLAN_TEMPLATE } from '../../nutrition/planText'
import { Button, Card } from '../../ui'
import { NC } from './common'
import { useNavigate } from 'react-router-dom'

export function ImportPanel({ onDone }: { onDone?: () => void }) {
  const [text, setText] = useState('')
  const [status, setStatus] = useState('')
  const [draft, setDraft] = useState<ParsedPlan | null>(null)
  const [name, setName] = useState('Piano del nutrizionista')
  const fileRef = useRef<HTMLInputElement>(null)
  const nav = useNavigate()

  const readFile = async (f: File) => {
    try {
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) {
        setStatus('Leggo il PDF…')
        const t = await textFromPdf(f)
        if (!t.trim()) {
          setStatus('Questo PDF è una scansione (un\'immagine, senza testo). Fai una foto di un giorno alla volta, oppure incolla o carica il piano come testo (.txt).')
          return
        }
        setText(t)
        setStatus('Testo estratto dal PDF: controllalo e premi "Analizza".')
      } else if (f.type.startsWith('image/')) {
        setStatus('Riconosco il testo della foto… (la prima volta scarica il modello italiano, serve internet)')
        setText(await textFromImage(f, (p) => setStatus(`Riconoscimento testo ${Math.round(p * 100)}%`)))
        setStatus('Testo riconosciuto: correggi eventuali errori e premi "Analizza".')
      } else {
        setText(await f.text())
        setStatus('')
      }
    } catch (e) {
      setStatus(`Non sono riuscito a leggere il file: ${(e as Error).message}`)
    }
  }

  const analyze = () => {
    const p = parsePlanText(text)
    setDraft(p)
    setStatus(p.days.length ? '' : 'Non ho trovato pasti: servono titoli come "Colazione", "Pranzo", "Cena".')
  }

  const create = async () => {
    if (!draft) return
    const plan = newPlan(name.trim() || 'Piano', draft.days, draft.weekMap)
    if (draft.notes) plan.notes = draft.notes
    await savePlan(plan)
    if (Object.keys(draft.targets).length) {
      const cur = await getSetting('nutrition')
      await setSetting('nutrition', { targets: { ...cur.targets, ...draft.targets } })
    }
    setDraft(null)
    setText('')
    onDone?.()
    nav('/nutrizione/piano')
  }

  return (
    <Card title="Importa il piano">
      <p className="mb-2 text-sm text-muted">
        Carica il piano (PDF, foto o file di testo) o incolla il testo. Il modo più sicuro è il modello: scaricalo, compilalo e caricalo qui.
        Puoi mandarlo anche ad altri, e con "Esporta" riottieni un piano nello stesso formato.
      </p>
      <details className="mb-3 text-sm text-muted">
        <summary className="cursor-pointer">Come scrivere il testo</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-5">
          <li>Giorno: "Martedì - 1° giorno" (o solo "1° giorno" per un giorno tipo)</li>
          <li>Pasti: Colazione, Spuntino, Pranzo, Merenda, Cena</li>
          <li>Un alimento per riga: "Pasta di semola: 80g"</li>
          <li>Alternative: "Oppure: Riso (80g), Farro (80g)"</li>
          <li>Pasti diversi a scelta: "Opzione 1", "Opzione 2"</li>
          <li>In fondo: "Frequenze settimanali" (es. "Pesce: 3-4 volte") e "Regole"</li>
          <li>Le righe che iniziano con # vengono ignorate</li>
        </ul>
      </details>
      <div className="flex flex-wrap gap-2">
        <Button variant="soft" color={NC} onClick={() => fileRef.current?.click()}>PDF, foto o testo</Button>
        <Button variant="ghost" onClick={() => void saveTextFile('modello-piano-lifehub.txt', PLAN_TEMPLATE)}>Scarica il modello</Button>
        <input ref={fileRef} type="file" accept={fileAccept('application/pdf,image/*,text/plain,.txt')} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void readFile(f); e.target.value = '' }} />
      </div>
      <textarea
        className="mt-3 h-44 w-full rounded-xl border border-line p-3 text-sm outline-none focus:border-ink"
        placeholder={'Colazione\nOpzione 1: yogurt greco 150 g, avena 30 g\nOpzione 2: latte 200 ml, fette biscottate 30 g\n\nPranzo\npasta 80 g oppure riso 80 g, lenticchie 150 g…'}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {status && <p className="mt-2 text-sm text-muted">{status}</p>}
      <div className="mt-2">
        <Button color={NC} disabled={!text.trim()} onClick={analyze}>Analizza</Button>
      </div>

      {draft && draft.days.length > 0 && (
        <div className="mt-4 rounded-xl bg-paper p-3">
          <div className="mb-2 text-sm font-semibold">Bozza riconosciuta</div>
          {draft.days.map((d) => (
            <div key={d.id} className="mb-2 text-sm">
              <div className="font-medium">{d.label}</div>
              <div className="text-muted">
                {d.slots.map((s) => `${mealLabel(s.meal)}: ${s.options.length} opz.`).join(' · ')}
              </div>
            </div>
          ))}
          {Object.keys(draft.targets).length > 0 && (
            <p className="mb-2 text-sm text-muted">
              Volte a settimana: {Object.entries(draft.targets).map(([g, n]) => `${g} ${n}`).join(', ')}. Le uso come obiettivi per la varietà.
            </p>
          )}
          {draft.notes && <p className="mb-2 text-sm text-muted">{draft.notes.split('\n').length} note e regole: le trovi sotto il nome del piano.</p>}
          {draft.skipped.length > 0 && (
            <details className="mb-2 text-xs text-muted">
              <summary>{draft.skipped.length} righe ignorate</summary>
              <ul className="mt-1 list-disc pl-4">{draft.skipped.slice(0, 30).map((s, i) => <li key={i}>{s}</li>)}</ul>
            </details>
          )}
          <input className="mb-2 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm" value={name} onChange={(e) => setName(e.target.value)} />
          <Button color={NC} onClick={create}>Crea il piano e rivedilo</Button>
        </div>
      )}
    </Card>
  )
}

export function StartEmpty() {
  const [busy, setBusy] = useState(false)
  const nav = useNavigate()
  return (
    <div className="space-y-4">
      <Card title="Nessun piano ancora">
        <p className="text-sm text-muted">
          Inserisci il piano del nutrizionista: da lì l'app crea il menu della settimana con le alternative a rotazione e la lista della spesa.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            color={NC}
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              await loadSamplePlan()
              setBusy(false)
              nav('/nutrizione/oggi')
            }}
          >
            Prova con un piano di esempio
          </Button>
          <Button variant="soft" color={NC} onClick={async () => { await savePlan(newPlan()); nav('/nutrizione/piano') }}>Crea a mano</Button>
        </div>
      </Card>
      <ImportPanel />
    </div>
  )
}
