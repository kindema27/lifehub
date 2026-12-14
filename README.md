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
1. Crea un repository su GitHub e carica questa cartella (senza `node_modules`). Per farla scaricare agli amici vedi "Pubblicare l'app gratis".
2. La build parte da sola a ogni push su `main` (tab *Actions*, workflow "Android APK").
3. Scarica l'artefatto `lifehub-debug-apk`, copia `app-debug.apk` sul telefono e installalo
   (Android chiederà di consentire le installazioni da questa fonte).

**Opzione B — Android Studio**
1. `npm run build && npx cap sync android && npx cap open android`
2. Collega il telefono con il debug USB attivo e premi Run.

Al primo avvio concedi il permesso per le notifiche: servono per i promemoria dell'acqua.
Se i promemoria arrivano in ritardo, in Impostazioni Android → App → Life Hub consenti
"Sveglie e promemoria" e togli l'ottimizzazione della batteria.

## Versione web (iPhone e browser)

Il workflow **Versione web** (`.github/workflows/pages.yml`) pubblica l'app su GitHub Pages a ogni push su `main`: `https://<utente>.github.io/<repository>/`. Usa gli stessi segreti `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`, quindi account e dati sono gli stessi dell'app Android.

- Una volta sola: **Settings → Pages → Source: GitHub Actions**, poi **Actions → Versione web → Run workflow**.
- Su iPhone: aprire il link in Safari → Condividi → **Aggiungi alla schermata Home**. Si apre a tutto schermo e funziona anche offline (service worker `public/sw.js`, attivo solo con `VITE_WEB_PWA=1`).
- Non disponibili sul web: promemoria a orario con l'app chiusa, widget, Health Connect, vibrazione su iPhone.

## Pubblicare l'app gratis (APK su GitHub Releases)
Gli amici scaricano l'APK da un link, senza Play Store e senza account GitHub. Gli aggiornamenti si installano sopra la versione precedente e i dati restano; l'app avvisa da sola quando esce una versione nuova (home e Impostazioni → Aggiornamenti).

**Una volta sola**
1. Repository **pubblico** su GitHub (i file di un repository privato non si scaricano senza accesso). Nel codice non ci sono segreti: le chiavi stanno nei Secrets.
2. Crea la chiave di firma, sul PC (Java c'è già se hai Android Studio):
   `keytool -genkeypair -v -keystore lifehub.jks -alias lifehub -keyalg RSA -keysize 2048 -validity 10000`
   Conserva `lifehub.jks` e la password: senza la stessa chiave i telefoni rifiutano gli aggiornamenti. Non metterla nel repository.
3. Convertila in testo:
   - Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("lifehub.jks")) | Set-Clipboard`
   - Mac: `base64 -i lifehub.jks | pbcopy`
4. GitHub → Settings → Secrets and variables → Actions → New repository secret:
   `LIFEHUB_KEYSTORE_BASE64` (il testo copiato), `LIFEHUB_KEYSTORE_PASSWORD`, e per gli account `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.

**A ogni versione**
1. Alza `version` in `package.json` e `versionCode`/`versionName` in `android/app/build.gradle` (il `versionCode` deve sempre crescere).
2. Actions → **Rilascio** → Run workflow (oppure crea il tag `v1.9.0`).
3. Dopo ~5 minuti in Releases c'è `LifeHub-1.9.0.apk`. Il link da mandare agli amici è sempre lo stesso:
   `https://github.com/<utente>/<repository>/releases/latest`

**Installare sul telefono**: apri il link, scarica l'APK, aprilo e consenti "Installa app sconosciute" per il browser. Se Play Protect avvisa che l'app è sconosciuta: "Dettagli" → "Installa comunque".

Attenzione: le APK di prova del workflow "Android APK" sono firmate con una chiave diversa. Per passare alla versione di Releases va disinstallata una volta, e la disinstallazione cancella i dati sul telefono: prima crea un account (i dati vanno online) oppure fai il backup da Impostazioni → Backup.

