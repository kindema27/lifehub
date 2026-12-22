import { useEffect, useRef, useState } from 'react'
import { refreshWaterReminders } from '../data'
import { downloadJson, exportAll, importBackup } from '../lib/backup'
import { ensurePermission, isNative, testNotification } from '../lib/notify'
import { currentProfile, getServer, setMyColor, serverFromBuild, setServer, switchProfile } from '../account/profiles'
import { forgetProfile, linkAccount } from '../account/auth'
import { runSync, useSyncState } from '../account/autosync'
import { Avatar, USER_COLORS } from './Welcome'
import { APP_VERSION, canCheckUpdates, checkUpdate, openDownload, useUpdate, type Update } from '../lib/update'
import { allDrinks, setSetting, useSetting } from '../settings'
import { Button, Card, Field, Page, inputCls } from '../ui'
import { ProfileForm } from './Corpo'
import { seedDemo } from '../demo'
import { connectHealth, healthAvailable, syncHealth } from '../health'
import WidgetCard from './WidgetCard'
import { PhotoCredits, SectionsCard } from './SectionsCard'
import { useShown } from '../sections'
import { setThemeChoice, useMyColor, useThemeChoice, type ThemeChoice } from '../lib/theme'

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
          {allDrinks(w.drinks).map((d, i) => (
            <div key={d.key} className="flex items-center gap-2">
              <span className="flex-1 text-sm">{d.label}</span>
              <input
                className={inputCls + ' w-24'}
                inputMode="decimal"
                defaultValue={String(d.coef).replace('.', ',')}
                key={d.coef}
                onBlur={(e) => {
                  const c = Number(e.target.value.replace(',', '.'))
                  if (c >= 0 && c <= 1.5) save({ drinks: allDrinks(w.drinks).map((x, j) => (j === i ? { ...x, coef: c } : x)) })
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

function UpdateCard() {
  const auto = useUpdate()
  const [u, setU] = useState<Update | null | undefined>(undefined)
  const shown = u === undefined ? auto : u
  if (!canCheckUpdates() || !isNative()) return null
  return (
    <Card title="Aggiornamenti">
      {shown ? (
        <>
          <p className="text-[15px]">È disponibile la versione <b>{shown.version}</b> (hai la {APP_VERSION}).</p>
          <p className="mt-1 text-[13px] text-muted">Scarica l’APK e aprilo: si installa sopra questa versione e i dati restano.</p>
          <Button className="mt-3" onClick={() => openDownload(shown)}>Scarica la {shown.version}</Button>
        </>
      ) : (
        <>
          <p className="text-[14px] text-muted">{u === null ? `Hai già l’ultima versione (${APP_VERSION}).` : `Versione ${APP_VERSION}.`}</p>
          <Button className="mt-2" variant="ghost" onClick={() => void checkUpdate(true).then(setU)}>Controlla aggiornamenti</Button>
        </>
      )}
    </Card>
  )
}

function AccountCard() {
  const me = currentProfile()
  const sync = useSyncState()
  const server = getServer()
  const [confirm, setConfirm] = useState(false)
  const [link, setLink] = useState<'accedi' | 'crea' | null>(null)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [srvUrl, setSrvUrl] = useState(server?.url ?? '')
  const [srvKey, setSrvKey] = useState(server?.key ?? '')
  if (!me) return null
  const cloud = me.kind === 'cloud'
  const status = !cloud ? 'I dati sono solo su questo telefono.'
    : sync.status === 'syncing' ? 'Salvataggio online…'
    : sync.status === 'offline' ? 'Senza connessione: salvo appena torni online.'
    : sync.status === 'error' ? `Non riesco a salvare online: ${sync.error}`
    : sync.lastOk ? `Salvato online alle ${new Date(sync.lastOk).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}.` : 'Salvataggio online automatico.'
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setMsg('')
    try { await fn() } catch (e) { setMsg((e as Error).message) } finally { setBusy(false) }
  }
  return (
    <Card title="Account">
      <div className="flex items-center gap-3">
        <Avatar p={me} size={48} />
        <div className="min-w-0">
          <div className="truncate text-[17px] font-semibold">{me.name}</div>
          <div className="truncate text-[13px] text-muted">{cloud ? me.email : 'Profilo locale'}</div>
        </div>
      </div>
      <p className="mt-3 text-[14px]" style={{ color: sync.status === 'error' ? 'var(--color-bad)' : 'var(--color-muted)' }}>{status}</p>
      {cloud && <Button className="mt-2" variant="ghost" disabled={sync.status === 'syncing'} onClick={() => void runSync()}>Salva ora</Button>}

      {!cloud && server && (
        <div className="mt-3 rounded-[16px] bg-field p-3">
          {link === null ? (
            <>
              <div className="text-[14.5px] font-semibold">Salva i tuoi dati online</div>
              <p className="mt-0.5 text-[13px] text-muted">Con un account i dati vengono salvati in automatico e li ritrovi su un altro telefono.</p>
              <div className="mt-2 flex gap-2">
                <Button onClick={() => setLink('crea')}>Crea account</Button>
                <Button variant="ghost" onClick={() => setLink('accedi')}>Ho già un account</Button>
              </div>
            </>
          ) : (
            <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); void run(async () => { const r = await linkAccount(me, link, email, pw); if (r === 'confirm') setMsg('Ti abbiamo mandato un’email: conferma e poi scegli “Ho già un account”.') }) }}>
              <input className={inputCls} type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
              <input className={inputCls} type="password" autoComplete={link === 'crea' ? 'new-password' : 'current-password'} placeholder={link === 'crea' ? 'Password (almeno 6 caratteri)' : 'Password'} value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Password" />
              <div className="flex gap-2">
                <Button type="submit" disabled={busy || !email.includes('@') || pw.length < (link === 'crea' ? 6 : 1)}>{link === 'crea' ? 'Crea e salva' : 'Accedi e salva'}</Button>
                <Button variant="ghost" onClick={() => setLink(null)}>Annulla</Button>
              </div>
            </form>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3">
        <Button variant="ghost" onClick={() => switchProfile(null)}>Cambia utente</Button>
        <Button variant="ghost" disabled={busy} onClick={() => {
          if (!confirm) { setConfirm(true); return }
          void run(async () => {
            if (cloud) await runSync().catch(() => undefined)
            await forgetProfile(me)
            switchProfile(null)
          })
        }}>
          {confirm ? (cloud ? 'Tocca di nuovo per uscire' : 'Tocca di nuovo per eliminare') : cloud ? 'Esci da questo telefono' : 'Elimina profilo'}
        </Button>
      </div>
      {confirm && <p className="mt-2 text-[13px] text-muted">{cloud ? 'I tuoi dati restano salvati online: li ritrovi accedendo di nuovo. Da questo telefono vengono tolti.' : `I dati di ${me.name} vengono cancellati da questo telefono e non si possono recuperare.`}</p>}
      {msg && <p className="mt-2 text-sm" style={{ color: 'var(--color-bad)' }}>{msg}</p>}

      {!serverFromBuild() && (
        <details className="mt-3 border-t border-line pt-3">
          <summary className="cursor-pointer text-[13px] font-semibold text-muted">Server degli account (Supabase)</summary>
          <div className="mt-2 grid gap-2">
            <Field label="URL progetto"><input className={inputCls} placeholder="https://xxxx.supabase.co" value={srvUrl} onChange={(e) => setSrvUrl(e.target.value)} /></Field>
            <Field label="Chiave pubblica (anon)"><input className={inputCls} value={srvKey} onChange={(e) => setSrvKey(e.target.value)} /></Field>
            <Button onClick={() => { setServer({ url: srvUrl.trim(), key: srvKey.trim() }); window.location.reload() }}>Salva</Button>
          </div>
        </details>
      )}
    </Card>
  )
}

function ThemeCard() {
  const c = useThemeChoice()
  const mine = useMyColor()
  const opts: [ThemeChoice, string][] = [['auto', 'Come il telefono'], ['light', 'Chiaro'], ['dark', 'Scuro']]
  return (
    <Card title="Aspetto">
      <div className="flex gap-1 rounded-full bg-field p-1" role="radiogroup" aria-label="Tema">
        {opts.map(([k, label]) => (
          <button key={k} role="radio" aria-checked={c === k} onClick={() => setThemeChoice(k)}
            className="flex-1 rounded-full py-2 text-[14px] font-semibold transition"
            style={c === k ? { background: 'var(--color-card)', color: 'var(--color-ink)', boxShadow: '0 1px 3px rgba(0,0,0,.15)' } : { color: 'var(--color-muted)' }}>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">"Come il telefono" passa da solo al tema scuro quando lo fa il telefono, per esempio la sera.</p>
      <div className="mt-4 text-sm font-semibold">Il tuo colore</div>
      <p className="text-xs text-muted">Per l'avatar e per la home. Ogni utente del telefono ha il suo.</p>
      <div className="mt-2 flex flex-wrap gap-2.5" role="radiogroup" aria-label="Il tuo colore">
        {USER_COLORS.map((c) => (
          <button key={c} role="radio" aria-checked={mine === c} aria-label={`Colore ${c}`} onClick={() => setMyColor(mine === c ? undefined : c)}
            className="h-9 w-9 rounded-full transition active:scale-90"
            style={{ background: c, boxShadow: mine === c ? `0 0 0 3px var(--color-card), 0 0 0 5px ${c}` : undefined }} />
        ))}
      </div>
    </Card>
  )
}

export default function Impostazioni() {
  const shown = useShown()
  return (
    <Page title="Impostazioni">
      <AccountCard />
      <Card title="Profilo">
        <ProfileForm />
      </Card>
      <ThemeCard />
      <SectionsCard />
      {shown('acqua') && <WaterSettingsCard />}
      {isNative() && <WidgetCard />}
      {isNative() && <HealthCard />}
      <BackupCard />
      <Card title="Dati di esempio">
        <p className="mb-3 text-sm text-muted">Riempie le aree vuote con dati finti per provare l'app. Non tocca i dati che hai già inserito.</p>
        <Button variant="soft" onClick={() => seedDemo()}>Carica dati di esempio</Button>
      </Card>
      
      <UpdateCard />
      <p className="px-1 text-center text-xs text-muted">Life Hub · v{APP_VERSION} · calcoli indicativi, non sostituiscono il parere medico</p>
      <PhotoCredits />
    </Page>
  )
}
