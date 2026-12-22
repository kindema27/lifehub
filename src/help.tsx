// The "i" button of every section: a short tutorial on what the section does and how to use it.
// It replaces the old guided first setup: each section explains itself where it is used.
import { useState } from 'react'
import type { AreaKey } from './art/scenes'
import { useBackClose } from './lib/back'

interface Help { title: string; intro: string; steps: [string, string][] }

export const HELP: Partial<Record<AreaKey | 'impostazioni', Help>> = {
  oggi: {
    title: 'Oggi',
    intro: 'La tua giornata in una pagina: pasti, acqua, sport, lavoro, cose da fare e peso.',
    steps: [
      ['Tocca una scheda', 'Ogni riquadro porta alla sezione dove trovi tutti i dettagli.'],
      ['Il + in basso', 'Aggiunge al volo acqua, peso, una spesa, un allenamento, una cosa da fare.'],
      ['Cerca', 'La lente in alto cerca in tutta l\'app: movimenti, ricette, esercizi, lavoro, cose da fare, scadenze.'],
      ['La tua settimana', 'Domenica sera e lunedì compare il riepilogo da condividere; gli altri giorni "La settimana finora".'],
      ['Scegli cosa vedere', 'In Altro → Sezioni accendi o spegni le aree: quelle spente spariscono anche da qui.'],
    ],
  },
  nutrizione: {
    title: 'Cibo',
    intro: 'Il piano del nutrizionista diventa il menu della settimana e la lista della spesa.',
    steps: [
      ['Piano', 'Importa il PDF o il testo del nutrizionista, oppure scarica il modello, compilalo e reimportalo.'],
      ['Settimana', 'Il menu giorno per giorno: tocca un pasto per cambiare l\'alternativa.'],
      ['Oggi', 'Segna cosa hai mangiato davvero e controlla calorie e macro.'],
      ['Spesa', 'La lista si fa da sola dal menu: spunta, aggiungi a mano o condividila con qualcuno.'],
    ],
  },
  ricette: {
    title: 'Ricette',
    intro: 'Centinaia di ricette da sfogliare, più le tue.',
    steps: [
      ['Cerca e filtra', 'Per pasto, ingredienti o tempo.'],
      ['Le tue ricette', 'Crea le tue con ingredienti e passaggi: le trovi anche nei suggerimenti.'],
    ],
  },
  allenamento: {
    title: 'Sport',
    intro: 'Schede di palestra, sessioni a tempo, mobilità e progressi.',
    steps: [
      ['Schede', 'Tutto in una schermata: "+ Aggiungi esercizi" cerca e aggiunge più esercizi di fila; se uno non c\'è lo crei lì.'],
      ['Condividi e importa', 'Invia una scheda come testo, o incolla quella del personal trainer con "Importa da testo".'],
      ['Sessione', 'Avvia la scheda di oggi: segna inizio e fine di ogni serie, il recupero parte da solo.'],
      ['Notifica fissa', 'Durante la sessione la notifica tiene il tempo e ti fa segnare le serie senza aprire l\'app.'],
      ['Fine recupero', '"Dieci secondi" a voce e 3 bip, anche a telefono bloccato. Si spegne in Schede.'],
      ['Progressi', 'Pesi e volumi nel tempo, esercizio per esercizio.'],
      ['Come si fa', 'Tocca il nome di un esercizio per vedere l\'esecuzione.'],
    ],
  },
  corpo: {
    title: 'Corpo',
    intro: 'Peso, BMI e andamento, anche dallo smartwatch.',
    steps: [
      ['Nuova pesata', 'Inserisci il peso: la media dei 7 giorni toglie gli sbalzi del giorno per giorno.'],
      ['Andamento', 'Scegli il periodo del grafico; tocca una pesata nello storico per correggerla.'],
      ['Smartwatch', 'Da Impostazioni collega Health Connect per passi e sonno.'],
      ['Sonno', 'Con almeno 4 notti dal watch vedi orari, regolarità e un consiglio.'],
    ],
  },
  acqua: {
    title: 'Acqua',
    intro: 'Quanto bevi rispetto al tuo obiettivo, con promemoria.',
    steps: [
      ['Registra', 'Tocca un bicchiere o una bottiglia; anche dal widget sulla schermata Home.'],
      ['Obiettivo', 'Si calcola dal peso e dallo sport del giorno; puoi fissarlo tu.'],
      ['Promemoria', 'Scegli ogni quanto ricordarti di bere e in che fascia oraria.'],
    ],
  },
  relax: {
    title: 'Relax',
    intro: 'Esercizi di respiro e piccoli giochi per staccare.',
    steps: [
      ['Respira', 'Scegli un ritmo e segui il cerchio che si gonfia e si sgonfia.'],
      ['Il tuo percorso', 'Una sessione al giorno per costruire l\'abitudine.'],
      ['Suoni', 'Pioggia, onde, camino, rumore rosa e marrone, con spegnimento a tempo. Contano come minuti di relax.'],
    ],
  },
  lavoro: {
    title: 'Lavoro',
    intro: 'Impegni, attività con scadenze e un diario delle ore.',
    steps: [
      ['Calendario', 'Gli impegni del giorno e della settimana.'],
      ['Gantt', 'Le attività su una linea del tempo, per vedere cosa si sovrappone.'],
      ['Attività', 'Crea un\'attività con scadenza e avanzamento; tocca per modificarla.'],
      ['Diario', 'Segna le ore e cosa hai fatto.'],
      ['Concentrazione', 'Scegli l\'attività e 25, 50 o 90 minuti: alla fine il tempo va sull\'attività e nel diario. A fine giornata trovi il riepilogo.'],
    ],
  },
  finanze: {
    title: 'Spese',
    intro: 'Movimenti del conto, budget per categoria e grafici del mese.',
    steps: [
      ['Importa', 'Carica l\'estratto conto (CSV, Excel, anche più file insieme) o collega la banca.'],
      ['Mese', 'Grafici del ritmo di spesa, entrate e uscite, categorie e calendario.'],
      ['Movimenti', 'Tocca un movimento per cambiarne la categoria; le regole lo ricordano per i prossimi.'],
      ['Budget', 'Un tetto per categoria: la barra avvisa quando ti avvicini.'],
      ['Ricorrenti', 'Abbonamenti e spese fisse trovati da soli, con l\'avviso quando aumentano.'],
      ['Resoconto PDF', 'In fondo a Mese scarichi il PDF del mese, con i negozi dove spendi di più.'],
    ],
  },
  vita: {
    title: 'Casa',
    intro: 'Scadenze di auto, casa, documenti e salute, con promemoria.',
    steps: [
      ['Nuova scadenza', 'Data, categoria e ogni quanto si ripete.'],
      ['Suggerite', 'Le scadenze più comuni, da aggiungere con un tocco.'],
      ['Fatto', 'Quando la segni fatta, quella ricorrente si sposta alla prossima data.'],
    ],
  },
  todo: {
    title: 'Da fare',
    intro: 'Cose da fare, con data e promemoria.',
    steps: [
      ['Scrivi come parli', '"Domani alle 18 chiamare idraulico #casa": giorno, promemoria all\'ora giusta ed etichetta. Capisce anche stasera, sabato mattina, tra 3 giorni, il 12.'],
      ['Lista e calendario', 'La lista per oggi e i prossimi giorni, il calendario per vedere il mese.'],
      ['Elimina', 'Se elimini per sbaglio, tocca Annulla nel messaggio in basso.'],
    ],
  },
  impostazioni: {
    title: 'Altro',
    intro: 'Account, salvataggio online, sezioni, salute e preferenze.',
    steps: [
      ['Salvataggio online', 'Con un account i dati si salvano da soli: lo stato è sotto il titolo di ogni sezione.'],
      ['Sezioni', 'Accendi solo le aree che usi.'],
    ],
  },
}