## Provarla "in produzione"
1. Supabase pronto (sezione Account), segreti su GitHub, primo Rilascio.
2. Sul tuo telefono: disinstalla le APK di prova (dopo il backup), installa da Releases, crea l'account. In Supabase → Table Editor → `records` devono comparire le tue righe entro pochi secondi.
3. Un secondo telefono (o un amico): stesso link, crea il suo account. Controlla che non veda i tuoi dati e che i suoi compaiano in `records` con un altro `user_id`.
4. Accedi col tuo account su un secondo telefono: ritrovi i tuoi dati.
5. Sul telefono: notifiche dell'acqua e della mobilità con i pulsanti, widget, vibrazione nella sessione palestra e mobilità, gesto indietro, modalità aereo (l'app funziona e salva online al ritorno della rete).
6. Pubblica una versione con il numero più alto: in home deve comparire "Nuova versione"; installala sopra e controlla che i dati ci siano ancora.

**Verifica sviluppatore Android.** Google sta introducendo l'obbligo che le app installate sui telefoni Android certificati siano registrate da uno sviluppatore verificato, anche fuori dal Play Store: dal 30 settembre 2026 in alcune regioni, in tutti i paesi nel 2027 (developer.android.com/developer-identity). Per un'app tra amici basta l'account gratuito "distribuzione limitata" della Android Developer Console (fino a 20 dispositivi autorizzati, senza documento): registra lì il pacchetto `com.ema.lifehub` con la stessa chiave di firma `lifehub.jks`. Senza registrazione l'APK resta installabile con la procedura avanzata di Android o via ADB.

Limiti del piano gratuito di Supabase: il progetto va in pausa dopo una settimana senza nessun accesso (si riattiva dal sito) e il server email manda poche email all'ora, per questo conviene disattivare "Confirm email". Il Play Store invece richiede un account sviluppatore a pagamento (25 $ una tantum) e un test chiuso con almeno 12 tester per 14 giorni prima della pubblicazione.

## Google Watch (Health Connect)
Il Google Watch salva passi, allenamenti e sonno in Health Connect tramite l'app Fitbit / Pixel Watch.
Nell'app: Impostazioni → Google Watch → "Collega Health Connect" e concedi i permessi (passi, esercizio, sonno).
Health Connect è già presente da Android 14; sulle versioni precedenti si installa dal Play Store.
Gli allenamenti del watch contano nelle presenze e aggiungono l'acqua extra; quelli che si sovrappongono a una sessione registrata nell'app vengono ignorati.

## Account e salvataggio online (per te e gli amici)
Al primo avvio l'app chiede chi la usa. Ogni persona ha il suo profilo con i suoi dati separati; il telefono se lo ricorda, quindi l'accesso si fa una volta sola. Più persone possono stare sullo stesso telefono (Impostazioni → Account → Cambia utente).

- **Con account**: email e password, i dati vengono salvati online in automatico (all'avvio, pochi secondi dopo ogni modifica, quando l'app va in background, ogni 5 minuti) e si ritrovano su un altro telefono.
- **Senza account**: i dati restano solo sul telefono. Più avanti si può creare l'account da Impostazioni → Account e i dati vengono caricati online.

