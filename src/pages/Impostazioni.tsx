import { useEffect, useRef, useState } from 'react'
import { refreshWaterReminders } from '../data'
import { downloadJson, exportAll, importBackup } from '../lib/backup'
import { ensurePermission, isNative, testNotification } from '../lib/notify'
import { currentUserEmail, sendCode, signOut, syncNow, verifyCode } from '../lib/sync'
import { setSetting, useSetting } from '../settings'
import { Button, Card, Field, Page, inputCls } from '../ui'
import { ProfileForm } from './Corpo'
import { seedDemo } from '../demo'
import { connectHealth, healthAvailable, syncHealth } from '../health'
import WidgetCard from './WidgetCard'
import { BackgroundCard, SectionsCard } from './SectionsCard'
import { useShown } from '../sections'

function NumberField({ label, value, onSave, hint }: { label: string; value: number; onSave: (n: number) => void; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <input
        className={inputCls}
        inputMode="numeric"
        defaultValue={value}
        key={value}
        onBlur={(e) => {
          const n = Number(e.target.value.replace(',', '.'))
          if (Number.isFinite(n) && n >= 0) onSave(n)
        }}
      />
    </Field>
  )
}

function WaterSettingsCard() {
  const w = useSetting('water')
  const [msg, setMsg] = useState('')
  const save = async (patch: Parameters<typeof setSetting<'water'>>[1]) => {
    await setSetting('water', patch)
    await refreshWaterReminders()
  }
  return (
    <Card title="Acqua e promemoria">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Inizio promemoria">
          <input type="time" className={inputCls} defaultValue={w.start} key={w.start} onBlur={(e) => e.target.value && save({ start: e.target.value })} />
        </Field>
        <Field label="Fine promemoria">
          <input type="time" className={inputCls} defaultValue={w.end} key={w.end} onBlur={(e) => e.target.value && save({ end: e.target.value })} />
        </Field>
        <NumberField label="Dose (ml)" value={w.dose} onSave={(n) => n >= 50 && save({ dose: n, doses: [n, ...w.doses.filter((d) => d !== n)].slice(0, 3) })} />
        <NumberField label="ml per kg" value={w.mlPerKg} onSave={(n) => n >= 20 && n <= 50 && save({ mlPerKg: n })} hint="30–35 tipico" />
        <NumberField label="Extra per ora di allenamento" value={w.perTrainingHourMl} onSave={(n) => save({ perTrainingHourMl: n })} />
        <NumberField label="Extra giornata calda" value={w.hotExtraMl} onSave={(n) => save({ hotExtraMl: n })} />
      </div>

      <div className="mt-4">
        <div className="mb-1 text-sm text-muted">Bevande e coefficiente di conteggio</div>
        <div className="space-y-2">
          {w.drinks.map((d, i) => (
            <div key={d.key} className="flex items-center gap-2">
              <span className="flex-1 text-sm">{d.label}</span>
              <input
                className={inputCls + ' w-24'}
                inputMode="decimal"
                defaultValue={String(d.coef).replace('.', ',')}
                key={d.coef}
                onBlur={(e) => {
                  const c = Number(e.target.value.replace(',', '.'))
                  if (c >= 0 && c <= 1.5) save({ drinks: w.drinks.map((x, j) => (j === i ? { ...x, coef: c } : x)) })
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <label className="mt-4 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="h-4 w-4"
          checked={w.remindersOn}
          onChange={async (e) => {
            if (e.target.checked && !(await ensurePermission())) {
              setMsg('Permesso notifiche negato: abilitalo dalle impostazioni del telefono.')
              return
            }
            await save({ remindersOn: e.target.checked })
          }}
        />
        Promemoria attivi
      </label>
      <div className="mt-3 flex items-center gap-3">
        <Button variant="soft" onClick={async () => setMsg((await testNotification()) ? 'Notifica inviata.' : 'Permesso notifiche non concesso.')}>Prova notifica</Button>
        {msg && <span className="text-sm text-muted">{msg}</span>}
      </div>
      {!isNative() && (
        <p className="mt-3 text-xs text-muted">Nel browser i promemoria arrivano solo con l'app aperta. Nell'app Android sono programmati dal telefono e arrivano sempre.</p>
      )}
    </Card>
  )
}

function HealthCard() {
  const h = useSetting('health')
  const [msg, setMsg] = useState('')
  const [avail, setAvail] = useState<string | null>(null)
  useEffect(() => void healthAvailable().then((r) => setAvail(r.ok ? null : r.reason ?? 'Non disponibile')), [])
  return (
    <Card title="Google Watch (Health Connect)">
      <p className="mb-3 text-sm text-muted">
        Il Google Watch salva passi, allenamenti e sonno in Health Connect tramite l'app Fitbit o Pixel Watch. Life Hub li legge da lì:
        gli allenamenti del watch contano per le presenze e per l'acqua extra.
      </p>
      {avail ? (
        <p className="text-sm text-muted">{avail}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button color="var(--color-allenamento)" onClick={async () => { try { setMsg((await connectHealth()) ? 'Collegato.' : 'Permessi non concessi.') } catch (e) { setMsg((e as Error).message) } }}>
            {h.connected ? 'Ricollega' : 'Collega Health Connect'}
          </Button>
          {h.connected && <Button variant="soft" onClick={async () => { await syncHealth(14); setMsg('Dati aggiornati.') }}>Aggiorna ora</Button>}
        </div>
      )}
      {h.lastSync > 0 && <p className="mt-2 text-xs text-muted">Ultimo aggiornamento: {new Date(h.lastSync).toLocaleString('it-IT')}</p>}
      {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
    </Card>
  )
}

function BackupCard() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  return (
    <Card title="Backup">
      <p className="mb-3 text-sm text-muted">Esporta tutti i dati in un file JSON. Il ripristino unisce i dati: per ogni elemento vince la versione più recente.</p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={async () => downloadJson(await exportAll(), `lifehub-backup-${new Date().toISOString().slice(0, 10)}.json`)}>Esporta</Button>
        <Button variant="soft" onClick={() => fileRef.current?.click()}>Ripristina da file</Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            try {
              const n = await importBackup(JSON.parse(await f.text()))
              setMsg(`Ripristino completato: ${n} elementi aggiornati.`)
              await refreshWaterReminders()
            } catch (err) {
              setMsg((err as Error).message)
            }
            e.target.value = ''
          }}
        />
      </div>
      {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
    </Card>
  )
}

function SyncCard() {
  const s = useSetting('sync')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [user, setUser] = useState<string | null>(null)
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const configured = !!(s.url || import.meta.env.VITE_SUPABASE_URL)

  useEffect(() => {
    void currentUserEmail().then(setUser).catch(() => setUser(null))
  }, [s.url, s.anonKey])

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMsg('')
    try {
      await fn()
    } catch (e) {
      setMsg((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card title="Sincronizzazione (Supabase)">
      <p className="mb-3 text-sm text-muted">Facoltativa. I dati restano sempre sul telefono; con la sincronizzazione hai una copia nel cloud e puoi usare più dispositivi.</p>
      <div className="grid gap-3">
        <Field label="URL progetto">
          <input className={inputCls} placeholder="https://xxxx.supabase.co" defaultValue={s.url} key={s.url} onBlur={(e) => setSetting('sync', { url: e.target.value.trim() })} />
        </Field>
        <Field label="Chiave pubblica (anon)">
          <input className={inputCls} defaultValue={s.anonKey} key={s.anonKey} onBlur={(e) => setSetting('sync', { anonKey: e.target.value.trim() })} />
        </Field>
      </div>
      {configured && (
        <div className="mt-4 border-t border-line pt-4">
          {user ? (
            <>
              <div className="text-sm">Collegato come <b>{user}</b></div>
              <div className="mt-1 text-xs text-muted">Ultima sincronizzazione: {s.lastPush ? new Date(s.lastPush).toLocaleString('it-IT') : 'mai'}</div>
              <div className="mt-3 flex gap-2">
                <Button disabled={busy} onClick={() => run(async () => { const r = await syncNow(); setMsg(`Inviati ${r.pushed}, ricevuti ${r.pulled}.`) })}>Sincronizza ora</Button>
                <Button variant="ghost" onClick={() => run(async () => { await signOut(); setUser(null) })}>Esci</Button>
              </div>
            </>
          ) : step === 'email' ? (
            <div className="flex gap-2">
              <input className={inputCls} type="email" placeholder="La tua email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Button disabled={busy || !email} onClick={() => run(async () => { await sendCode(email); setStep('code'); setMsg('Ti ho inviato un codice via email.') })}>Invia codice</Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input className={inputCls} inputMode="numeric" placeholder="Codice ricevuto" value={code} onChange={(e) => setCode(e.target.value)} />
              <Button disabled={busy || !code} onClick={() => run(async () => { await verifyCode(email, code.trim()); setUser(email); setStep('email'); setMsg('Accesso eseguito.') })}>Accedi</Button>
            </div>
          )}
        </div>
      )}
      {msg && <p className="mt-2 text-sm text-muted">{msg}</p>}
    </Card>
  )
}

export default function Impostazioni() {
  const shown = useShown()
  return (
    <Page title="Impostazioni">
      <Card title="Profilo">
        <ProfileForm />
      </Card>
      <SectionsCard />
      <BackgroundCard />
      {shown('acqua') && <WaterSettingsCard />}
      <WidgetCard />
      <HealthCard />
      <BackupCard />
      <Card title="Dati di esempio">
        <p className="mb-3 text-sm text-muted">Riempie le aree vuote con dati finti per provare l'app. Non tocca i dati che hai già inserito.</p>
        <Button variant="soft" onClick={() => seedDemo()}>Carica dati di esempio</Button>
      </Card>
      <SyncCard />
      <p className="px-1 text-center text-xs text-muted">Life Hub · v1.3 · calcoli indicativi, non sostituiscono il parere medico</p>
    </Page>
  )
}
