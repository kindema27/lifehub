// First screen: who is using the app. Accounts and profiles are remembered on the phone,
// so after the first time the app opens straight in.
import { useState, type ReactNode } from 'react'
import { createLocal, initials, signIn, signUp } from '../account/auth'
import { getServer, listProfiles, serverFromBuild, setServer, switchProfile, type DeviceProfile } from '../account/profiles'
import { photoUrl } from '../art/photos'
import { isNative } from '../lib/notify'

const INK = '#1f2440'
const ACC = '#5b4fd1'
const AVATAR = ['#e07a12', '#2f8f5b', '#2b7fd4', '#b0508c', '#5b4fd1', '#c0392b']
/** Colours a person can choose as their own. */
export const USER_COLORS = ['#e07a12', '#d0425f', '#b0508c', '#5b4fd1', '#2b7fd4', '#0e8f86', '#2f8f5b', '#a37a06']
export const avatarColor = (id: string) => AVATAR[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR.length]

export function Avatar({ p, size = 44 }: { p: Pick<DeviceProfile, 'id' | 'name' | 'color'>; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white" style={{ width: size, height: size, background: p.color ?? avatarColor(p.id), fontSize: size * 0.38 }}>
      {initials(p.name)}
    </span>
  )
}

const field = 'h-12 w-full rounded-[14px] bg-card/80 px-4 text-[16px] outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-[#5b4fd1]'

function Panel({ children }: { children: ReactNode }) {
  return <div className="rounded-[26px] border border-white/70 bg-card/70 p-5 shadow-[0_18px_40px_-24px_rgba(30,30,70,.45)] backdrop-blur-xl">{children}</div>
}

/** iPhone/iPad in Safari, not yet opened from the home screen. */
export function needsHomeScreenHint(): boolean {
  if (isNative() || typeof navigator === 'undefined') return false
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches
  return ios && !standalone
}

