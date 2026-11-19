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

## Sincronizzazione con Supabase (facoltativa)
1. Crea un progetto gratuito su supabase.com, regione UE.
2. SQL Editor → incolla ed esegui `supabase/schema.sql`.
3. Authentication → Providers → Email: attivo. Nel template "Magic Link" usa `{{ .Token }}` così l'email contiene il codice a 6 cifre.
4. Nell'app: Impostazioni → Sincronizzazione → URL del progetto e chiave `anon` (Project Settings → API) → email → codice.

I dati restano sempre sul telefono: il cloud è una copia. Il backup JSON (Impostazioni → Backup) funziona anche senza Supabase.
