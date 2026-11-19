# Life Hub — avanzamento sviluppo

Documento di riferimento: "Life Hub — Analisi funzionale app personale" (Claude Doc).
Stack: React 19 + Vite + TypeScript + Tailwind 4, Dexie (IndexedDB, offline-first), Capacitor 8 Android,
Supabase (sync opzionale, tabella generica `records`), Recharts.

## Decisioni prese (dal documento, sezione 11)
- Android; app Capacitor (le notifiche programmate dell'acqua non sono affidabili in una web app)
- Promemoria acqua 09:00–23:00, dose 150 ml
- Backend: Supabase gratuito (UE). Banca: Intesa Sanpaolo, una carta (Enable Banking, fase 4)
- Lavoro: nomi clienti semplificati, nessun riferimento ufficiale
- Kcal/macro: non servono, basta l'aderenza al piano. Piano nutrizionista: arriverà, va importato (NUT-12)
- Macroarea 7 "Vita e casa": sì

## Stato
| Fase | Contenuto | Stato |
| --- | --- | --- |
| 1 | Fondamenta, Corpo, Idratazione | FATTA (v0.1.0) — da provare sul telefono |
| 2 | Nutrizione e spesa | FATTA (v0.2.0) — prototipo web pubblicato, da provare |
| 3 | Allenamento, Lavoro, Google Watch (Health Connect) | da fare |
| 4 | Finanze e scadenze | da fare |
| 5 | SHOULD/COULD | da fare |

## Fase 1 — checklist
- [x] Scaffold progetto, dipendenze, Tailwind, test (vitest)
- [x] Schema Dexie v1 (settings, weights, waterLogs, dayMeta) + soft delete
- [x] Calcoli puri + test: BMI/classi OMS, media mobile 7gg, variazioni, kg/settimana, obiettivo acqua, promemoria adattivi
- [x] Notifiche locali (Capacitor, canale "water", azione "+150 ml") + fallback web solo ad app aperta
- [x] Backup/ripristino JSON (X-02), merge per updatedAt
- [x] Sync Supabase: supabase/schema.sql (tabella generica `records` + RLS), login con codice email, push/pull
- [x] UI: Oggi (X-01 base), Corpo (BODY-01…05), Acqua (H2O-01…06, 08 + storico 7 gg), Aree, Impostazioni
- [x] Progetto Android (com.ema.lifehub), permessi notifiche/sveglie, icone, tasto indietro
- [x] Workflow GitHub Actions per l'APK (l'SDK Android non è raggiungibile da questo ambiente)
- [ ] Verifica su telefono reale (notifiche programmate, azione dalla notifica, riavvio del telefono)

## Fase 2 — checklist
- [x] Schema Dexie v2: plans (documento unico con giorni → pasti → opzioni → alimenti con equivalenze), weekMenus, shoppingLists, foods (override reparto)
- [x] Logica pura + test (25/25 verdi in totale): catalogo alimenti (reparto, fonte proteica, stagione, colore), parser del piano, generatore settimana con varietà, lista spesa aggregata
- [x] NUT-01/02 editor del piano con gruppi "oppure" e mappa giorni della settimana
- [x] NUT-12 import da PDF (pdf.js, offline), foto (Tesseract, scarica il modello italiano la prima volta), testo incollato → bozza → editor
- [x] NUT-03 planner settimanale con navigazione settimane, cambio opzione, alternativa singola, blocco pasti
- [x] NUT-07 generazione automatica: rotazione (default 3 giorni), pranzo ≠ cena, obiettivi per fonte proteica, stagionalità, colori, esclusi/preferiti, motivazioni visibili
- [x] NUT-04/05 lista spesa per reparto, da oggi o tutta la settimana, voci manuali, spunte offline, cambio reparto memorizzato
- [x] Card "Pasti di oggi" nella dashboard; voce "Cibo" nella barra in basso; Impostazioni da Aree e dall'icona in Oggi
- [x] Piano di esempio per provare (non è un piano medico)
- [ ] Prova su telefono con il PDF reale del nutrizionista (adattare il parser al suo formato)

## Punto di ripresa
Ultimo passo completato: fase 2 completa (v0.2.0), build ok, 25/25 test verdi, flussi verificati in browser headless.
Prossimo passo: FASE 3 — Allenamento, Lavoro e Google Watch.
  1. Schema Dexie v3: exercises, workoutTemplates, workoutSessions (serie dentro la sessione), tasks, workLogs (+ SYNCED_TABLES)
  2. Allenamento: libreria esercizi, schede A/B/C (GYM-01/02), sessione live con timer recupero e carichi precompilati (GYM-03)
  3. Presenze heatmap + streak + obiettivo frequenza (GYM-04/05), progressi con 1RM Epley e suggerimento progressione (GYM-06/07)
  4. Health Connect (plugin Capacitor) per passi, allenamenti e sonno dal Google Watch (GYM-10, X-08); alimenta l'extra acqua (H2O-05) al posto dei chip manuali
  5. Lavoro: task con giorno/priorità/tag generici, vista lun–ven, riporto automatico, vista Oggi, sottotask, log giornaliero (WORK-01…04, 06, 07)

## Note tecniche
- Ogni tabella ha id (UUID), updatedAt, deletedAt (soft delete): obbligatorio per backup e sync.
- Allenamento oggi per l'acqua è manuale (chip in Acqua) finché la fase 3 non lo legge da sessioni/Health Connect.
- La riga `settings/sync` (URL e chiave) non viene mai sincronizzata.

## Come riprendere
1. `cd lifehub && npm install`
2. `npm run dev` (web) · `npx vitest run` (test) · `npm run build`
3. Leggere "Punto di ripresa" qui sopra e proseguire dalla prima voce non spuntata.

- Nutrizione: un piano è un unico record (giorni/pasti/opzioni annidati); il menu salva per ogni pasto optionId + scelta per ogni gruppo di equivalenza (picks).
- Bundle grande (~1 MB): pdf.js e Tesseract sono caricati solo quando servono.
