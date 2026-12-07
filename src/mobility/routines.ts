// Short mobility routines against sitting at a desk. Gentle movements: no pain, breathe normally.
import type { MobilityExercise, Routine } from './types'

export const EXERCISES: MobilityExercise[] = [
  // neck
  { id: 'mento', name: 'Mento indietro', area: 'Collo', seated: true, seconds: 30, how: 'Schiena dritta, porta il mento indietro come per fare un doppio mento, tieni 2 secondi e rilascia. Ripeti con calma.' },
  { id: 'collo-lat', name: 'Collo di lato', area: 'Collo', seated: true, sides: true, seconds: 20, how: 'Avvicina l’orecchio alla spalla senza alzarla. Per sentire di più, tieni la mano opposta sotto la sedia.' },
  { id: 'collo-rot', name: 'Guarda dietro', area: 'Collo', seated: true, sides: true, seconds: 15, how: 'Ruota piano la testa come per guardare dietro di te, tieni qualche secondo e torna al centro.' },
  // shoulders
  { id: 'spalle-giri', name: 'Giri di spalle', area: 'Spalle', seated: true, seconds: 30, how: 'Fai grandi cerchi lenti con le spalle all’indietro: su, dietro, giù.' },
  { id: 'scapole', name: 'Stringi le scapole', area: 'Spalle', seated: true, seconds: 30, how: 'Braccia a W, gomiti in basso: porta le scapole indietro e in basso, tieni 3 secondi e rilascia.' },
  { id: 'petto', name: 'Apri il petto', area: 'Spalle', seconds: 30, how: 'Intreccia le mani dietro la schiena, apri il petto e solleva un poco le braccia. Respira profondo.' },
  { id: 'braccio', name: 'Braccio sul petto', area: 'Spalle', seated: true, sides: true, seconds: 20, how: 'Porta un braccio teso davanti al petto e avvicinalo con l’altra mano.' },
  // back
  { id: 'gatto', name: 'Gatto in piedi', area: 'Schiena', seconds: 40, how: 'Mani sulle cosce, ginocchia morbide: inarca e arrotonda la schiena seguendo il respiro.' },
  { id: 'torace-rot', name: 'Rotazione del busto', area: 'Schiena', seated: true, sides: true, seconds: 20, how: 'Seduto in avanti sulla sedia, braccia incrociate sul petto: ruota il busto e guarda dietro.' },
  { id: 'schienale', name: 'Estensione sullo schienale', area: 'Schiena', seated: true, seconds: 30, how: 'Mani dietro la testa, appoggia la parte alta della schiena allo schienale e apri il petto verso il soffitto.' },
  { id: 'lato', name: 'Allungamento laterale', area: 'Schiena', sides: true, seconds: 20, how: 'In piedi, alza un braccio sopra la testa e inclinati dal lato opposto.' },
  { id: 'braccia-su', name: 'Allungati verso l’alto', area: 'Schiena', seconds: 20, how: 'In punta di piedi, intreccia le mani e spingi i palmi verso il soffitto. Respira.' },
  // hips and legs
  { id: 'affondo', name: 'Affondo per l’anca', area: 'Anche', sides: true, seconds: 30, how: 'Un passo lungo in avanti, ginocchio dietro morbido: spingi il bacino in avanti finché senti allungare davanti all’anca.' },
  { id: 'figura4', name: 'Gamba a 4', area: 'Anche', seated: true, sides: true, seconds: 30, how: 'Da seduto appoggia la caviglia sul ginocchio opposto e inclinati in avanti a schiena dritta.' },
  { id: 'squat', name: 'Squat lenti', area: 'Gambe', seconds: 40, how: 'Piedi alla larghezza delle spalle, scendi come per sederti e risali piano. Talloni a terra.' },
  { id: 'femorali', name: 'Dietro la coscia', area: 'Gambe', sides: true, seconds: 25, how: 'Tallone su un gradino o sulla sedia, gamba tesa: inclinati in avanti a schiena dritta.' },
  { id: 'quadricipite', name: 'Tallone al gluteo', area: 'Gambe', sides: true, seconds: 20, how: 'In piedi, tieniti alla scrivania e porta il tallone verso il gluteo con la mano.' },
  { id: 'polpacci', name: 'Sulle punte', area: 'Circolazione', seconds: 30, how: 'Sali e scendi lentamente sulle punte dei piedi.' },
  { id: 'caviglie', name: 'Giri di caviglia', area: 'Circolazione', seated: true, sides: true, seconds: 15, how: 'Solleva un piede e disegna cerchi ampi con la caviglia, nei due sensi.' },
  { id: 'cammina', name: 'Cammina', area: 'Circolazione', seconds: 90, how: 'Alzati e cammina: prendi un bicchiere d’acqua, fai le scale o un giro della stanza.' },
  // wrists
  { id: 'polso-flex', name: 'Palmo verso di te', area: 'Polsi', seated: true, sides: true, seconds: 20, how: 'Braccio teso, palmo in avanti e dita in basso: tira piano le dita verso di te.' },
  { id: 'polso-est', name: 'Dorso verso di te', area: 'Polsi', seated: true, sides: true, seconds: 20, how: 'Braccio teso, palmo verso il basso: piega il polso e tira piano il dorso della mano verso di te.' },
  { id: 'mani', name: 'Apri e chiudi le mani', area: 'Polsi', seated: true, seconds: 20, how: 'Stringi il pugno e poi apri le dita il più possibile, veloce.' },
  { id: 'polsi-giri', name: 'Giri di polso', area: 'Polsi', seated: true, seconds: 20, how: 'Dita intrecciate, fai cerchi morbidi con i polsi nei due sensi.' },
  // eyes
  { id: 'occhi', name: 'Guarda lontano', area: 'Occhi', seated: true, seconds: 20, how: 'Stacca gli occhi dallo schermo e guarda un punto lontano almeno 6 metri. Sbatti le palpebre.' },
]

