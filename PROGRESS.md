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
| 3 | Allenamento, Lavoro, Google Watch (Health Connect) | FATTA (v0.4.0) — da provare sul telefono |
| 4 | Finanze e scadenze | FATTA (v0.4.0) — banca da provare con il conto reale |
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

## Nuova grafica (v0.4)
- Font inclusi nell'app: Bricolage Grotesque (titoli e numeri) + Figtree (testo); palette fredda (#eef1f5 / #18222f)
- Testata a tutta larghezza nel colore dell'area con foglio sovrapposto; barra in basso a pillola scura
- Barra: Oggi · Cibo · Palestra · Lavoro · Altro (Corpo, Acqua, Finanze, Vita e casa, Impostazioni da "Altro" e dalla home)
- Home nuova: riepilogo del giorno nella testata, pasti, acqua, allenamento, lavoro, peso, spese del mese, scadenze

## Fase 3 — checklist
- [x] DB v3: exercises, templates, sessions, healthDays, tasks, workLogs (+ tabelle fase 4)
- [x] GYM-01/02 schede con esercizi, serie, ripetizioni, carico, recupero; libreria di 30 esercizi
- [x] GYM-03 sessione live: carichi precompilati, timer di recupero con notifica, aggiungi serie/esercizi
- [x] GYM-04/05 presenze (heatmap 18 settimane), serie di settimane, obiettivo settimanale
- [x] GYM-06/07 progressi con massimale stimato (Epley), record, suggerimento +kg quando chiudi tutte le serie
- [x] GYM-10 / X-08 Health Connect (@capgo/capacitor-health): passi, sonno, allenamenti del watch → sessioni; minSdk 26
- [x] H2O-05 automatico: i minuti di allenamento del giorno (app + watch) alzano l'obiettivo d'acqua
- [x] WORK-01…04, 06, 07: attività con priorità/tag/scadenza, vista Oggi, settimana lun–ven (sposta con i giorni), riporto automatico, passi, diario
- [ ] Prova su telefono: permessi Health Connect, dati reali del Google Watch

## Fase 4 — checklist
- [x] DB v3: accounts, txns, categories, rules, budgets, deadlines; 10 macro-categorie + sottocategorie, 60 regole di partenza
- [x] FIN-02 import Excel/CSV con riconoscimento colonne (formato Intesa e generici), doppioni saltati
- [x] FIN-04/05 categorie a due livelli, regole + memoria delle scelte manuali, "applica ai simili", crea regola
- [x] FIN-06 report mensile per area con confronto sul mese prima; FIN-08 budget con allerta 80%; FIN-09 ricorrenti/abbonamenti
- [x] FIN-01/03/07 funzione Supabase `supabase/functions/bank` (Enable Banking, modalità ristretta), avviso scadenza consenso
- [x] X-05 scadenze auto/casa/documenti con ripetizione e notifiche
- [ ] Prova con il conto Intesa reale (funzione banca non ancora provata dal vivo)

