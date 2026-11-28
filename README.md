# Life Hub

App personale per la vita quotidiana: Nutrizione, Allenamento, Corpo, Idratazione, Lavoro, Finanze, Vita e casa.
Specifiche: documento "Life Hub — Analisi funzionale app personale". Stato dello sviluppo: [PROGRESS.md](PROGRESS.md).

## Stack
React 19 + Vite + TypeScript · Tailwind 4 · Dexie (IndexedDB, funziona offline) · Capacitor 8 (Android) ·
Supabase (sincronizzazione facoltativa) · Recharts · Vitest.

## Comandi
```bash
npm install
npm run dev          # app nel browser (http://localhost:5173)
npx vitest run       # test dei calcoli
npm run build        # build web in dist/
npx cap sync android # copia la build nel progetto Android
```

## Installare l'app sul telefono Android

**Opzione A — GitHub (niente da installare sul PC)**
1. Crea un repository privato su GitHub e carica questa cartella (senza `node_modules`).
2. La build parte da sola a ogni push su `main` (tab *Actions*, workflow "Android APK").
3. Scarica l'artefatto `lifehub-debug-apk`, copia `app-debug.apk` sul telefono e installalo
   (Android chiederà di consentire le installazioni da questa fonte).

**Opzione B — Android Studio**
1. `npm run build && npx cap sync android && npx cap open android`
2. Collega il telefono con il debug USB attivo e premi Run.

Al primo avvio concedi il permesso per le notifiche: servono per i promemoria dell'acqua.
Se i promemoria arrivano in ritardo, in Impostazioni Android → App → Life Hub consenti
"Sveglie e promemoria" e togli l'ottimizzazione della batteria.

## Google Watch (Health Connect)
Il Google Watch salva passi, allenamenti e sonno in Health Connect tramite l'app Fitbit / Pixel Watch.
Nell'app: Impostazioni → Google Watch → "Collega Health Connect" e concedi i permessi (passi, esercizio, sonno).
Health Connect è già presente da Android 14; sulle versioni precedenti si installa dal Play Store.
Gli allenamenti del watch contano nelle presenze e aggiungono l'acqua extra; quelli che si sovrappongono a una sessione registrata nell'app vengono ignorati.

## Sincronizzazione con Supabase (facoltativa)
1. Crea un progetto gratuito su supabase.com, regione UE.
2. SQL Editor → incolla ed esegui `supabase/schema.sql`.
3. Authentication → Providers → Email: attivo. Nel template "Magic Link" usa `{{ .Token }}` così l'email contiene il codice a 6 cifre.
4. Nell'app: Impostazioni → Sincronizzazione → URL del progetto e chiave `anon` (Project Settings → API) → email → codice.

I dati restano sempre sul telefono: il cloud è una copia. Il backup JSON (Impostazioni → Backup) funziona anche senza Supabase.

## Collegamento con la banca (Enable Banking, facoltativo)
Il modo più semplice resta importare l'estratto conto: Finanze → Banca e import → "Scegli il file" (Excel .xlsx o CSV esportato da Intesa Sanpaolo).
Per l'aggiornamento automatico:
1. Registrati su enablebanking.com → Control Panel → crea un'applicazione **Production**; come redirect URL metti
   `https://<PROJECT_REF>.supabase.co/functions/v1/bank/callback`. Scarica la chiave privata (.pem).
2. Collega il tuo conto Intesa con "Activate by linking accounts": l'app diventa attiva in modalità ristretta (gratuita, solo i tuoi conti).
3. Nel progetto Supabase: esegui di nuovo `supabase/schema.sql` (aggiunge le tabelle `bank_auth` e `bank_sessions`).
4. Con la Supabase CLI:
   ```bash
   supabase secrets set ENABLEBANKING_APP_ID=<id-app> ENABLEBANKING_PRIVATE_KEY="$(cat chiave.pem)"
   supabase functions deploy bank --no-verify-jwt
   ```
5. Nell'app (con la sincronizzazione attiva): Finanze → Banca e import → "Collega la banca", accedi a Intesa e torna nell'app → "Aggiorna".
6. Facoltativo: aggiornamento giornaliero automatico con il blocco `cron.schedule` commentato in fondo a `schema.sql`.

L'accesso dura fino a 180 giorni (dipende dalla banca); l'app avvisa quando sta per scadere.
Usa o il collegamento o l'import da file per lo stesso conto: i due metodi riconoscono i doppioni in modo diverso.
La funzione è scritta seguendo la documentazione di Enable Banking ma non è stata provata con un conto reale: al primo collegamento controlla che i movimenti arrivino corretti.

## Widget e pulsanti nelle notifiche (Android)

- Widget: tieni premuto sulla Home → Widget → Life Hub. "+150 ml" e "Palestra fatta" segnano senza aprire l'app; gli altri pulsanti aprono l'app nel punto giusto (`lifehub://…`).
- I promemoria dell'acqua e delle scadenze sono programmati dal codice nativo (`android/app/src/main/java/com/ema/lifehub`) così i pulsanti "Bevuto", "Tra 30 min", "Fatto", "Domani" funzionano in background.
- Le azioni fatte fuori dall'app finiscono in una coda e vengono scritte nel database alla riapertura.