export const EX_BY_ID = new Map(EXERCISES.map((e) => [e.id, e]))

export const ROUTINES: Routine[] = [
  { id: 'collo-spalle', name: 'Collo e spalle', blurb: 'Per la tensione da schermo', exercises: ['mento', 'collo-lat', 'collo-rot', 'spalle-giri', 'scapole', 'petto', 'occhi'] },
  { id: 'schiena', name: 'Schiena e postura', blurb: 'Raddrizza la schiena curva', exercises: ['braccia-su', 'gatto', 'torace-rot', 'schienale', 'lato', 'scapole'] },
  { id: 'anche-gambe', name: 'Anche e gambe', blurb: 'Sblocca le anche chiuse dalla sedia', exercises: ['squat', 'affondo', 'quadricipite', 'femorali', 'polpacci'] },
  { id: 'polsi', name: 'Polsi e mani', blurb: 'Per mouse e tastiera', exercises: ['mani', 'polsi-giri', 'polso-flex', 'polso-est', 'braccio', 'occhi'] },
  { id: 'scrivania', name: 'Alla scrivania', blurb: 'Senza alzarti, anche in call', exercises: ['mento', 'spalle-giri', 'torace-rot', 'schienale', 'figura4', 'caviglie', 'occhi'] },
  { id: 'cammina', name: 'Alzati e cammina', blurb: 'Rimetti in moto la circolazione', exercises: ['cammina', 'polpacci', 'braccia-su', 'squat'] },
  { id: 'completa', name: 'Pausa completa', blurb: 'Tutto il corpo, dalla testa ai piedi', exercises: ['braccia-su', 'mento', 'spalle-giri', 'petto', 'gatto', 'torace-rot', 'affondo', 'squat', 'polso-flex', 'polpacci'] },
]

export const ROUTINE_BY_ID = new Map(ROUTINES.map((r) => [r.id, r]))