export default function Welcome() {
  const profiles = listProfiles()
  const [server, setSrv] = useState(getServer())
  const [mode, setMode] = useState<'accedi' | 'crea' | 'locale' | null>(profiles.length ? null : server ? 'accedi' : 'locale')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null)
  const [srvOpen, setSrvOpen] = useState(false)
  const [srvUrl, setSrvUrl] = useState(server?.url ?? '')
  const [srvKey, setSrvKey] = useState(server?.key ?? '')

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    setMsg(null)
    try { await fn() } catch (e) { setMsg({ text: (e as Error).message }) } finally { setBusy(false) }
  }
  const submit = () => run(async () => {
    if (mode === 'accedi') await signIn(email, pw)
    else if (mode === 'crea') {
      if (pw.length < 6) throw new Error('La password deve avere almeno 6 caratteri.')
      const r = await signUp(name, email, pw)
      if (r === 'confirm') { setMode('accedi'); setMsg({ text: 'Ti abbiamo mandato un’email: apri il link per confermare, poi accedi qui.', ok: true }) }
    } else if (mode === 'locale') await createLocal(name)
  })
  const canSubmit = mode === 'locale' ? name.trim().length > 0 : mode === 'crea' ? name.trim() && email.includes('@') && pw.length >= 6 : email.includes('@') && pw.length > 0

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: 'linear-gradient(180deg, #e9e6fb, #f6f1ea)' }}>
      <img src={photoUrl('oggi')} alt="" className="absolute inset-x-0 top-0 h-[46vh] w-full object-cover" style={{ objectPosition: 'center 55%' }} />
      <div className="absolute inset-x-0 top-0 h-[46vh]" style={{ background: 'linear-gradient(180deg, rgb(233 230 251 / .55) 0%, rgb(233 230 251 / 0) 40%, #eeeaf6 100%)' }} />
      <main className="relative mx-auto max-w-md px-5 pb-12" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 34px)' }}>
        <h1 className="display text-[44px] font-bold leading-none" style={{ color: INK }}>Life Hub</h1>
        <p className="mt-2 max-w-[19rem] text-[16px] font-medium" style={{ color: 'rgb(31 36 64 / .75)' }}>Acqua, cibo, sport, lavoro e spese in un posto solo.</p>

        <div className="mt-[18vh] space-y-3">
          {profiles.length > 0 && mode === null && (
            <Panel>
              <h2 className="display text-[20px] font-semibold" style={{ color: INK }}>Chi sei?</h2>
              <ul className="mt-3 space-y-1.5">
                {profiles.map((p) => (
                  <li key={p.id}>
                    <button onClick={() => switchProfile(p.id)} className="flex w-full items-center gap-3 rounded-[16px] bg-card/70 p-2.5 text-left active:scale-[0.99]">
                      <Avatar p={p} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[16px] font-semibold" style={{ color: INK }}>{p.name}</span>
                        <span className="block truncate text-[13px] text-muted">{p.kind === 'cloud' ? `Salvato online · ${p.email}` : 'Solo su questo telefono'}</span>
                      </span>
                      <span className="pr-1 text-xl text-muted">›</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button onClick={() => setMode(server ? 'accedi' : 'locale')} className="mt-3 w-full rounded-full py-3 text-[15px] font-semibold" style={{ background: 'rgb(91 79 209 / .1)', color: ACC }}>
                + Aggiungi un’altra persona
              </button>
            </Panel>
          )}

          {mode !== null && (
            <Panel>
              {server && (
                <div className="mb-4 flex gap-1 rounded-full bg-black/5 p-1">
                  {([['accedi', 'Accedi'], ['crea', 'Crea account']] as const).map(([k, l]) => (
                    <button key={k} onClick={() => { setMode(k); setMsg(null) }} className="flex-1 rounded-full py-2 text-[14.5px] font-semibold"
                      style={mode === k ? { background: 'var(--color-card)', color: ACC, boxShadow: '0 1px 3px rgba(30,30,70,.12)' } : { color: 'var(--color-muted)' }}>{l}</button>
                  ))}
                </div>
              )}
              {mode === 'locale' ? (
                <>
                  <h2 className="display text-[20px] font-semibold" style={{ color: INK }}>{server ? 'Prova senza account' : 'Come ti chiami?'}</h2>
                  <p className="mt-1 text-[14px] text-muted">I dati restano solo su questo telefono. Potrai creare un account più avanti.</p>
                </>
              ) : (
                <p className="text-[14px] text-muted">{mode === 'crea' ? 'I tuoi dati vengono salvati online in automatico: li ritrovi anche se cambi telefono.' : 'Ti chiediamo l’accesso solo la prima volta su questo telefono.'}</p>
              )}
              <form className="mt-3 space-y-2.5" onSubmit={(e) => { e.preventDefault(); if (canSubmit && !busy) void submit() }}>
                {mode !== 'accedi' && <input className={field} placeholder="Nome" autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome" />}
                {mode !== 'locale' && (
                  <>
                    <input className={field} type="email" inputMode="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
                    <div className="relative">
                      <input className={field + ' pr-20'} type={show ? 'text' : 'password'} autoComplete={mode === 'crea' ? 'new-password' : 'current-password'} placeholder={mode === 'crea' ? 'Password (almeno 6 caratteri)' : 'Password'} value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Password" />
                      <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-3 py-1.5 text-[13px] font-semibold" style={{ color: ACC }}>{show ? 'Nascondi' : 'Mostra'}</button>
                    </div>
                  </>
                )}
                <button type="submit" disabled={!canSubmit || busy} className="h-12 w-full rounded-full text-[16px] font-semibold text-white disabled:opacity-45" style={{ background: ACC }}>
                  {busy ? 'Un attimo…' : mode === 'accedi' ? 'Accedi' : mode === 'crea' ? 'Crea account' : 'Inizia'}
                </button>
              </form>
              {msg && <p className="mt-2.5 text-[14px]" style={{ color: msg.ok ? '#2f8f5b' : '#c0392b' }}>{msg.text}</p>}
              <div className="mt-3 flex flex-wrap justify-between gap-2 text-[14px] font-semibold">
                {profiles.length > 0 ? <button onClick={() => { setMode(null); setMsg(null) }} className="py-1 text-muted">‹ Profili</button> : <span />}
                {server && mode !== 'locale' && <button onClick={() => { setMode('locale'); setMsg(null) }} className="py-1" style={{ color: ACC }}>Prova senza account</button>}
                {server && mode === 'locale' && <button onClick={() => { setMode('accedi'); setMsg(null) }} className="py-1" style={{ color: ACC }}>Accedi con un account</button>}
              </div>
            </Panel>
          )}

          {needsHomeScreenHint() && (
            <Panel>
              <p className="text-[15px] font-semibold" style={{ color: INK }}>Mettila nella schermata Home</p>
              <p className="mt-1 text-[14px] text-muted">
                In Safari tocca Condividi (il quadrato con la freccia), poi "Aggiungi alla schermata Home". Si apre a tutto schermo come un'app
                e i dati restano anche se chiudi Safari.
              </p>
            </Panel>
          )}

          {!serverFromBuild() && (
            <div className="px-1">
              <button onClick={() => setSrvOpen(!srvOpen)} className="text-[13px] font-semibold text-muted">{server ? 'Server degli account: collegato' : 'Account online: collega il server'} {srvOpen ? '▴' : '▾'}</button>
              {srvOpen && (
                <div className="mt-2 space-y-2">
                  <input className={field} placeholder="URL progetto Supabase" value={srvUrl} onChange={(e) => setSrvUrl(e.target.value)} aria-label="URL server" />
                  <input className={field} placeholder="Chiave pubblica (anon)" value={srvKey} onChange={(e) => setSrvKey(e.target.value)} aria-label="Chiave server" />
                  <button onClick={() => { setServer({ url: srvUrl.trim(), key: srvKey.trim() }); const s = getServer(); setSrv(s); if (s) setMode('accedi'); setSrvOpen(false) }} className="rounded-full px-4 py-2 text-[14px] font-semibold text-white" style={{ background: INK }}>Salva</button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
