// Sfide con gli amici: a shared goal for a few days, a code to invite, the ranking.
import { useCallback, useEffect, useState } from 'react'
import { METRICS, NotReady, createChallenge, joinChallenge, leaveChallenge, listChallenges, pushProgress, type Challenge, type Metric } from '../account/challenges'
import { currentProfile } from '../account/profiles'
import { dateKey } from '../lib/calc'
import { shareText } from '../lib/files'
import { toast } from '../lib/toast'
import { Button, Card, Chip, Empty, Page, inputCls } from '../ui'

const ACC = 'var(--color-lavoro)'
const fmt = (m: Metric, v: number) => (m === 'passi' ? Math.round(v).toLocaleString('it-IT') : String(Math.round(v)))
const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })

function ChallengeCard({ ch, me, onChange }: { ch: Challenge; me: string | null; onChange: () => void }) {
  const metric = METRICS.find((m) => m.key === ch.metric)!
  const members = [...ch.challenge_members].sort((a, b) => b.progress - a.progress)
  const max = Math.max(1, ...members.map((m) => m.progress))
  const today = dateKey()
  const left = Math.round((Date.parse(ch.end_date) - Date.parse(today)) / 86_400_000)
  const ended = left < 0
  const share = async () => {
    const r = await shareText('Sfida su Life Hub', `Ti sfido su Life Hub: "${ch.title}" (${metric.label.toLowerCase()}) fino al ${day(ch.end_date)}.\nApri Life Hub → Sfide → "Entra con un codice" e scrivi: ${ch.code}`)
    if (r === 'copied') toast('Invito copiato: mandalo a chi vuoi')
  }
  return (
    <Card title={ch.title} right={<span className="text-xs text-muted">{ended ? 'finita' : left === 0 ? 'ultimo giorno' : `${left + 1} giorni`}</span>}>
      <div className="text-sm text-muted">{metric.label} · dal {day(ch.start_date)} al {day(ch.end_date)}</div>
      <ol className="mt-3 space-y-2.5">
        {members.map((m, i) => (
          <li key={m.user_id}>
            <div className="flex items-baseline justify-between gap-2 text-[15px]">
              <span className={m.user_id === me ? 'font-semibold' : ''}>{ended && i === 0 ? '🏆 ' : `${i + 1}. `}{m.name}{m.user_id === me ? ' (tu)' : ''}</span>
              <span className="num shrink-0"><b>{fmt(ch.metric, m.progress)}</b> <span className="text-xs text-muted">{metric.unit}</span></span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-paper"><div className="h-full rounded-full transition-all" style={{ width: `${(m.progress / max) * 100}%`, background: m.color ?? ACC }} /></div>
          </li>
        ))}
      </ol>
      {members.length < 2 && !ended && <p className="mt-3 text-sm text-muted">Sei da solo: manda il codice <b className="num text-ink">{ch.code}</b> agli amici.</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {!ended && <Button color={ACC} onClick={share}>Invita · {ch.code}</Button>}
        <Button variant="ghost" onClick={async () => { await leaveChallenge(ch.id); toast('Sei uscito dalla sfida'); onChange() }}>Esci</Button>
      </div>
    </Card>
  )
}

export default function Sfide() {
  const [list, setList] = useState<Challenge[] | null>(null)
  const [problem, setProblem] = useState('')
  const [me, setMe] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [metric, setMetric] = useState<Metric>('passi')
  const [days, setDays] = useState(7)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    try {
      await pushProgress()
      const l = await listChallenges()
      setList(l)
      setProblem('')
      const { getClient } = await import('../lib/sync')
      const c = await getClient()
      setMe((await c?.auth.getUser())?.data.user?.id ?? null)
    } catch (e) {
      setProblem(e instanceof NotReady ? e.message : `Non riesco a leggere le sfide: ${(e as Error).message}`)
      setList([])
    }
  }, [])
  useEffect(() => { void load(); const h = setInterval(() => void load(), 60_000); return () => clearInterval(h) }, [load])
  const cloud = currentProfile()?.kind === 'cloud'
  const run = async (f: () => Promise<unknown>) => { setBusy(true); try { await f(); await load() } catch (e) { toast((e as Error).message) } finally { setBusy(false) } }

  return (
    <Page title="Sfide" subtitle="Con gli amici">
      {!cloud ? (
        <Card><p className="text-sm text-muted">Le sfide passano dal server: servono un account online (Impostazioni → Account) per te e per gli amici che inviti.</p></Card>
      ) : problem ? (
        <Card><p className="text-sm">{problem}</p></Card>
      ) : null}
      {cloud && !problem && (
        <>
          {list === null ? <Empty>Carico le sfide…</Empty> : list.map((ch) => <ChallengeCard key={ch.id} ch={ch} me={me} onChange={load} />)}
          {list && list.length === 0 && <Empty>Nessuna sfida: creane una e invita qualcuno, o entra con il codice che ti hanno mandato.</Empty>}
          <Card title="Nuova sfida">
            <input className={inputCls} placeholder={`Es. ${METRICS.find((m) => m.key === metric)!.label} di dicembre`} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nome della sfida" />
            <div className="mt-3 flex flex-wrap gap-2">{METRICS.map((m) => <Chip key={m.key} active={metric === m.key} color={ACC} onClick={() => setMetric(m.key)}>{m.label}</Chip>)}</div>
            <p className="mt-1.5 text-xs text-muted">Conta: {METRICS.find((m) => m.key === metric)!.unit}, {METRICS.find((m) => m.key === metric)!.hint}.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2"><span className="text-sm text-muted">Durata</span>{[7, 14, 30].map((d) => <Chip key={d} active={days === d} color={ACC} onClick={() => setDays(d)}>{d} giorni</Chip>)}</div>
            <Button className="mt-3" color={ACC} disabled={busy} onClick={() => run(async () => { const c = await createChallenge(title.trim() || `${METRICS.find((m) => m.key === metric)!.label} in ${days} giorni`, metric, days); setTitle(''); toast(`Sfida creata: codice ${c}`) })}>Crea e ottieni il codice</Button>
          </Card>
          <Card title="Entra con un codice">
            <div className="flex gap-2">
              <input className={inputCls + ' num uppercase tracking-[0.2em]'} maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} aria-label="Codice della sfida" />
              <Button color={ACC} disabled={busy || code.trim().length !== 6} onClick={() => run(async () => { await joinChallenge(code); setCode(''); toast('Sei nella sfida') })}>Entra</Button>
            </div>
          </Card>
          <p className="px-2 text-xs text-muted">Nella sfida gli altri vedono solo il tuo nome, il tuo colore e il totale: niente altro dei tuoi dati.</p>
        </>
      )}
    </Page>
  )
}
