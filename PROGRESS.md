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
| 2 | Nutrizione e spesa | da fare |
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

## Punto di ripresa
Ultimo passo completato: fase 1 completa, build ok, 12/12 test verdi, schermate verificate.
Prossimo passo: FASE 2 — Nutrizione e spesa (NUT-01…05, 07, 12).
  1. Schema Dexie v2: foods, mealPlans, planMeals, planOptions, planOptionItems, weekMenus, menuSlots, shoppingLists, shoppingItems (+ aggiungerli a SYNCED_TABLES)
  2. Editor del piano (giorni tipo, pasti, gruppi di equivalenza) — NUT-01/02
  3. Import piano da PDF/foto con revisione (NUT-12): estrazione testo PDF lato client (pdfjs) + parser righe "alimento grammi"
  4. Planner settimanale + generazione automatica con regole di varietà (NUT-03, NUT-07), funzione pura testata
  5. Lista spesa aggregata per reparto, checklist offline (NUT-04, 05)
  6. Card "Pasti di oggi" nella dashboard Oggi

## Note tecniche
- Ogni tabella ha id (UUID), updatedAt, deletedAt (soft delete): obbligatorio per backup e sync.
- Allenamento oggi per l'acqua è manuale (chip in Acqua) finché la fase 3 non lo legge da sessioni/Health Connect.
- Il riga `settings/sync` (URL e chiave) non viene mai sincronizzata.

## Come riprendere
1. `cd lifehub && npm install`
2. `npm run dev` (web) · `npx vitest run` (test) · `npm run build`
3. Leggere "Punto di ripresa" qui sopra e proseguire dalla prima voce non spuntata.