Per attivare gli account (una volta sola):
1. Crea un progetto gratuito su supabase.com, regione UE.
2. SQL Editor → incolla ed esegui `supabase/schema.sql` (ogni utente vede solo i propri dati: Row Level Security).
3. Authentication → Sign In / Providers → Email: attivo. Per far entrare subito gli amici disattiva "Confirm email"; se la lasci attiva, ricevono un'email di conferma (il server email gratuito di Supabase manda poche email all'ora).
4. GitHub → Settings → Secrets and variables → Actions → aggiungi `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (Project Settings → API). L'APK compilato da GitHub ha già il server dentro: gli amici installano e accedono, senza configurare nulla.
5. In alternativa, senza segreti: nella schermata iniziale "Account online: collega il server" e incolla URL e chiave.

La chiave `anon` è pubblica per natura: la protezione dei dati è data dalle regole RLS dello schema. Il backup JSON (Impostazioni → Backup) funziona anche senza account.

## Collegamento con la banca (Enable Banking, facoltativo)
Il modo più semplice resta importare l'estratto conto: Spese → Banca e import → "Scegli il file" (Excel .xlsx o CSV esportato da Intesa Sanpaolo).
Il collegamento automatico usa Enable Banking in **modalità ristretta** (gratuita): legge solo i conti collegati a mano nel loro pannello, quindi vale per i conti di chi gestisce il progetto, non per gli amici.

1. enablebanking.com → registrati → Control Panel → **API applications** → nuova applicazione **Production**.
   Redirect URL: `https://<PROJECT_REF>.supabase.co/functions/v1/bank/callback`. Scarica la chiave privata `.pem` e annota l'**Application ID**.
2. Sull'applicazione: **Activate by linking accounts** → Italia → Intesa Sanpaolo → login della banca. L'app diventa attiva in modalità ristretta.
3. Supabase → SQL Editor: esegui di nuovo tutto `supabase/schema.sql` (tabelle `bank_auth`, `bank_sessions` e i permessi della funzione).
4. Supabase → Account → **Access Tokens** → nuovo token.
5. GitHub → Settings → Secrets → Actions, nuovi segreti: `SUPABASE_ACCESS_TOKEN` (il token), `ENABLEBANKING_APP_ID`, `ENABLEBANKING_PRIVATE_KEY` (tutto il contenuto del `.pem`).
6. Actions → **Funzione banca** → Run workflow: installa la funzione `bank` e le passa le chiavi.
7. Nell'app, con l'account online: Spese → Banca e import → "Collega la banca", login Intesa, torna nell'app → "Aggiorna".
8. Facoltativo: aggiornamento giornaliero automatico con il blocco `cron.schedule` commentato in fondo a `schema.sql` (al posto della service_role key va la secret key `sb_secret_...`).

L'accesso dura fino a 180 giorni (dipende dalla banca); l'app avvisa quando sta per scadere.
Usa o il collegamento o l'import da file per lo stesso conto: i due metodi riconoscono i doppioni in modo diverso.
La funzione è scritta seguendo la documentazione di Enable Banking ma non è stata provata con un conto reale: al primo collegamento controlla che i movimenti arrivino corretti.

## Disegni degli esercizi
Le illustrazioni in `public/exercises/` vengono da [Everkinetic](https://github.com/everkinetic/data) e [Workout Guide](https://github.com/bryllim/workout-guide) di Bryl Lim, licenza CC BY-SA 4.0 (allineate, ridisegnate con una linea uniforme, con fotogrammi intermedi generati dal flusso ottico dove il movimento è riconoscibile, ricolorate e ritagliate; restano CC BY-SA 4.0, vedi `public/exercises/LICENSE.md`). Per rigenerarle: clona i due repository in `../ext` e lancia `python3 scripts/build_exercise_art.py ../ext` (serve `pip install opencv-python-headless scikit-image`); la scelta del disegno per ogni esercizio è in `scripts/exercise_art_map.json`.

## Widget e pulsanti nelle notifiche (Android)

- Widget: tieni premuto sulla Home → Widget → Life Hub. "+150 ml" e "Palestra fatta" segnano senza aprire l'app; gli altri pulsanti aprono l'app nel punto giusto (`lifehub://…`).
- I promemoria dell'acqua e delle scadenze sono programmati dal codice nativo (`android/app/src/main/java/com/ema/lifehub`) così i pulsanti "Bevuto", "Tra 30 min", "Fatto", "Domani" funzionano in background.
- Le azioni fatte fuori dall'app finiscono in una coda e vengono scritte nel database alla riapertura.