## Lavoro v0.5 — pianificatore automatico (richiesta dopo la v0.4)
- [x] Attività con ore previste, ore fatte, scadenza, "non prima del", priorità, cliente/progetto, passi
- [x] Impegni fissi (riunioni/call, anche settimanali) che bloccano il calendario; orario di lavoro e pausa configurabili
- [x] `src/work/schedule.ts`: pianificazione per scadenza più vicina poi priorità, a blocchi da 15 min nelle ore libere; stati fatta / scaduta / in ritardo / a rischio / in linea / senza scadenza (test inclusi)
- [x] Viste: Calendario stile Teams (settimana o 3 giorni, blocchi colorati per stato, riunioni, linea dell'ora attuale), Gantt 3 settimane (barre per giorno, rombo = scadenza), Attività raggruppate per stato, Diario
- [x] Scheda attività: "Ho lavorato +0,5/+1/+2 h", segna come finita, fine prevista e margine/ritardo
- [x] Home: blocchi di lavoro di oggi + avviso sulle attività che finiranno dopo la scadenza
- Nota: il vecchio campo `day` (v0.4) resta nei dati ma non è più usato

## v0.6 — Relax, ricettario, grafica (richiesta del 26/11)
- [x] Grafica: titoli grandi su fondo chiaro, pannello hero nel colore dell'area, schede senza bordi con ombra morbida (`.surface`), controlli segmentati stile iOS, barra in basso in vetro smerigliato, anelli di attività in home (acqua, palestra, relax), pagina "Altro" a icone
- [x] Fix: "Salva piano" ora è una barra flottante sopra la navigazione, visibile solo con modifiche non salvate (prima era attaccata alla barra)
- [x] Ricettario (`src/recipes`): 281 ricette originali per 1 porzione, composte da basi × condimenti, proteine × cotture, bowl, più ricette scritte a mano (colazioni, spuntini, zuppe, contorni, dolci). Ricerca, filtri a chip (pasto, veloci, stagione, vegetariane, vegane, proteiche, tipo, preferite, mie), "Per oggi dal tuo piano", porzioni, aggiungi alla spesa, "si abbina a"
- [x] Collegamento al piano: "Ricette con questi alimenti" su ogni pasto, "Usa per il pranzo di …" salva la ricetta sul pasto (MenuSlot.recipeId)
- [x] Ricette proprie: crea/modifica/elimina, "Incolla una ricetta" che riconosce titolo, ingredienti e passaggi (tabella myRecipes, sincronizzata)
- [x] Relax (`src/relax`, `pages/relax`): percorso di 14 tappe, 5 respirazioni guidate con cerchio animato, suono e vibrazione (lento 4-6, quadrato, 4-7-8, coerenza cardiaca, sospiro fisiologico), 5-4-3-2-1, giochi Bolle / Giardino zen / Lucciole / Mandala, minuti al giorno e giorni di fila (tabella relaxLogs)
- DB v5: myRecipes, relaxLogs. Test: 56/56

## v0.7 — scorciatoie e nuovi giochi (richiesta del 26/11)
- [x] Icona Impostazioni a ingranaggio
- [x] Pulsante + globale al centro della barra in basso (`src/QuickAdd.tsx`): bicchiere d'acqua (un tocco), allenamento fatto (tipo + durata), inizia scheda, peso, attività di lavoro (titolo, ore, scadenza), voce nella lista della spesa, spesa in contanti (importo, descrizione, categoria), respira 1 minuto, scadenza casa, nuova ricetta. Conferma con un messaggio in basso. Tolto il + che c'era solo in Lavoro
- [x] Barra in basso: Oggi, Cibo, +, Lavoro, Altro (Palestra resta in Altro, in home e nel +)
- [x] Giochi nuovi su canvas: Stagno di koi (ispirato a Zen Koi: tocchi l'acqua, cade il cibo e i pesci arrivano), Seta (ispirato a weavesilk.com: fili di luce con simmetria e specchio), Sfumature (ispirato a I Love Hue: riordina una sfumatura, livelli via via più difficili, logica in `src/relax/hue.ts` con test), Lanterne (lanterne che salgono sopra un lago al tramonto, con riflessi)
- Test: 60/60

## v0.8 — Sport, Gantt, widget (richiesta del 28/11)
- [x] Area "Sport" (prima Palestra), Palestra come sport predefinito; altri sport: corsa, camminata, bici, calcetto, nuoto, padel (`SPORTS` in `gym/logic.ts`, campo `sport` sulle sessioni)
- [x] Tab "Sessione": cronometro dell'allenamento in corso, ora di inizio e di fine modificabili, ora di ogni serie (`SetLog.at`), tempi per esercizio, serie a tempo con cronometro per cardio e plank (`SetLog.sec`), recupero; "Termina allenamento" salva la fine
- [x] "Segna come già fatto" con durata abituale calcolata dalle ultime sessioni
- [x] Barra in basso: Oggi, Cibo, Sport, +, Lavoro, Spese, Altro
- [x] Lavoro: a pari scadenza e priorità il Gantt mette prima l'attività inserita prima (`Task.createdAt`, DB v6 con migrazione)
- [x] Widget Android (`LifeHubWidget.java`, `res/layout/widget_lifehub.xml`): acqua con "+150 ml", sport con "Palestra fatta", prossimo blocco di lavoro, prossima scadenza, scorciatoie Peso / Respira / + Altro. Tema chiaro e scuro
- [x] Promemoria nativi con pulsanti che funzionano senza aprire l'app (`Reminders`, `Notifs`, `QuickActionReceiver`): acqua "Bevuto 150 ml" / "Tra 30 min", scadenze "Fatto" / "Domani". Riarmati dopo il riavvio (`BootReceiver`)
- [x] Plugin `LifeHub` (setWidget, takeActions, schedule) + coda delle azioni applicata al database all'apertura (`src/native/widget.ts`), link `lifehub://…`
- [x] Anteprima del widget in Impostazioni → Widget e notifiche
- Codice Java verificato solo in compilazione su classi finte (qui manca l'SDK Android): la prova vera è la build su GitHub e il telefono
- Test: 68/68

## v0.9 — sessione guidata in palestra (richiesta del 28/11)
- [x] Fix: aggiungere esercizi a un allenamento senza scheda non funzionava sul telefono (la lista dei risultati finiva sotto la tastiera e la barra in basso). Ora c'è un selettore a tutto schermo con ricerca, gruppi muscolari e "Crea esercizio"
- [x] Ogni serie ha il suo cronometro: ▶ Inizia / ■ Fine serie, ora di inizio e fine salvate (`SetLog.startAt`, `at`, `sec`); inizio e fine di ogni esercizio
- [x] A fine serie parte da solo il recupero; a fine recupero vibrazione (nativa, `LifeHub.vibrate`, permesso VIBRATE) + suono + notifica se l'app è in background; poi "Inizia" sulla serie successiva
- [x] Recupero standard impostabile nella sessione, e per singolo esercizio (`SessionExercise.restSec`); +15 s e "Inizia ora" durante il recupero
- [x] Per ogni esercizio: ripetizioni, peso (si copia sulle serie successive), note, serie in più o in meno, togli esercizio
- [x] Barra in basso sempre a portata: serie in corso, recupero con barra, prossimo esercizio
- [x] Inizio: scegli una scheda o "Nuova scheda". Fine: salva la scheda (nome proposto), aggiorna quella usata se l'hai cambiata, salva come nuova o lascia com'è / scarta
- Test: 71/71

## v1.0 — restyle "aesthetic" (richiesta del 28/11)
- [x] Ogni sezione è un "mondo" illustrato con lo stesso stile: paesaggio a strati in SVG generato dal codice (`src/art/Landscape.tsx`, `src/art/scenes.ts`) che sfuma nello sfondo della pagina. Oggi = alba sul lago con ciliegi, Cibo = prati, Ricette = campi dorati, Sport = tramonto in vetta, Corpo = dune rosa, Acqua = laguna, Lavoro = crepuscolo lilla, Spese = scogliere, Casa = colline con la casetta, Relax = notte con luna, Aree/Impostazioni = pietra e salvia
- [x] Schede in vetro smerigliato (`.surface`), fascia in vetro scuro tinto col colore della sezione (`.glass-band`), barra in basso in vetro con il + sfumato nei colori della sezione aperta
- [x] Font dei titoli: Outfit; titoli nel tono scuro della sezione
- [x] Pagina "Tutte le aree" con un'anteprima del paesaggio di ogni sezione
- Riferimenti: le 3 immagini dell'utente (paesaggi pastello illustrati, vetro neutro salvia, vetro iridescente lilla) + ricerca su glassmorphism e app di benessere con illustrazioni pastello

## v1.1 — sezione "Da fare" (richiesta del 2/12)
- [x] Nuova area "Da fare" (`/todo`, `src/todo/`, tabella `todos`, DB v7, inclusa in backup e sincronizzazione): cose personali staccate dal lavoro, solo titolo e giorno facoltativo
- [x] Lista: In ritardo, Oggi, Domani, Prossimi giorni, Quando capita, Fatte (con "Svuota"); tocchi il testo per rinominare, cambiare giorno o eliminare
- [x] Calendario mensile (da lunedì) con pallini per giorno (rossi se in ritardo), lista e aggiunta per il giorno scelto
- [x] Aggiunta rapida che capisce "domani", "dopodomani", "sabato", "il 12", "il 15/1" alla fine del testo
- [x] Scheda "Da fare oggi" nella home, scorciatoia nel + e tessera in "Tutte le aree"; mondo illustrato "Limonaia"
- Test: 76/76

## v1.2 — rifiniture (richiesta del 2/12)
- [x] Barra in basso: due metà uguali attorno a uno spazio fisso, il + è sempre esattamente al centro e sporge sopra la barra
- [x] Linguette delle sottosezioni (Sport, Cibo, Lavoro, Spese, Da fare) fisse in alto mentre scorri; una sessione aperta dalla cronologia ora resta dentro Sport con le linguette (prima era una pagina a parte senza)
- [x] Paesaggi più definiti e meno geometrici: rilievi da rumore frattale (montagne con creste irregolari e neve sulle cime, colline morbide e irregolari), luce sul profilo, foschia tra i piani, sole sfumato, paesaggio più in vista
- [x] Riprendi un allenamento terminato oggi (Sessione → "Oggi hai già fatto" → Riprendi, o dalla sessione aperta): il cronometro continua dall'ora di inizio
- [x] Sfumature infinito: dopo le prime 6 tavolozze ogni livello ne genera una nuova (OKLCH, colori armoniosi e distinguibili), griglie fino a 7×10 a rotazione
- Test: 79/79

## v1.3 — foto e sezioni nascondibili (richiesta del 4/12)
- [x] Sfondi con foto vere libere da Unsplash (licenza Unsplash: uso libero, anche senza citazione; i crediti sono comunque in Impostazioni → Sfondi). Una per sezione, colorata con la stessa ricetta pastello (`scripts/grade-photos.py`: desaturazione, velatura nel colore della sezione, schiarita), in `public/scenes/*.webp` (~580 KB in tutto). Velo in alto per leggere il titolo
- [x] Impostazioni → Sezioni: interruttore per Cibo, Ricette, Sport, Corpo, Acqua, Lavoro, Spese, Casa, Da fare, Relax (`src/sections.ts`, impostazione `sections.hidden`). Una sezione spenta sparisce da: barra in basso (si riempie con la prossima sezione visibile), Tutte le aree, home (anelli, schede), +, widget (righe nascoste in `LifeHubWidget.java`), linguetta Ricette in Cibo, promemoria (acqua, scadenze). Aprendo un vecchio link compare "Sezione nascosta" con "Mostra di nuovo"
- [x] Fix: il foglio del + restava aperto cambiando pagina
- Test: 81/81

## v1.4 — rifiniture (richiesta del 4/12)
- [x] Tolta la scelta Foto/Illustrati: sempre foto (rimossi `art/Landscape.tsx` e l'impostazione `look`); crediti delle foto in piccolo in fondo alle Impostazioni
- [x] Ogni cambio di pagina riporta in cima (`ScrollToTop` in `App.tsx`)
- [x] + della barra rifatto: cerchio pieno dentro la barra, senza anello bianco e senza sporgere
- Test: 81/81

## v1.5 — selettore di cibo, calorie e macro (richiesta del 4/12)
- [x] Banca dati di ~275 alimenti semplici con kcal, proteine, carboidrati e grassi per 100 g e peso del pezzo (uovo, banana, piadina…) in `src/food/foods.ts`; valori indicativi CREA/USDA, pasta/riso/legumi secchi a peso crudo. Riconosce i nomi del piano del nutrizionista ("bistecca di pollo", "spaghetti", "verdure di stagione")
- [x] "+ Aggiungi cibo" in ogni pasto (Oggi e Settimana): selettore a tutto schermo con ricerca, categorie, usati di recente, linguette Alimenti/Ricette; quantità in grammi o pezzi con −/+ e scelte rapide, kcal e macro dal vivo; "Crea alimento" dall'etichetta (tabella `myFoods`, DB v8). Tocchi un cibo aggiunto per cambiare quantità o toglierlo
- [x] Pasti salvati per giorno (tabella `mealLogs`, inclusa in backup e sync); funziona anche senza piano: Cibo mostra sempre le linguette e il piano si imposta da "Piano"
- [x] Totale del giorno con proteine/carboidrati/grassi e obiettivi facoltativi; kcal per riga del piano, totale per pasto, kcal per giorno in Settimana e nella scheda "Pasti di oggi" della home
- [x] La spesa include i cibi aggiunti e le ricette aggiunte (ingredienti × porzioni)
- [x] Ricette: da 281 a 498 (colazioni componibili, nuovi primi e secondi, bowl, piadine e toast, vellutate e zuppe, insalate, contorni, spuntini). Ogni ricetta mostra kcal e macro per ingrediente, totale e a porzione; "Aggiungi a un pasto"; etichetta "Leggera" (≤450 kcal) e "Proteica" (≥25 g); kcal e proteine nell'elenco
- [x] Editor ricette: cerca un alimento e aggiungilo, valori a porzione dal vivo, avviso per ingredienti non riconosciuti
- [x] Fix: le dimensioni del testo di pulsanti e campi ora rispettano lo stile (la regola `font: inherit` è in `@layer base`)
- Test: 88/88

## v1.6 — spesa a tempo, consigli per pasto, tasto indietro (richiesta del 5/12)
- [x] Spesa: i pasti già passati non entrano più in lista, contando anche l'ora (`isPastMeal`, `MEAL_END` in `nutrition/types.ts`: colazione finita alle 10, spuntino 11:30, pranzo 14:30, merenda 17:30, cena 21:30). La lista si ricalcola ogni volta che apri Spesa o torni nell'app; le voci spuntate e quelle a mano restano
- [x] Spesa: "Solo oggi" (al posto di "Da oggi"), "Settimana", "2 settimane" (settimana in corso + la successiva; se il menu della prossima settimana manca viene creato). Campo `range` in `shoppingLists`
- [x] Ricerca nel selettore di cibo: prima i cibi tipici del pasto ("Consigliati per colazione": latte, yogurt, avena, fette biscottate, frutta… / pranzo e cena: carne, pesce, pasta, riso, legumi, verdure / spuntino e merenda: yogurt, frutta, frutta secca, crackers…), anche quando cerchi; nelle Ricette prima quelle adatte al pasto (`mealFit` in `food/meals.ts`)
- [x] Tasto/gesto indietro di Android: chiude prima il foglio o il selettore aperto (`lib/back.ts`), poi torna alla schermata precedente; dalla home manda l'app in background. Esc fa lo stesso sul web
- Test: 89/89

## v1.7 — Mobilità contro la sedentarietà (richiesta del 7/12)
- [x] Nuova linguetta Sport → Mobilità: pause di oggi (es. 11:00 · 15:00 · 17:00, saltata/fatta/prossima), "Seduto da…", routine consigliata (quella fatta meno di recente; filtro "Senza alzarmi"), "L'ho fatta per conto mio"
- [x] 7 routine da 2–7 minuti con 25 esercizi spiegati (collo, spalle, schiena, anche, gambe, polsi, occhi, circolazione) in `src/mobility/routines.ts`
- [x] Sessione guidata a tutto schermo (`/allenamento/mobilita/:id`): conto alla rovescia ad anello, lato destro/sinistro, vibrazione e suono a ogni cambio, pausa/avanti/indietro, schermata finale; registra la pausa (tabella `mobility`, DB v9)
- [x] Promemoria ogni 1 h / 1 h ½ / 2 h / 2 h ½ negli orari di lavoro (impostazioni di Lavoro, salta il pranzo) o in orari tuoi; una pausa fatta prima fa saltare quella notifica. Notifica nativa (gruppo `mobility`): tocco = apre la routine, "Fatto" la segna senza aprire l'app, "Tra 15 min". Riprogrammati all'avvio, al ritorno nell'app e cambiando orari di lavoro
- [x] Home: riga Mobilità nella scheda Sport; "+": "Pausa mobilità"
- Test: 93/93. Java compilato contro stub; notifiche e vibrazione da provare sul telefono

## v1.8 — Accesso iniziale e più utenti (richiesta del 7/12)
- [x] Schermata iniziale (`pages/Welcome.tsx`): "Chi sei?" con i profili salvati sul telefono, "Accedi" / "Crea account" (email e password, Supabase Auth), "Prova senza account" (profilo locale). Dopo la prima volta l'app si apre direttamente: sessione salvata per profilo (`lifehub-auth-<id>`)
- [x] Profili del telefono in localStorage (`account/profiles.ts`); ogni profilo ha il suo database IndexedDB (`lifehub-<id>`). I dati di prima (database `lifehub`) vanno al primo profilo creato. Cambio utente = riavvio sull'altro database
- [x] Salvataggio online automatico per i profili con account (`account/autosync.ts`): all'avvio, 8 s dopo ogni modifica (hook Dexie), al ritorno/uscita dall'app, ogni 5 min, quando torna la rete. Stato in Impostazioni → Account ("Salvato online alle…", "Salva ora")
- [x] Impostazioni → Account: avatar, stato, "Crea account" per portare online un profilo locale, "Cambia utente", "Esci da questo telefono" (dati restano online) / "Elimina profilo" (doppio tocco). Avatar anche in home
- [x] Server degli account: dal build (`VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`, segreti GitHub nel workflow) o inserito a mano nella schermata iniziale; README aggiornato
- Test: 97/97. Accesso con un vero progetto Supabase da provare (serve il progetto con `schema.sql`)

## v1.8.1 — Pubblicazione gratuita (richiesta dell'8/12)
- [x] Workflow GitHub **Rilascio** (`.github/workflows/release.yml`): APK firmato sempre con la stessa chiave (segreti `LIFEHUB_KEYSTORE_BASE64`, `LIFEHUB_KEYSTORE_PASSWORD`) pubblicato in Releases come `LifeHub-<versione>.apk`; `build.gradle` firma il release se trova la chiave
- [x] Controllo aggiornamenti nell'app Android (`lib/update.ts`): legge l'ultima Release del repository (`VITE_GITHUB_REPO` dal workflow), banner "Nuova versione" in home e scheda Aggiornamenti in Impostazioni; versione mostrata da `package.json`
- [x] README: "Pubblicare l'app gratis", "Provarla in produzione" (checklist), verifica sviluppatore Android 2027 (account gratuito a distribuzione limitata, 50 dispositivi)
- Test: 98/98

## v1.9 — Animazioni degli esercizi e libreria palestra (richiesta del 9/12)
- [x] Motore di pittogrammi animati (`src/anim/figure.tsx`): omino 2D di lato o di fronte mosso da angoli delle articolazioni tra fotogrammi, con attrezzi (bilanciere, manubri, kettlebell, panche, cavi, sbarre, macchine, tappetino…); rispetta "riduci movimento". Foglio di controllo: `#/dev/anim?set=gym|mob`
- [x] Mobilità: ogni esercizio parte da una schermata ferma con animazione, spiegazione e durata; il timer parte solo premendo **Start**. Il secondo lato parte da solo dopo 4 s ("Cambia lato"), con l'animazione specchiata. Animazione anche durante il timer; miniature nell'elenco delle routine
- [x] Palestra: 86 esercizi comuni con gli attrezzi delle palestre pubbliche (`src/gym/guide.ts`: muscolo, attrezzo, 2–3 passaggi, errore da evitare, sinonimi) e un'animazione per ognuno (`src/anim/gym.tsx`). Quelli mancanti vengono aggiunti alla libreria (non ripristina quelli cancellati)
- [x] Popup "Come si fa" toccando il nome nelle schede, nell'editor della scheda, nella sessione e nel selettore esercizi; la linguetta Esercizi è una libreria con miniature
- Test: 101/101

## v1.10 — Disegni veri degli esercizi (richiesta del 9/12)
- [x] Tolto l'omino animato: ora ogni esercizio usa illustrazioni disegnate a mano con licenza libera (CC BY-SA 4.0) da **Everkinetic** e **Workout Guide** di Bryl Lim. 2–3 posizioni per esercizio che si alternano con dissolvenza (`src/anim/art.tsx`), specchiate per il lato sinistro
- [x] 103 disegni (86 palestra + 17 mobilità) in `public/exercises/*.webp` (3,3 MB), generati da `scripts/build_exercise_art.py` con la mappa `scripts/exercise_art_map.json` (fonti clonate in `../ext`); ricolorati e ritagliati. Licenza in `public/exercises/LICENSE.md`, crediti in Impostazioni e sotto ogni disegno
- [x] Mobilità rifatta con esercizi che hanno un disegno: 17 esercizi e 7 routine (nuove: "Da seduto", "Alzati e muoviti", "Forza leggera"; tolta "Polsi e mani" perché senza disegni adatti)
- [x] Tolto "Box jump" dal catalogo (nessun disegno libero)
- Test: 101/101

## v1.11 — animazioni più fluide e nitide
- [x] Ogni fotogramma ridisegnato con una linea di spessore identico (scheletro + tratto uniforme): niente più bordi che si ingrossano o si sfocano tra una posa e l'altra.
- [x] Pose allineate tra loro (phase correlation + ECC): le parti ferme restano ferme.
- [x] Fotogrammi intermedi generati con il flusso ottico (DIS), ognuno da un solo disegno deformato, mai due sovrapposti: 76 esercizi su 103 si muovono in modo continuo.
- [x] Gli altri 27 passano da una posa all'altra con una dissolvenza breve (160 ms) tra disegni allineati.
- [x] Nuovo player a timeline (avanti e indietro, pausa sulle pose, intermedi a 65 ms); con "riduci movimento" mostra solo le pose.
- [x] Test sulla timeline (103/103 test verdi).

## v1.12 — import del piano del nutrizionista (formato a colonne per giorno)
- [x] Parser: titoli giorno "1° GIORNO", "Giorno 3", "Martedì - 1° giorno" (giorno della settimana → abbinamento automatico); "Spuntino Matt." / "Spuntino Pom."; righe "Oppure: A (90g), B (100g)" come alternative dell'alimento sopra; formato "Alimento: 100g".
- [x] Sezione "Frequenze"/"Sostituzioni" ("Pesce: 3-4 volte", "<1 volta") → obiettivi settimanali per fonte proteica nelle regole di varietà.
- [x] Sezione "Regole"/"Note"/"Impegnati a"/"Ricorda che" → note del piano, mostrate nel tab Piano.
- [x] PDF scansionato (senza testo): messaggio chiaro invece di un import vuoto.
- [x] Catalogo: "pesci" e "formaggi" riconosciuti come fonti proteiche e reparti.
- [x] Trascritto il piano di Ema (7 giorni, frequenze, 12 regole) in piano-dott-ettori.txt fuori dal repo; verificato l'import end-to-end (menu, macro, spesa). 105/105 test verdi.

## v1.13 — modello di piano da scaricare, esporta e reimporta
- [x] "Scarica il modello" nell'import: modello-piano-lifehub.txt con istruzioni (righe # ignorate), un giorno d'esempio, i 7 giorni da compilare, frequenze a 0 e regole.
- [x] "Esporta" per ogni piano (Altri piani): stesso formato del modello e di piano-dott-ettori.txt, reimportabile senza perdite (test di andata e ritorno, verificato anche sul piano di Ema).
- [x] Formato: commenti #, "Lunedì, Mercoledì e Venerdì - 1° giorno" (stesso giorno su più giorni della settimana), nome proprio "1° giorno (Allenamento)", "0 volte" = nessun obiettivo.
- [x] Salvataggio file nell'app Android: @capacitor/filesystem + @capacitor/share (foglio di condivisione: Drive, File, WhatsApp…); sul web resta il download. Vale anche per il backup in Impostazioni, che sul telefono prima non scaricava.
- [x] 108/108 test verdi.

## v1.14 — condividere la lista della spesa
- [x] Spesa: "Condividi la lista" (foglio di condivisione sul telefono, condivisione del browser o copia negli appunti) e "Scarica .txt", per il periodo scelto (solo oggi / settimana / 2 settimane).
- [x] Testo per reparto con quantità, solo le voci ancora da prendere, titolo con il periodo ("da mercoledì 9 dicembre a domenica 20 dicembre").
- [x] 109/109 test verdi.

## v1.14.1 — indirizzo del server più tollerante e controllo dei segreti
- [x] Fix "Invalid supabaseUrl": l'app accetta l'indirizzo Supabase come viene incollato (senza https://, con / o /rest/v1 in fondo, tra virgolette, link della dashboard, solo il codice del progetto) e la chiave senza spazi, a capo o "Bearer". URL e chiave scambiati vengono rimessi a posto. Un indirizzo non valido non blocca più la registrazione: l'app chiede di collegare il server.
- [x] Workflow Rilascio: passo "Controlla i segreti di Supabase" che ferma la release con un messaggio chiaro se URL e chiave mancano a metà, sono scambiati, l'URL non è di Supabase, o la chiave è quella segreta/service_role. Non stampa i valori.
- [x] Codice su GitHub (kindema27/lifehub); CI con setup-android v4 e azioni Node 24. 110/110 test verdi.

## v1.15 — versione web per iPhone (GitHub Pages)
- [x] Workflow "Versione web" (pages.yml): build con i segreti Supabase e VITE_WEB_PWA=1, pubblicazione su GitHub Pages a ogni push su main.
- [x] PWA: manifest, icone 192/512 e apple-touch-icon, meta per la schermata Home di iOS, service worker (pagina network-first, file con hash/disegni/foto cache-first): si apre anche offline. Il service worker si registra solo nella versione web, non nell'APK né nel prototipo.
- [x] Su iPhone in Safari la schermata iniziale spiega "Aggiungi alla schermata Home". Widget e Health Connect nascosti nelle Impostazioni fuori dall'app Android.
- [x] Verificato in locale con profilo iPhone sotto /lifehub/: caricamento, disegni degli esercizi, service worker, ricarica offline. 110/110 test verdi.

## v1.16 — import di più file, entrate e uscite separate
- [x] Spese → Banca e import: "Scegli i file" accetta più file insieme (riepilogo per file, un file che non si legge non ferma gli altri).
- [x] "Il file contiene": Entrate e uscite (importi con segno) / Solo entrate / Solo uscite (segno forzato, anche se gli importi sono tutti positivi). In automatico, se tutti gli importi hanno lo stesso segno, il nome del file (uscite/addebiti/spese, entrate/accrediti) decide.
- [x] Testo: Intesa "Scarica PDF / Excel", filtro Periodo fino a 13 mesi indietro.
- [x] 112/112 test verdi; provato con due .xlsx (Uscite_2026, Entrate_2026) importati insieme.

## v1.16.1 — l'app Android sceglie anche i file Excel
- [x] Nell'app Android il selettore di file filtrava per il primo tipo (si vedevano solo file di testo): nell'APK nessun filtro (`fileAccept` in lib/files.ts), il controllo lo fa il codice. Vale per l'estratto conto e per l'import del piano.
- [x] Estratti conto ".xls" delle banche: pagina HTML o Excel 2003 XML (SpreadsheetML) letti come tabella; .xlsx con un altro nome riconosciuto dal contenuto; .xls binario vero → messaggio "salvalo come .xlsx o CSV".
- [x] Provato con tre file insieme (HTML .xls, XML .xls, .xlsx rinominato): 5 movimenti importati. 112/112 test verdi.

## v1.17 — cancellare i movimenti
- [x] Spese → Banca e import → "Cancella i movimenti": solo importati (file e banca) oppure tutti (anche contanti e a mano), con conferma che mostra quanti. Cancellazione "soft" (deletedAt) così arriva online e sugli altri telefoni; categorie, regole e budget restano; gli stessi file si possono reimportare (provato: import 5 → cancella 5 → reimport 2).
- [x] 112/112 test verdi.

## v1.18 — serie nell'ordine giusto, notifica fissa della palestra, grafici delle spese
- [x] Palestra: `nextSet` resta sull'esercizio in corso (serie in corso o ultima finita) anche se non è il primo della lista; finito quello passa ai successivi e poi torna in cima. Test.
- [x] Notifica fissa durante la sessione (Android, Workout.java + WorkoutReceiver): cronometro nativo della serie, conto alla rovescia del recupero o tempo totale; pulsanti "Fine serie", "Inizia serie", "+15 s" che funzionano ad app chiusa (seguono il piano delle serie calcolato dall'app e mettono in coda le azioni: src/native/workout.ts le applica con l'orario giusto). Allarme di fine recupero nativo con "Inizia serie". Canale "Allenamento in corso" a importanza bassa. Il vecchio recupero con LocalNotifications non viene più programmato.
- [x] Spese → Mese: "Speso finora" con il ritmo del mese contro il mese prima e la linea del budget (tocca/trascina per i valori); calendario "Giorni di spesa" (tocca un giorno per i movimenti); "Entrate e uscite" 12 mesi con saldo (tocca per aprire il mese, tabella "Vedi i numeri"); "Dove vanno i soldi" 6 mesi per area. SVG fatti a mano (src/pages/finanze/Charts.tsx, dati in src/finance/charts.ts con test).
- [x] Colori delle aree: palette categoriale validata (daltonismo, ordine = ordine di impilamento); migrazione per le categorie con il colore vecchio.
- [x] 118/118 test verdi. Da provare sul telefono: la notifica della palestra (il codice Java lo compila solo la CI).

## v1.19 — usabilità (blocco 1)
- [x] Nomi coerenti: barra e titoli usano gli stessi nomi (Cibo, Sport, Spese, Casa, Acqua, Corpo…); la mappa SHORT in App.tsx è sparita, la barra usa `AREAS[].label`.
- [x] Stato del salvataggio online sotto il titolo di ogni sezione (src/account/SyncBadge.tsx): "Salvato N min fa" / "Salvo…" / "Senza rete: salvo dopo" / "Non salvato: tocca" (apre Impostazioni). Tocco = salva adesso. Solo per i profili con account.
- [x] "Annulla" al posto delle conferme (src/lib/toast.tsx: `toast`, `withUndo`, `ToastHost` in App): le cancellazioni avvengono subito e per 6 s si possono annullare (rimette le righe com'erano, con updatedAt nuovo così il ripristino arriva anche online). Usato per cose da fare, attività/impegni/diario lavoro, pesate, scadenze (rimette i promemoria), ricette, schede, piani, regole e per "Cancella i movimenti" (un tocco solo).
- [x] Tema scuro: src/lib/theme.ts (auto/chiaro/scuro per telefono, `<html data-theme>`, segue il sistema anche mentre l'app è aperta), scelta in Impostazioni → Aspetto. Token in index.css (`--color-page/card/ink/muted/faint/line/paper/field/solid/on-solid`), sfondi delle sezioni scuriti con `.page-bg`, pannelli a tutto schermo con `.sheet-bg`. Grafici delle spese con i propri passi scuri validati sulla superficie #1f2236 (palette categoriale 8/8 PASS, TEAL/CORAL PASS): `darkTone()` in finance/logic.ts, `useChartTheme()` in Charts.tsx.
- [x] "i" in alto in ogni sezione (src/help.tsx) con un piccolo tutorial a passi; sostituisce la prima configurazione guidata.

## v1.20 — home e grafica (blocco 2)
- [x] Anelli del giorno: fino a 4 tra Acqua, Passi (Health Connect), Calorie (se c'è l'obiettivo kcal), Sport, Relax; si riempiono con un'animazione all'apertura (Rings in ui.tsx).
- [x] Home personalizzabile: "Personalizza la home" in fondo a Oggi → scegli gli anelli, accendi/spegni e riordina le schede (impostazione `home` sincronizzata: order, hidden, rings; `homeOrder()` aggiunge in coda le schede nuove).
- [x] Festeggiamenti (src/lib/celebrate.tsx, CelebrationWatcher in App): coriandoli e scheda per obiettivo acqua, passi, relax del giorno e settimana di sport; una volta per giorno/settimana (localStorage `lifehub-party-*`), vibrazione e suono breve; niente coriandoli con "riduci animazioni".
- [x] Foto di testata con la luce vera (src/art/light.ts, test): alba, giorno, tramonto, notte secondo l'ora e il mese (orari indicativi del nord Italia) + tono della stagione; neve leggera sulla home in inverno.
- [x] Colore preferito per utente (Impostazioni → Aspetto): avatar, fascia della home e "Oggi" nella barra; salvato nel profilo sul telefono (`DeviceProfile.color`).

## v1.21 — palestra (blocco 3)
- [x] Scheda tutta in una schermata (TemplateEditor in Allenamento.tsx): serie con −/+, ripetizioni, kg, recupero, riscaldamento, ordine; "+ Aggiungi esercizi" apre la ricerca (Picker.tsx) che aggiunge più esercizi di fila e crea quelli nuovi con il gruppo muscolare; "Salva e inizia". Lo stesso selettore nel + della sessione.
- [x] Fine recupero: Android = allarmi nativi silenziosi 10 s e 3 s prima (Workout.armRest → ReminderReceiver → RestCue.java: voce "Dieci secondi" con TextToSpeech italiano, poi 3 bip con ToneGenerator), anche a telefono bloccato; versione web = Web Audio + speechSynthesis con app aperta. Interruttore in Schede → "Durante la sessione" (`gym.restCues`).
- [x] Riscaldamento: `warmupSets()` (50%×10, 75%×5, arrotondati allo scatto dei dischi, da 20 kg in su); `SetLog.warmup` escluso da volume, progressi, suggerimenti di carico, "serie N di M" e schede salvate dalla sessione. Si accende per esercizio nella scheda o con "+ riscaldamento" in sessione (`gym.warmup`).
- [x] Condividere una scheda (src/gym/share.ts, test): testo leggibile da inviare in chat; "Importa da testo" legge anche schede scritte a mano (4x10, 60 kg, rec 1'30, più schede in un testo) e crea gli esercizi mancanti. Pulsanti Inizia/Condividi su ogni scheda.

## v1.22 — cibo e acqua (blocco 4)
- [x] Promemoria dei pasti (src/nutrition/reminders.ts): all'ora di ogni pasto (orari in Cibo → Oggi → "Promemoria dei pasti") notifica con cosa e quanto dal menu della settimana, per oggi e i 2 giorni dopo; si riprogramma quando cambia il menu (liveQuery in App). Gruppo nativo "meals" (id 5200+), riarmato dopo il riavvio.
- [x] Corretto: gli id dei promemoria mobilità (3000+) si sovrapponevano a quelli delle scadenze; ora partono da 3600.
- [x] "Mangio fuori" in Cibo → Oggi (src/food/eatingOut.ts, test): per pasto e tipo di locale (pizzeria, ristorante, sushi, bar, fast food) i piatti che stanno nelle kcal del pasto del menu (+15%), più vicini prima, con un consiglio per il locale. Valori indicativi dichiarati.
- [x] Spesa nell'ordine dei reparti del proprio supermercato ("Ordine dei reparti del mio supermercato" in Spesa): `nutrition.aisleOrder`, `inAisleOrder()`/`aisleSequence()` con test; vale anche per la lista condivisa.
- [x] Acqua: bevande in più (tisana, succo ×0,9, brodo ×0,9; `allDrinks()` unisce le nuove a quelle salvate), borracce e bicchieri con la loro misura ("Le mie borracce" per aggiungerne), "togli" con Annulla.
- [x] Caldo dal meteo (src/lib/weather.ts, Open-Meteo senza chiave): scegli la città in Acqua → "Giornata calda: Dal meteo / Sì / No"; dai 28° (`water.hotFrom`) l'obiettivo sale da solo. `DayMeta.hot` ora è null = automatico. Previsioni in localStorage, aggiornate ogni 3 ore all'apertura/ripresa.
- [x] Chip su una riga sola; corretto il pulsante principale senza colore (sfondo vuoto dalla v1.19).

## v1.23 — corpo, spese, lavoro, da fare (blocco 5)
- [x] Da fare in linguaggio naturale (`parseQuick` riscritto, test): data, ora e #etichetta in qualsiasi punto ("domani alle 18 chiamare idraulico #casa", stasera, sabato mattina, tra 3 giorni, la prossima settimana, il 12, ore 9:30; "alle 5" = 17). `Todo.time`/`Todo.tag`, anteprima di cosa ha capito, ora modificabile, promemoria nativi all'ora (gruppo "todos", id 5400+).
- [x] Lavoro: timer di concentrazione (src/work/focus.ts, LavoroFocus.tsx): 25/50/90 min su un'attività o libero, notifica nativa a fine blocco (gruppo "focus"), i minuti vanno su `Task.doneH` e nel diario (`WorkLog.min`). Riepilogo "Finora oggi / Fine giornata" in Calendario (src/work/summary.ts, test) e promemoria "Fine giornata" all'ora di fine nei giorni lavorativi (gruppo "workday", disattivabile in Orario di lavoro).
- [x] Spese: `detectRecurring` riconosce un aumento di prezzo (`increase`, anche oltre il 10%) → avviso in Mese e in Ricorrenti; "Dove spendi di più" (`topMerchants`, mese / 3 mesi / anno); resoconto mensile PDF con jsPDF (src/finance/pdf.ts: totali, aree con mese prima, negozi, ricorrenti) salvato con `saveBlobFile` (condivisione sul telefono).
- [x] Corpo: card Sonno (src/body/sleep.ts con test, SleepCard.tsx): ore medie, orari a letto/sveglia con variabilità, punteggio di regolarità, "jet lag" del fine settimana, barre delle ultime 14 notti, consigli.

## v1.24 — ricerca, settimana, suoni (blocco 6, prima parte)
- [x] Ricerca unica (src/search.ts, pages/Search.tsx): lente in alto nella home; cerca in movimenti, ricette (anche per ingrediente), schede ed esercizi, attività/impegni/diario di lavoro, cose da fare, scadenze; tutte le parole, accenti ignorati; segue le sezioni nascoste.
- [x] Riepilogo della settimana (src/week.ts, pages/WeekCard.tsx): sport, acqua (giorni a obiettivo), sonno, peso, spese (senza trasferimenti) contro la settimana prima, cose fatte e concentrazione, relax; in home domenica dalle 15 e lunedì, gli altri giorni con "La settimana finora"; "Condividi" come testo; promemoria nativo la domenica alle 19 (gruppo "weekly").
- [x] Suoni in Relax (src/relax/sounds.ts, SoundsCard.tsx): pioggia, onde, camino, rumore rosa e marrone generati con Web Audio (niente file), volume, spegnimento dopo 15/30/60 min con dissolvenza di 30 s; i minuti contano come relax. Da provare sul telefono: se continuano a schermo spento.

## v1.25 — sfide con gli amici e widget (blocco 6, fine)
- [x] Sfide con gli amici (src/account/challenges.ts, pages/Sfide.tsx, rotta /sfide, link in Altro): passi, allenamenti (giorni), acqua (giorni a obiettivo) o minuti di relax per 7/14/30 giorni; codice di 6 caratteri da condividere; classifica con il colore di ognuno; esci dalla sfida. Si condividono solo nome, colore e totale. I totali partono all'apertura della pagina e dopo il salvataggio online (al massimo ogni 10 min).
- [x] **Da fare una volta (Ema): eseguire supabase/challenges.sql nel SQL Editor di Supabase** (tabelle challenges/challenge_members con RLS, funzione join_challenge). Senza, la pagina dice che le sfide non sono attive sul server.
- [x] Widget più ricchi: "Life Hub · Acqua" (2×2: litri, barra, +dose senza aprire l'app) e "Life Hub · Da fare" (3×2: fino a 5 cose di oggi e in ritardo con l'ora, + per aggiungere). `WidgetData.todos` dallo snapshot; i tre widget si aggiornano insieme.

## v1.25.1 — tolti voce e bip a fine recupero
- [x] Su richiesta di Ema: niente più "Dieci secondi" a voce né i 3 bip prima della fine del recupero (RestCue.java eliminato, allarmi 4102/4103 cancellati e ignorati se già programmati, impostazione `gym.restCues` tolta). Resta l'avviso a recupero finito com'era prima della v1.21.

## v1.26 — account e impostazioni in ogni sezione
- [x] In alto a destra di ogni pagina (componente Page): "i", avatar e impostazioni (src/account/AccountButtons.tsx); il pulsante della pagina (es. "Banca e import", la lente in Oggi) va sotto. L'avatar apre un menu con nome, email o "Solo su questo telefono", "Account e impostazioni" e "Cambia utente". In Impostazioni l'icona dell'ingranaggio non compare.

## v1.27 — suoni veri e contrasto del tema scuro
- [x] Suoni rifatti (src/relax/scapes.ts con test): non più rumore filtrato ma eventi sintetizzati campione per campione e messi in loop senza giunte: pioggia = migliaia di gocce brevi + fruscio leggero + gocciolii più grossi; onde = onde che salgono, si rompono e si ritirano (filtro che si apre al frangente) con schiuma e sassolini; camino = brontolio che sfarfalla + raffiche di crepitii + schiocchi del legno; nuovo ruscello = bolle che salgono di tono + gorgoglio; rumore rosa e marrone. Stessa intensità per tutti (RMS) e picchi ammorbiditi. Generati una volta (meno di un secondo) e tenuti in memoria. Verificati con spettrogrammi/inviluppi, non ascoltati da me.
- [x] Tema scuro: controllo automatico del contrasto su 30 pagine (da 355 testi sotto soglia a 0, escluse le cifre volutamente sbiadite dei giorni futuri). Colori delle sezioni con un passo più chiaro in scuro (`--color-<area>` ridefiniti in `[data-theme=dark]`), testo sopra i riempimenti colorati = `--on-accent` (bianco in chiaro, scuro in scuro; classi `.text-on-accent`), nuovi `--color-bad/good/warn`; tolti i colori fissi (calendario del lavoro, macro, priorità, scadenze, BMI come pastiglia tenue con pallino, titoli in Altro, ecc.); `--color-faint` più leggibile. I costanti *HEX delle pagine ora sono variabili CSS (funzionano anche negli attributi SVG).

## v1.28 — suoni registrati veri
- [x] I suoni sintetizzati (brutti per Ema) sono sostituiti da registrazioni vere prese dal progetto Blanket (github.com/rafaelmardojai/blanket, SOUNDS_LICENSING.md): pioggia, temporale, onde (CC BY, con crediti nell'app), ruscello, vento, bosco/uccelli (CC0), camino, notte d'estate/grilli, caffetteria (pubblico dominio). Rielaborate da me (/tmp/blk/loop.py, non nel repo): massimo ~90 s, coda sfumata nell'inizio per un loop senza stacco, stesso volume, Ogg Vorbis q2 → public/sounds/*.ogg (~5,6 MB in tutto). Funzionano offline; il service worker web le mette in cache.
- [x] Rumore rosa e marrone restano generati dall'app (src/relax/scapes.ts ridotto a questi due, test aggiornato). Sezione "Crediti dei suoni" nella card. Suoni divisi in "Per dormire e rilassarsi" e "Per concentrarsi".
- Nota: su iPhone (versione web) Safari potrebbe non decodificare Ogg Vorbis; in quel caso la card dice che il suono non si può riprodurre.

## Da implementare (scelte di Ema del 22/12) — ordine di lavoro
Blocco 1 — usabilità
- [x] Nomi coerenti tra barra e pagine (es. "Spese"/"Finanze", "Sport"/"Allenamento")
- [x] Stato del salvataggio online sempre visibile (salvato / in attesa / offline / errore)
- [x] "Annulla" al posto delle conferme (barra per qualche secondo dopo cancellazioni)
- [x] Tema scuro automatico (segue il sistema), grafici validati sullo scuro
- [x] "i" toccabile in ogni sezione con un piccolo tutorial
Blocco 2 — home e grafica
- [x] Anelli del giorno in home (acqua, passi, pasti seguiti, allenamento) con animazione
- [x] Home personalizzabile (ordine/visibilità schede, azioni rapide)
- [x] Festeggiamenti (record, obiettivo acqua, settimana di allenamenti)
- [x] Foto di testata che cambiano con ora e stagione
- [x] Colore preferito per utente
Blocco 3 — palestra
- [x] Costruzione scheda tutta in una schermata, ricerca esercizi dal + (scheda e sessione), esercizi nuovi al volo
- [x] Bip/voce negli ultimi 10 s del recupero; serie di riscaldamento proposte; condividere una scheda
Blocco 4 — cibo e acqua
- [x] Promemoria all'ora del pasto con cosa e quanto; aiuto per mangiare fuori; spesa nell'ordine dei reparti del proprio supermercato
- [x] Bevande (caffè, tè…) e borracce preimpostate; caldo dal meteo in automatico
Blocco 5 — corpo, spese, lavoro, da fare
- [x] Corpo: regolarità del sonno dal watch con consiglio
- [x] Spese: avviso aumento abbonamenti, classifica negozi, resoconto mensile PDF
- [x] Lavoro: timer di concentrazione che segna le ore; riepilogo di fine giornata
- [x] Da fare: inserimento in linguaggio naturale ("domani alle 18 chiamare idraulico #casa")
Blocco 6 — grandi
- [x] Ricerca unica (movimenti, ricette, esercizi, attività, cose da fare, scadenze)
- [x] Riepilogo della settimana (domenica), da salvare/condividere
- [x] Suoni per dormire/concentrarsi in Relax con spegnimento a tempo
- [x] Sfide con gli amici (Supabase, classifica)
- [x] Widget più ricchi (più formati)

## Punto di ripresa
Ultimo passo completato: v1.28.0 (suoni registrati veri con licenze libere); la lista del 22/12 è fatta (blocchi 1–6). Repository: github.com/kindema27/lifehub (push: git -c push.negotiate=true push origin HEAD:main). Web: https://kindema27.github.io/lifehub/.
Prossimo passo: prove sul telefono (notifica palestra e voce a fine recupero, promemoria pasti/da fare/fine giornata, suoni a schermo spento, widget nuovi, sfide dopo aver eseguito supabase/challenges.sql) e correzioni da quello che emerge.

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
- Finanze: i movimenti della banca arrivano nella tabella `records` scritti dalla funzione (ignoreDuplicates, così non sovrascrive le categorie scelte sul telefono) e scendono con la sync; la categorizzazione avviene sul telefono.
- Dati di esempio: Impostazioni → Carica dati di esempio (riempie solo le aree vuote).
