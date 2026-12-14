// Life Hub — Enable Banking bridge (Supabase Edge Function, Deno).
// Read-only access (AIS) to your own accounts in Enable Banking "restricted mode".
//
//   POST /bank/start     (user JWT)  -> { url }   link to the bank login (SCA)
//   GET  /bank/callback  (from bank) -> stores the session, first sync, shows a "done" page
//   POST /bank/sync      (user JWT)  -> { added } new movements written to `records`
//   POST /bank/sync      (service role key, body {"all":true}) -> syncs every user (for the daily cron)
//
// Secrets (supabase secrets set ...): ENABLEBANKING_APP_ID, ENABLEBANKING_PRIVATE_KEY (PEM, PKCS#8)
// Deploy: GitHub Actions → "Funzione banca", or supabase functions deploy bank --no-verify-jwt   (the callback comes from the browser without a JWT;
// start/sync verify the user token themselves)
//
// NOTE: written against the Enable Banking API docs (https://enablebanking.com/docs/api/reference/);
// verify field names on the first real connection.

import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import { SignJWT, importPKCS8 } from 'npm:jose@5'

const API = 'https://api.enablebanking.com'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
// New projects: secret keys (sb_secret_...) in SUPABASE_SECRET_KEYS; older ones: the legacy service_role key.
const SERVICE_KEY = (() => {
  try {
    const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')?.default
    if (k) return k as string
  } catch { /* not set */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
})()
const APP_ID = Deno.env.get('ENABLEBANKING_APP_ID')!
const PRIVATE_KEY = Deno.env.get('ENABLEBANKING_PRIVATE_KEY')!

const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

async function ebToken(): Promise<string> {
  const key = await importPKCS8(PRIVATE_KEY.replace(/\\n/g, '\n'), 'RS256')
  const now = Math.floor(Date.now() / 1000)
  return await new SignJWT({ iss: 'enablebanking.com', aud: 'api.enablebanking.com', iat: now, exp: now + 3000 })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT', kid: APP_ID })
    .sign(key)
}

async function eb(path: string, init: RequestInit = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${await ebToken()}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  })
  const text = await res.text()
  if (!res.ok) throw new Error(`Enable Banking ${res.status}: ${text.slice(0, 300)}`)
  return text ? JSON.parse(text) : {}
}

async function userFrom(req: Request): Promise<string | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return null
  const { data } = await admin.auth.getUser(token)
  return data.user?.id ?? null
}

async function sha1(s: string) {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s))
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10)

interface EbTxn {
  entry_reference?: string
  transaction_id?: string
  transaction_amount: { amount: string; currency: string }
  credit_debit_indicator?: 'DBIT' | 'CRDT'
  booking_date?: string
  value_date?: string
  transaction_date?: string
  remittance_information?: string[]
  creditor?: { name?: string }
  debtor?: { name?: string }
}

