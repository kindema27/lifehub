// "La tua settimana" on the home from Sunday afternoon to Monday, and on request from the list.
import { useEffect, useState } from 'react'
import { addDaysKey } from '../todo/logic'
import { dateKey } from '../lib/calc'
import { shareText } from '../lib/files'
import { toast } from '../lib/toast'
import { mondayKeyOf, weekLines, weekSummary, weekText, type WeekSummary } from '../week'
import { Button, Card } from '../ui'

/** The week to show: the current one on Sunday, the one just ended on Monday. */
export function weekToShow(now = new Date()): string | null {
  const dow = now.getDay()
  const today = dateKey(now)
  if (dow === 0 && now.getHours() >= 15) return mondayKeyOf(today)
  if (dow === 1) return addDaysKey(mondayKeyOf(today), -7)
  return null
}

export function WeekCard({ from, always }: { from: string; always?: boolean }) {
  const [s, setS] = useState<WeekSummary | null>(null)
  useEffect(() => { void weekSummary(from).then(setS) }, [from])
  if (!s) return null
  const lines = weekLines(s)
  if (!lines.length && !always) return null
  const label = (d: string) => new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })
  return (
    <Card title="La tua settimana" right={<span className="text-xs text-muted">{label(s.from)} – {label(s.to)}</span>}>
      {lines.length ? (
        <ul className="space-y-2">
          {lines.map((l) => (
            <li key={l.label} className="grid grid-cols-[64px_1fr] gap-2 text-[15px]">
              <span className="text-sm font-semibold text-muted">{l.label}</span>
              <span>{l.value}{l.good && <span className="ml-1.5" aria-label="obiettivo raggiunto">✓</span>}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">Ancora pochi dati per questa settimana.</p>}
      {lines.length > 0 && (
        <Button className="mt-3" variant="soft" onClick={async () => { if ((await shareText('La mia settimana', weekText(s))) === 'copied') toast('Riepilogo copiato') }}>Condividi</Button>
      )}
    </Card>
  )
}