export function HelpButton({ area, dark }: { area: string; dark?: boolean }) {
  const [open, setOpen] = useState(false)
  useBackClose(open, () => setOpen(false))
  const h = HELP[area as AreaKey]
  if (!h) return null
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={`Come funziona ${h.title}`}
        className="flex h-10 w-10 items-center justify-center rounded-full font-display text-[17px] font-semibold italic active:scale-95"
        style={{ background: dark ? 'rgb(255 255 255 / .16)' : 'rgb(255 255 255 / .7)', color: dark ? '#fff' : 'var(--deep)', border: '1px solid rgb(255 255 255 / .6)' }}
      >
        i
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#0b0c18]/45 sm:items-center" onClick={() => setOpen(false)} role="dialog" aria-label={`Come funziona ${h.title}`}>
          <div className="sheet-up max-h-[86vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-card px-5 pb-[calc(env(safe-area-inset-bottom)+24px)] pt-5 sm:rounded-[28px]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line" />
            <h2 className="display text-[26px] font-semibold">Come funziona {h.title}</h2>
            <p className="mt-1 text-[15px] text-muted">{h.intro}</p>
            <ol className="mt-4 space-y-3">
              {h.steps.map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="num mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white" style={{ background: 'var(--deep)' }}>{i + 1}</span>
                  <div>
                    <div className="font-semibold">{t}</div>
                    <div className="text-[14px] text-muted">{d}</div>
                  </div>
                </li>
              ))}
            </ol>
            <button className="mt-5 w-full rounded-full bg-paper py-3 font-semibold active:scale-[.98]" onClick={() => setOpen(false)}>Ho capito</button>
          </div>
        </div>
      )}
    </>
  )
}
