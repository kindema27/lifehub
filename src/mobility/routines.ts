// Short mobility routines against sitting at a desk. Gentle movements: no pain, breathe normally.
import type { MobilityExercise, Routine } from './types'

export const EXERCISES: MobilityExercise[] = [
  { id: 'collo-flex', name: 'Collo avanti e indietro', area: 'Collo', seated: true, seconds: 30, how: 'Mani dietro la nuca: porta piano il mento verso il petto, tieni qualche secondo e torna con la testa dritta. Senza tirare forte.' },
  { id: 'collo-lat', name: 'Collo di lato', area: 'Collo', seated: true, sides: true, seconds: 20, how: 'Una mano sopra la testa: inclina piano l’orecchio verso la spalla, senza alzarla. Respira.' },
  { id: 'braccia-cerchi', name: 'Cerchi con le braccia', area: 'Spalle', seconds: 30, how: 'Braccia aperte all’altezza delle spalle: fai cerchi prima piccoli poi grandi, in avanti e poi all’indietro.' },
  { id: 'braccio', name: 'Braccio sul petto', area: 'Spalle', seated: true, sides: true, seconds: 20, how: 'Porta un braccio teso davanti al petto e avvicinalo con l’altra mano, spalle basse.' },
  { id: 'petto', name: 'Apri il petto alla porta', area: 'Petto', seconds: 30, how: 'Avambracci sugli stipiti di una porta, gomiti all’altezza delle spalle: fai un passo avanti finché senti allungare il petto.' },
  { id: 'avanti', name: 'Piegati in avanti', area: 'Schiena', seconds: 30, how: 'Braccia in alto, poi piegati lentamente in avanti a ginocchia morbide lasciando pendere braccia e testa. Risali piano.' },
  { id: 'squat', name: 'Squat lenti', area: 'Gambe', seconds: 40, how: 'Piedi alla larghezza delle spalle, braccia avanti: scendi come per sederti e risali piano. Talloni a terra.' },
  { id: 'affondo', name: 'Affondo in ginocchio', area: 'Anche', sides: true, seconds: 30, how: 'Un ginocchio a terra (su un cuscino) e l’altro piede avanti: spingi il bacino in avanti finché senti allungare davanti all’anca.' },
  { id: 'femorali', name: 'Dietro la coscia', area: 'Gambe', sides: true, seconds: 25, how: 'Tallone su un rialzo, gamba tesa: inclinati in avanti a schiena dritta finché senti tirare dietro la coscia.' },
  { id: 'quadricipite', name: 'Tallone al gluteo', area: 'Gambe', sides: true, seconds: 20, how: 'In piedi, tieniti alla scrivania se serve e porta il tallone verso il gluteo con la mano. Ginocchia vicine.' },
  { id: 'polpacci', name: 'Polpaccio al muro', area: 'Gambe', sides: true, seconds: 25, how: 'Mani al muro, una gamba indietro con il tallone a terra: piega la gamba davanti finché senti allungare il polpaccio.' },
  { id: 'caviglie', name: 'Giri di caviglia', area: 'Circolazione', seated: true, sides: true, seconds: 15, how: 'Solleva un piede e disegna cerchi ampi con la caviglia, nei due sensi.' },
  { id: 'ginocchia', name: 'Cerchi con le ginocchia', area: 'Gambe', seconds: 20, how: 'Piedi vicini e ginocchia morbide: fai cerchi lenti con le ginocchia, poi nell’altro senso.' },
  { id: 'marcia', name: 'Marcia sul posto', area: 'Circolazione', seconds: 60, how: 'Cammina sul posto portando le ginocchia in alto e muovendo le braccia. Respira con calma.' },
  { id: 'muro', name: 'Piegamenti al muro', area: 'Braccia', seconds: 30, how: 'Mani al muro all’altezza delle spalle, corpo dritto: piega i gomiti avvicinando il petto al muro e spingi indietro.' },
  { id: 'sedia', name: 'Dip alla sedia', area: 'Braccia', seconds: 30, how: 'Mani sul bordo di una sedia stabile dietro di te: scendi piegando i gomiti e risali. Sedia senza rotelle.' },
  { id: 'slanci', name: 'Slanci della gamba', area: 'Anche', sides: true, seconds: 20, how: 'Tieniti alla scrivania e fai oscillare una gamba avanti e indietro, morbida, senza forzare.' },
]

export const EX_BY_ID = new Map(EXERCISES.map((e) => [e.id, e]))
/** illustration of a mobility exercise (src/anim/art.json) */
export const artKey = (id: string) => `m-${id}`

export const ROUTINES: Routine[] = [
  { id: 'collo-spalle', name: 'Collo e spalle', blurb: 'Per la tensione da schermo', exercises: ['collo-flex', 'collo-lat', 'braccia-cerchi', 'braccio', 'petto'] },
  { id: 'schiena', name: 'Schiena e postura', blurb: 'Raddrizza la schiena curva', exercises: ['avanti', 'petto', 'braccia-cerchi', 'muro'] },
  { id: 'anche-gambe', name: 'Anche e gambe', blurb: 'Sblocca le anche chiuse dalla sedia', exercises: ['squat', 'affondo', 'quadricipite', 'femorali', 'polpacci'] },
  { id: 'scrivania', name: 'Da seduto', blurb: 'Senza alzarti, anche in call', exercises: ['collo-flex', 'collo-lat', 'braccio', 'caviglie'] },
  { id: 'cammina', name: 'Alzati e muoviti', blurb: 'Rimetti in moto la circolazione', exercises: ['marcia', 'slanci', 'ginocchia', 'polpacci'] },
  { id: 'forza', name: 'Forza leggera', blurb: 'Riattiva i muscoli in pochi minuti', exercises: ['muro', 'sedia', 'squat', 'marcia'] },
  { id: 'completa', name: 'Pausa completa', blurb: 'Tutto il corpo, dalla testa ai piedi', exercises: ['avanti', 'braccia-cerchi', 'petto', 'collo-lat', 'affondo', 'squat', 'quadricipite', 'polpacci'] },
]

export const ROUTINE_BY_ID = new Map(ROUTINES.map((r) => [r.id, r]))