async function syncUser(db: SupabaseClient, userId: string): Promise<number> {
  const { data: sess } = await db.from('bank_sessions').select('*').eq('user_id', userId).maybeSingle()
  if (!sess) return 0
  const since = sess.last_sync ? new Date(Date.parse(sess.last_sync) - 5 * 86_400_000) : new Date(Date.now() - 90 * 86_400_000)
  const now = Date.now()
  let added = 0
  for (const acc of (sess.accounts ?? []) as { uid: string; name?: string; account_id?: { iban?: string } }[]) {
    const accountId = `eb-${acc.uid}`
    // balance
    let balance: number | null = null
    try {
      const b = await eb(`/accounts/${acc.uid}/balances`)
      const first = b.balances?.[0]?.balance_amount?.amount
      balance = first != null ? Number(first) : null
    } catch { /* some banks limit balance calls */ }
    const iban = acc.account_id?.iban
    await db.from('records').upsert({
      user_id: userId, tbl: 'accounts', id: accountId, updated_at: new Date(now).toISOString(), deleted_at: null,
      data: { id: accountId, name: acc.name ?? 'Conto', kind: 'conto', provider: 'banca', externalId: acc.uid, iban: iban ? `•••• ${iban.slice(-4)}` : undefined, balance, balanceAt: new Date(now).toISOString(), updatedAt: now },
    }, { onConflict: 'user_id,tbl,id' })

    // transactions (paginated)
    let cont: string | undefined
    do {
      const q = new URLSearchParams({ date_from: isoDay(since) })
      if (cont) q.set('continuation_key', cont)
      const page = await eb(`/accounts/${acc.uid}/transactions?${q}`)
      const rows = []
      for (const t of (page.transactions ?? []) as EbTxn[]) {
        const sign = t.credit_debit_indicator === 'DBIT' ? -1 : 1
        const amount = Math.abs(Number(t.transaction_amount.amount)) * sign
        const date = t.booking_date ?? t.value_date ?? t.transaction_date ?? isoDay(new Date())
        const counterparty = sign < 0 ? t.creditor?.name : t.debtor?.name
        const description = [counterparty, ...(t.remittance_information ?? [])].filter(Boolean).join(' · ') || 'Movimento'
        const hash = 'eb|' + (t.entry_reference ?? t.transaction_id ?? `${date}|${amount}|${description}`)
        const id = `eb-${(await sha1(accountId + hash)).slice(0, 24)}`
        rows.push({
          user_id: userId, tbl: 'txns', id, updated_at: new Date(now).toISOString(), deleted_at: null,
          data: { id, accountId, date, amount, description, counterparty, categoryId: null, categorizedBy: null, source: 'banca', hash, updatedAt: now },
        })
      }
      if (rows.length) {
        // ignoreDuplicates: never overwrite a movement you already categorized on the phone
        const { data, error } = await db.from('records').upsert(rows, { onConflict: 'user_id,tbl,id', ignoreDuplicates: true }).select('id')
        if (error) throw error
        added += data?.length ?? 0
      }
      cont = page.continuation_key || undefined
    } while (cont)
  }
  const lastSync = new Date(now).toISOString()
  await db.from('bank_sessions').update({ last_sync: lastSync }).eq('user_id', userId)
  await db.from('records').upsert({
    user_id: userId, tbl: 'settings', id: 'bank', updated_at: lastSync, deleted_at: null,
    data: { id: 'bank', value: { validUntil: sess.valid_until, lastSync, bankName: sess.bank_name ?? 'Intesa Sanpaolo' }, updatedAt: now },
  }, { onConflict: 'user_id,tbl,id' })
  return added
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const url = new URL(req.url)
  const path = url.pathname.split('/').pop()

  try {
    if (path === 'start' && req.method === 'POST') {
      const userId = await userFrom(req)
      if (!userId) return json({ error: 'Non autenticato' }, 401)
      const { bank = 'Intesa Sanpaolo', country = 'IT' } = await req.json().catch(() => ({}))
      const state = crypto.randomUUID()
      await admin.from('bank_auth').insert({ state, user_id: userId, bank_name: bank })
      const validUntil = new Date(Date.now() + 180 * 86_400_000).toISOString()
      const r = await eb('/auth', {
        method: 'POST',
        body: JSON.stringify({
          access: { valid_until: validUntil },
          aspsp: { name: bank, country },
          state,
          redirect_url: `${SUPABASE_URL}/functions/v1/bank/callback`,
          psu_type: 'personal',
        }),
      })
      return json({ url: r.url })
    }

    if (path === 'callback' && req.method === 'GET') {
      const code = url.searchParams.get('code')
      const state = url.searchParams.get('state')
      const err = url.searchParams.get('error')
      const page = (msg: string) =>
        new Response(`<!doctype html><meta name=viewport content="width=device-width,initial-scale=1"><body style="font-family:system-ui;padding:32px;color:#18222f"><h2>${msg}</h2><p>Puoi chiudere questa pagina e tornare su Life Hub.</p></body>`, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
      if (err || !code || !state) return page('Collegamento non completato')
      const { data: auth } = await admin.from('bank_auth').select('*').eq('state', state).maybeSingle()
      if (!auth) return page('Link scaduto: riprova dall’app')
      const s = await eb('/sessions', { method: 'POST', body: JSON.stringify({ code }) })
      await admin.from('bank_sessions').upsert({
        user_id: auth.user_id, session_id: s.session_id, valid_until: s.access?.valid_until ?? null, accounts: s.accounts ?? [], bank_name: auth.bank_name, last_sync: null,
      })
      await admin.from('bank_auth').delete().eq('state', state)
      const added = await syncUser(admin, auth.user_id)
      return page(`Banca collegata: ${added} movimenti importati`)
    }

    if (path === 'sync' && req.method === 'POST') {
      const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
      const body = await req.json().catch(() => ({}))
      if (token === SERVICE_KEY && body.all) {
        const { data: all } = await admin.from('bank_sessions').select('user_id')
        let added = 0
        for (const s of all ?? []) added += await syncUser(admin, s.user_id).catch(() => 0)
        return json({ added })
      }
      const userId = await userFrom(req)
      if (!userId) return json({ error: 'Non autenticato' }, 401)
      return json({ added: await syncUser(admin, userId) })
    }

    return json({ error: 'Percorso non valido' }, 404)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
