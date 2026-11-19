import { Link } from 'react-router-dom'
import { useMemo } from 'react'
import { toPoints, useWeights } from '../data'
import { bmi, bmiClass, change, maAt } from '../lib/calc'
import { useSetting } from '../settings'
import { AREAS } from '../areas'
import { Card, Page, fmtDate, fmtKg, fmtSigned } from '../ui'
import { WaterQuick } from './Acqua'

function greeting(name: string) {
  const h = new Date().getHours()
  const g = h < 12 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'
  return name ? `${g}, ${name}` : g
}

export default function Oggi() {
  const profile = useSetting('profile')
  const weights = useWeights()
  const points = useMemo(() => toPoints(weights), [weights])
  const ma = maAt(points, Date.now())
  const last = weights[weights.length - 1]
  const current = ma ?? last?.kg ?? null
  const b = current != null && profile.heightCm ? bmi(current, profile.heightCm) : null
  const cls = b != null ? bmiClass(b) : null
  const weighedToday = last && new Date(last.at).toDateString() === new Date().toDateString()
  const upcoming = AREAS.filter((a) => !a.route)

  return (
    <Page title={greeting(profile.name)} subtitle={fmtDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}>
      <Card title="Acqua" right={<Link to="/acqua" className="text-sm" style={{ color: 'var(--color-acqua)' }}>Dettagli</Link>}>
        <WaterQuick compact />
      </Card>

      <Card title="Peso" right={<Link to="/corpo" className="text-sm" style={{ color: 'var(--color-corpo)' }}>{weighedToday ? 'Dettagli' : 'Pesati'}</Link>}>
        {current == null ? (
          <Link to="/corpo" className="block rounded-xl bg-paper px-3 py-4 text-center text-sm text-muted">Registra la prima pesata</Link>
        ) : (
          <div>
            <div className="num text-3xl font-semibold">{fmtKg(current)}<span className="ml-1 text-sm font-normal text-muted">kg</span></div>
            <div className="mt-1 text-sm text-muted">media 7 giorni · variazione 7 giorni {fmtSigned(change(points, 7))}</div>
            {cls && b != null && (
              <span className="mt-3 inline-block whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium text-white" style={{ background: cls.color }}>
                BMI {b.toLocaleString('it-IT', { maximumFractionDigits: 1 })} · {cls.label}
              </span>
            )}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {upcoming.map((a) => (
          <div key={a.key} className="rounded-2xl border border-dashed border-line p-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} />
              {a.label}
            </div>
            <div className="mt-1 text-xs text-muted">In arrivo con la fase {a.phase}</div>
          </div>
        ))}
      </div>
    </Page>
  )
}
