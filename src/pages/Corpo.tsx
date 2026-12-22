import { useMemo, useState } from 'react'
import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis } from 'recharts'
import { addWeight, deleteWeight, toPoints, updateWeight, useWeights } from '../data'
import { BMI_CLASSES, DAY_MS, bmi, bmiClass, change, maAt, movingAverage, weeklyRate } from '../lib/calc'
import { setSetting, useSetting, type Sex } from '../settings'
import { Button, Card, Chip, Empty, Field, Page, Stat, fmtDate, fmtKg, fmtSigned, fmtTime, inputCls } from '../ui'
import { withUndo } from '../lib/toast'
import { SleepCard } from './SleepCard'

const C = 'var(--color-corpo)'
const HEX = 'var(--color-corpo)'

function toLocalInput(d: Date) {
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 16)
}

export function ProfileForm({ compact = false }: { compact?: boolean }) {
  const p = useSetting('profile')
  return (
    <div className={compact ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-2 gap-3'}>
      {!compact && (
        <div className="col-span-2">
          <Field label="Nome">
            <input className={inputCls} defaultValue={p.name} onBlur={(e) => setSetting('profile', { name: e.target.value.trim() })} />
          </Field>
        </div>
      )}
      <Field label="Altezza (cm)">
        <input
          className={inputCls}
          inputMode="numeric"
          defaultValue={p.heightCm ?? ''}
          key={`h${p.heightCm}`}
          onBlur={(e) => {
            const v = Number(e.target.value.replace(',', '.'))
            setSetting('profile', { heightCm: v >= 100 && v <= 250 ? v : null })
          }}
        />
      </Field>
      <Field label="Data di nascita">
        <input
          type="date"
          className={inputCls}
          defaultValue={p.birthDate ?? ''}
          key={`b${p.birthDate}`}
          onBlur={(e) => setSetting('profile', { birthDate: e.target.value || null })}
        />
      </Field>
      <div className="col-span-2">
        <div className="mb-1 text-sm text-muted">Sesso (per i calcoli)</div>
        <div className="flex gap-2">
          {(['M', 'F'] as Sex[]).map((s) => (
            <Chip key={s} active={p.sex === s} color={HEX} onClick={() => setSetting('profile', { sex: s })}>
              {s === 'M' ? 'Uomo' : 'Donna'}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  )
}

function BmiBar({ value }: { value: number }) {
  const lo = 15
  const hi = 45
  const pos = Math.min(1, Math.max(0, (value - lo) / (hi - lo)))
  return (
    <div className="mt-3">
      <div className="relative flex h-2.5 overflow-hidden rounded-full">
        {BMI_CLASSES.map((c) => {
          const a = Math.max(lo, c.min)
          const b = Math.min(hi, c.max)
          return <div key={c.key} style={{ width: `${((b - a) / (hi - lo)) * 100}%`, background: c.color }} />
        })}
      </div>
      <div className="relative h-4">
        <div className="absolute -top-1 h-0 w-0 -translate-x-1/2 border-x-[6px] border-b-[8px] border-x-transparent border-b-ink" style={{ left: `${pos * 100}%` }} />
      </div>
      <div className="flex justify-between text-[10px] text-muted num">
        <span>15</span><span>18,5</span><span>25</span><span>30</span><span>35</span><span>40</span><span>45</span>
      </div>
    </div>
  )
}

const RANGES = [
  { key: 30, label: '30 g' },
  { key: 90, label: '3 mesi' },
  { key: 365, label: '1 anno' },
  { key: 0, label: 'Tutto' },
]

export default function Corpo() {
  const profile = useSetting('profile')
  const weights = useWeights()
  const points = useMemo(() => toPoints(weights), [weights])
  const last = weights[weights.length - 1]
  const [kg, setKg] = useState('')
  const [when, setWhen] = useState('')
  const [range, setRange] = useState(90)
  const [editing, setEditing] = useState<string | null>(null)

  const now = Date.now()
  const ma7 = maAt(points, now)
  const current = ma7 ?? last?.kg ?? null
  const b = current != null && profile.heightCm ? bmi(current, profile.heightCm) : null
  const cls = b != null ? bmiClass(b) : null
  const first = points[0]

  const chartData = useMemo(() => {
    const ma = movingAverage(points)
    const from = range ? now - range * DAY_MS : 0
    return ma.filter((p) => p.t >= from).map((p) => ({ t: p.t, kg: p.kg, ma: Math.round(p.ma * 100) / 100 }))
  }, [points, range, now])

  const save = async () => {
    const v = Number(kg.replace(',', '.'))
    if (!(v > 20 && v < 400)) return
    await addWeight(v, when ? new Date(when) : new Date())
    setKg('')
    setWhen('')
  }

  return (
    <Page title="Corpo" subtitle="Pesate, BMI e andamento" accent={C}>
      {!profile.heightCm && (
        <Card title="Completa il profilo">
          <p className="mb-3 text-sm text-muted">Servono l'altezza per il BMI e il sesso per i valori di riferimento.</p>
          <ProfileForm compact />
        </Card>
      )}

      <Card title="Nuova pesata">
        <div className="flex gap-2">
          <input
            className={inputCls + ' text-2xl font-semibold'}
            inputMode="decimal"
            placeholder={last ? fmtKg(last.kg) : 'kg'}
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            aria-label="Peso in kg"
          />
          <Button color={C} onClick={save} disabled={!kg}>Salva</Button>
        </div>
        <details className="mt-2 text-sm text-muted">
          <summary className="cursor-pointer">Data e ora diverse da adesso</summary>
          <input type="datetime-local" className={inputCls + ' mt-2'} value={when || toLocalInput(new Date())} onChange={(e) => setWhen(e.target.value)} />
        </details>
      </Card>

      <Card>
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Ultima pesata" value={fmtKg(last?.kg)} unit="kg" hint={last ? fmtDate(last.at, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'nessuna'} />
          <Stat label="Media 7 giorni" value={fmtKg(ma7)} unit="kg" hint="il tuo peso reale, senza oscillazioni" />
        </div>
        <div className="mt-4 border-t border-line pt-4">
          {b != null && cls ? (
            <>
              <div className="flex items-baseline justify-between">
                <Stat label="BMI" value={b.toLocaleString('it-IT', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} />
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold" style={{ background: `color-mix(in srgb, ${cls.color} 20%, transparent)`, color: 'var(--color-ink)' }}><span className="h-2.5 w-2.5 rounded-full" style={{ background: cls.color }} />{cls.label}</span>
              </div>
              <BmiBar value={b} />
              <p className="mt-1 text-xs text-muted">Classi OMS per adulti. Il BMI non distingue grasso e muscolo: è un'indicazione, non una diagnosi.</p>
            </>
          ) : (
            <Empty>{profile.heightCm ? 'Registra un peso per vedere il BMI' : 'Inserisci l’altezza per calcolare il BMI'}</Empty>
          )}
        </div>
      </Card>

      <Card title="Variazioni" right={<span className="text-xs text-muted">sulla media 7 giorni</span>}>
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Da inizio" value={first && current != null ? fmtSigned(current - first.kg) : '—'} hint={first ? `dal ${fmtDate(new Date(first.t), { day: 'numeric', month: 'short', year: 'numeric' })}` : undefined} />
          <Stat label="Ritmo" value={fmtSigned(weeklyRate(points), 2, 'kg/sett')} hint="ultimi 30 giorni" />
          <Stat label="Ultimi 7 giorni" value={fmtSigned(change(points, 7))} />
          <Stat label="Ultimi 30 giorni" value={fmtSigned(change(points, 30))} />
        </div>
      </Card>

      <Card title="Andamento" right={<div className="flex gap-1">{RANGES.map((r) => <Chip key={r.key} active={range === r.key} color={HEX} onClick={() => setRange(r.key)}>{r.label}</Chip>)}</div>}>
        {chartData.length < 2 ? (
          <Empty>Servono almeno due pesate per il grafico</Empty>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="t" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={(t) => fmtDate(new Date(t))} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis allowDecimals={false} domain={[(m: number) => Math.floor(m) - 1, (m: number) => Math.ceil(m) + 1]} tick={{ fontSize: 11, fill: 'var(--color-muted)' }} tickLine={false} axisLine={false} />
                <Tooltip labelFormatter={(t) => fmtDate(new Date(Number(t)), { day: 'numeric', month: 'long' })} formatter={(v, n) => [`${fmtKg(Number(v), 1)} kg`, n === 'ma' ? 'Media 7 g' : 'Pesata']} />
                <Scatter dataKey="kg" fill="#d0425f55" />
                <Line dataKey="ma" stroke={HEX} strokeWidth={2.5} dot={false} type="monotone" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="mt-2 flex gap-4 text-xs text-muted">
          <span><span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: '#d0425f55' }} />pesate</span>
          <span><span className="mr-1 inline-block h-0.5 w-4 align-middle" style={{ background: HEX }} />media 7 giorni</span>
        </div>
      </Card>

      <SleepCard />
      <Card title="Storico">
        {weights.length === 0 ? (
          <Empty>Nessuna pesata ancora</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {[...weights].reverse().slice(0, 60).map((w) =>
              editing === w.id ? (
                <li key={w.id} className="py-2">
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={async (e) => {
                      e.preventDefault()
                      const f = new FormData(e.currentTarget)
                      const v = Number(String(f.get('kg')).replace(',', '.'))
                      if (v > 20 && v < 400) await updateWeight(w.id, { kg: v, at: new Date(String(f.get('at'))).toISOString() })
                      setEditing(null)
                    }}
                  >
                    <input name="kg" className={inputCls + ' w-24'} defaultValue={String(w.kg).replace('.', ',')} inputMode="decimal" />
                    <input name="at" type="datetime-local" className={inputCls + ' w-auto flex-1'} defaultValue={toLocalInput(new Date(w.at))} />
                    <Button type="submit" variant="soft" color={C}>OK</Button>
                    <Button variant="ghost" onClick={async () => { await withUndo('Pesata eliminata', [['weights', w.id]], () => deleteWeight(w.id)); setEditing(null) }}>Elimina</Button>
                  </form>
                </li>
              ) : (
                <li key={w.id} className="flex items-center justify-between py-2.5" onClick={() => setEditing(w.id)}>
                  <span className="text-sm text-muted">{fmtDate(w.at, { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' })} · {fmtTime(w.at)}</span>
                  <span className="num font-medium">{fmtKg(w.kg)} kg</span>
                </li>
              ),
            )}
          </ul>
        )}
        {weights.length > 0 && <p className="mt-2 text-xs text-muted">Tocca una riga per modificarla o eliminarla.</p>}
      </Card>
    </Page>
  )
}
