// Built-in recipe book. Original recipes, quantities for ONE portion.
// Primi, secondi and bowls are composed from bases × dressings / proteins × methods,
// so the book is large but every recipe stays coherent.
import type { Course, Ingredient, MealKind, Recipe } from './types'

const g = (food: string, qty: number, unit = 'g'): Ingredient => ({ food, qty, unit })
const pz = (food: string, qty: number) => g(food, qty, 'pz')
const qb = (food: string): Ingredient => ({ food, qty: null, unit: 'q.b.' })
const OLIO = g('Olio extravergine', 10)
const SALE = qb('Sale e pepe')

const slug = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const WINTER = [10, 11, 12, 1, 2, 3, 4]
const SUMMER = [5, 6, 7, 8, 9]
const AUTUMN = [9, 10, 11, 12]

function r(title: string, course: Course, meals: MealKind[], minutes: number, ingredients: Ingredient[], steps: string[], extra: Partial<Recipe> = {}): Recipe {
  return { id: slug(title), title, course, meals, minutes, difficulty: 1, ingredients, steps, ...extra }
}

// ---------------------------------------------------------------- primi

interface CerealBase {
  key: string
  name: string // "Pasta integrale"
  with: string // "la pasta"
  ing: Ingredient
  minutes: number
  cook: string
  finish: string // how to join with the dressing
}

const BASES: CerealBase[] = [
  { key: 'pasta', name: 'Pasta integrale', with: 'la pasta', ing: g('Pasta integrale', 80), minutes: 12, cook: 'Cuoci la pasta in abbondante acqua salata e scolala al dente, tenendo da parte un mestolo di acqua di cottura.', finish: 'Salta la pasta nel condimento per un minuto, allungando con poca acqua di cottura.' },
  { key: 'spaghetti', name: 'Spaghetti', with: 'gli spaghetti', ing: g('Spaghetti', 80), minutes: 11, cook: 'Cuoci gli spaghetti in abbondante acqua salata e scolali al dente, tenendo da parte un mestolo di acqua di cottura.', finish: 'Manteca gli spaghetti nel condimento con un po’ di acqua di cottura finché la salsa vela la pasta.' },
  { key: 'riso', name: 'Riso', with: 'il riso', ing: g('Riso', 80), minutes: 18, cook: 'Cuoci il riso in acqua salata (circa 16–18 minuti) e scolalo.', finish: 'Unisci il riso al condimento e mescola a fuoco vivo per un minuto.' },
  { key: 'farro', name: 'Farro', with: 'il farro', ing: g('Farro perlato', 80), minutes: 25, cook: 'Sciacqua il farro e cuocilo in acqua salata per circa 25 minuti, poi scolalo.', finish: 'Mescola il farro con il condimento: è buono anche tiepido.' },
  { key: 'orzo', name: 'Orzo', with: 'l’orzo', ing: g('Orzo perlato', 80), minutes: 30, cook: 'Sciacqua l’orzo e cuocilo in acqua salata per circa 30 minuti, poi scolalo.', finish: 'Unisci l’orzo al condimento e lascia insaporire un minuto.' },
  { key: 'couscous', name: 'Cous cous', with: 'il cous cous', ing: g('Cous cous', 70), minutes: 8, cook: 'Versa il cous cous in una ciotola, copri con lo stesso volume di acqua bollente salata, chiudi con un piatto per 5 minuti e sgrana con una forchetta.', finish: 'Condisci il cous cous con il sugo e mescola bene.' },
  { key: 'gnocchi', name: 'Gnocchi', with: 'gli gnocchi', ing: g('Gnocchi di patate', 200), minutes: 5, cook: 'Cuoci gli gnocchi in acqua salata bollente e scolali appena salgono a galla.', finish: 'Saltali delicatamente nel condimento.' },
]

interface Dressing {
  name: string // "con zucchine e menta"
  ing: Ingredient[]
  steps: string[]
  minutes: number
  bases: string[]
  months?: number[]
  pairsHint?: string
}

const ALL = ['pasta', 'spaghetti', 'riso', 'farro', 'orzo', 'couscous']
const PASTA = ['pasta', 'spaghetti']

const DRESSINGS: Dressing[] = [
  { name: 'al pomodoro e basilico', bases: [...ALL, 'gnocchi'], minutes: 15, ing: [g('Passata di pomodoro', 150), OLIO, qb('Aglio'), qb('Basilico'), SALE],
    steps: ['In una padella scalda l’olio con lo spicchio d’aglio schiacciato.', 'Aggiungi la passata, sala e cuoci a fuoco medio per 10 minuti; togli l’aglio e completa con il basilico spezzato a mano.'] },
  { name: 'con zucchine e menta', bases: ALL, minutes: 12, months: SUMMER, ing: [g('Zucchine', 150), OLIO, g('Parmigiano', 10), qb('Menta'), SALE],
    steps: ['Taglia le zucchine a rondelle sottili.', 'Rosolale in padella con l’olio per 8 minuti a fuoco vivo, sala e aggiungi la menta tritata.', 'Completa con il parmigiano grattugiato.'] },
  { name: 'al pesto leggero', bases: [...PASTA, 'gnocchi', 'farro'], minutes: 10, ing: [g('Basilico', 20), g('Pinoli', 5), g('Parmigiano', 10), OLIO, qb('Aglio')],
    steps: ['Frulla basilico, pinoli, parmigiano, un pezzetto d’aglio e l’olio con un cucchiaio di acqua fredda fino a ottenere una crema.'] },
  { name: 'con ceci e rosmarino', bases: ALL, minutes: 12, ing: [g('Ceci cotti', 100), OLIO, qb('Aglio'), qb('Rosmarino'), SALE],
    steps: ['Scalda l’olio con aglio e rosmarino, aggiungi i ceci e lasciali insaporire 5 minuti.', 'Schiaccia metà dei ceci con una forchetta e allunga con un po’ d’acqua per ottenere una crema rustica.'] },
  { name: 'al ragù di lenticchie', bases: ALL, minutes: 25, ing: [g('Lenticchie cotte', 100), g('Passata di pomodoro', 100), g('Carote', 30), g('Cipolla', 20), g('Sedano', 20), OLIO, SALE],
    steps: ['Trita finemente carota, cipolla e sedano e falli appassire nell’olio per 5 minuti.', 'Aggiungi lenticchie e passata, sala e cuoci 15 minuti a fuoco basso.'] },
  { name: 'con tonno e pomodorini', bases: ALL, minutes: 12, ing: [g('Tonno al naturale', 60), g('Pomodorini', 150), OLIO, qb('Prezzemolo'), SALE],
    steps: ['Taglia i pomodorini a metà e saltali in padella con l’olio per 5 minuti.', 'Aggiungi il tonno sgocciolato e sbriciolato, scalda un minuto e completa con il prezzemolo.'] },
  { name: 'con salmone e zucchine', bases: ALL, minutes: 15, months: SUMMER, ing: [g('Salmone', 80), g('Zucchine', 120), OLIO, qb('Limone (scorza)'), SALE],
    steps: ['Taglia le zucchine a dadini e il salmone a cubetti.', 'Rosola le zucchine nell’olio per 5 minuti, aggiungi il salmone e cuoci altri 3 minuti.', 'Completa con la scorza di limone grattugiata.'] },
  { name: 'con broccoli e acciughe', bases: [...PASTA, 'orzo', 'farro'], minutes: 15, months: WINTER, ing: [g('Broccoli', 200), g('Acciughe', 10), OLIO, qb('Aglio'), qb('Peperoncino'), SALE],
    steps: ['Lessa le cimette di broccoli per 6 minuti in acqua salata.', 'In padella sciogli le acciughe nell’olio con aglio e peperoncino, aggiungi i broccoli e schiacciali grossolanamente.'] },
  { name: 'con funghi e prezzemolo', bases: [...ALL, 'gnocchi'], minutes: 15, months: AUTUMN, ing: [g('Funghi champignon', 150), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE],
    steps: ['Pulisci i funghi con un panno e affettali.', 'Saltali a fuoco vivo con olio e aglio per 8 minuti, sala e completa con prezzemolo.'] },
  { name: 'con zucca e salvia', bases: [...ALL, 'gnocchi'], minutes: 20, months: AUTUMN, ing: [g('Zucca', 200), g('Parmigiano', 10), OLIO, qb('Salvia'), SALE],
    steps: ['Taglia la zucca a cubetti piccoli.', 'Cuocila in padella con l’olio, la salvia e mezzo bicchiere d’acqua per 12 minuti, finché diventa morbida.', 'Schiacciala in parte per ottenere una crema e completa con il parmigiano.'] },
  { name: 'con carciofi e limone', bases: ALL, minutes: 20, months: [11, 12, 1, 2, 3, 4], ing: [pz('Carciofi', 2), OLIO, qb('Limone'), qb('Prezzemolo'), qb('Aglio'), SALE],
    steps: ['Pulisci i carciofi eliminando le foglie dure, tagliali a spicchi sottili e mettili in acqua e limone.', 'Cuocili in padella con olio, aglio e poca acqua per 12 minuti.', 'Completa con prezzemolo e un po’ di scorza di limone.'] },
  { name: 'con ricotta e spinaci', bases: [...PASTA, 'gnocchi', 'orzo'], minutes: 12, ing: [g('Spinaci', 150), g('Ricotta', 60), g('Parmigiano', 10), qb('Noce moscata'), SALE],
    steps: ['Cuoci gli spinaci in padella con un pizzico di sale per 4 minuti, poi tritali.', 'Mescolali con ricotta, parmigiano e noce moscata, allungando con un po’ di acqua di cottura.'] },
  { name: 'al ragù bianco di tacchino', bases: [...PASTA, 'riso', 'orzo'], minutes: 25, ing: [g('Macinato di tacchino', 80), g('Carote', 30), g('Cipolla', 20), g('Sedano', 20), OLIO, qb('Rosmarino'), SALE],
    steps: ['Trita carota, cipolla e sedano e falli appassire nell’olio.', 'Aggiungi il macinato, sgranalo con un cucchiaio e rosolalo 5 minuti.', 'Unisci rosmarino e un mestolo di acqua calda e cuoci 12 minuti.'] },
  { name: 'con cavolfiore e olive', bases: [...PASTA, 'farro', 'orzo'], minutes: 20, months: WINTER, ing: [g('Cavolfiore', 200), g('Olive nere', 15), OLIO, qb('Aglio'), SALE],
    steps: ['Taglia il cavolfiore a cimette piccole e lessale 8 minuti.', 'Saltalo in padella con olio, aglio e olive tagliate a rondelle finché si sfalda.'] },
  { name: 'alla Norma leggera', bases: [...PASTA, 'riso'], minutes: 25, months: SUMMER, ing: [g('Melanzane', 150), g('Passata di pomodoro', 120), g('Ricotta salata', 15), OLIO, qb('Basilico'), SALE],
    steps: ['Taglia la melanzana a cubetti e cuocila in forno a 200 °C per 15 minuti con metà dell’olio.', 'Scalda la passata con il resto dell’olio per 10 minuti, aggiungi le melanzane e il basilico.', 'Completa con la ricotta salata grattugiata.'] },
  { name: 'con peperoni e mandorle', bases: ALL, minutes: 20, months: SUMMER, ing: [g('Peperoni', 150), g('Mandorle', 10), OLIO, qb('Basilico'), SALE],
    steps: ['Taglia i peperoni a listarelle e cuocili in padella con l’olio per 12 minuti.', 'Frulla metà dei peperoni con le mandorle per ottenere una crema e unisci il resto a pezzi.'] },
  { name: 'con gamberi e zucchine', bases: ALL, minutes: 15, months: SUMMER, ing: [g('Gamberi', 100), g('Zucchine', 120), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE],
    steps: ['Sguscia i gamberi; taglia le zucchine a julienne.', 'Rosola le zucchine con olio e aglio per 5 minuti, aggiungi i gamberi e cuoci 2–3 minuti.', 'Completa con prezzemolo.'] },
  { name: 'con piselli e menta', bases: ALL, minutes: 15, ing: [g('Piselli', 120), g('Cipolla', 20), OLIO, qb('Menta'), SALE],
    steps: ['Fai appassire la cipolla tritata nell’olio.', 'Aggiungi i piselli e un mestolo d’acqua, cuoci 8 minuti e frullane metà con la menta.'] },
  { name: 'con cime di rapa', bases: [...PASTA, 'orzo'], minutes: 15, months: [11, 12, 1, 2, 3], ing: [g('Cime di rapa', 200), OLIO, qb('Aglio'), qb('Peperoncino'), SALE],
    steps: ['Lava le cime di rapa e tieni foglie e cimette più tenere.', 'Lessale 5 minuti, poi saltale in padella con olio, aglio e peperoncino.'] },
  { name: 'con fagioli e cavolo nero', bases: [...PASTA, 'farro', 'orzo'], minutes: 20, months: [11, 12, 1, 2, 3], ing: [g('Fagioli cannellini cotti', 100), g('Cavolo nero', 100), OLIO, qb('Aglio'), qb('Rosmarino'), SALE],
    steps: ['Elimina la costa centrale del cavolo nero e taglia le foglie a strisce.', 'Stufalo con olio, aglio, rosmarino e poca acqua per 10 minuti, poi aggiungi i fagioli e cuoci altri 5 minuti.'] },
  { name: 'all’ortolana', bases: ALL, minutes: 25, months: SUMMER, ing: [g('Zucchine', 70), g('Peperoni', 70), g('Melanzane', 70), g('Pomodorini', 60), OLIO, qb('Basilico'), SALE],
    steps: ['Taglia tutte le verdure a dadini piccoli.', 'Cuocile in padella con l’olio partendo da melanzane e peperoni, poi zucchine e pomodorini, per circa 15 minuti in tutto.', 'Completa con il basilico.'] },
  { name: 'cacio e pepe', bases: PASTA, minutes: 12, ing: [g('Pecorino romano', 20), qb('Pepe nero')],
    steps: ['Tosta il pepe macinato in padella per un minuto e aggiungi un mestolo di acqua di cottura.', 'Fuori dal fuoco mescola il pecorino con poca acqua di cottura tiepida fino a ottenere una crema.'] },
  { name: 'con pomodorini, olive e capperi', bases: [...PASTA, 'couscous', 'farro'], minutes: 12, ing: [g('Pomodorini', 150), g('Olive nere', 15), g('Capperi', 5), OLIO, qb('Origano'), SALE],
    steps: ['Taglia i pomodorini a metà e saltali nell’olio per 5 minuti.', 'Aggiungi olive, capperi sciacquati e origano e cuoci altri 3 minuti.'] },
  { name: 'con cozze e pomodorini', bases: PASTA, minutes: 20, ing: [g('Cozze', 250), g('Pomodorini', 100), OLIO, qb('Aglio'), qb('Prezzemolo')],
    steps: ['Fai aprire le cozze in una padella coperta, a fuoco vivo, poi sgusciale e filtra il liquido.', 'Salta i pomodorini con olio e aglio, aggiungi le cozze e un po’ del loro liquido.', 'Completa con prezzemolo.'] },
  { name: 'con radicchio e noci', bases: [...PASTA, 'riso', 'farro', 'orzo'], minutes: 15, months: [10, 11, 12, 1, 2, 3], ing: [g('Radicchio', 120), g('Noci', 10), g('Parmigiano', 10), OLIO, qb('Cipolla'), SALE],
    steps: ['Fai appassire un po’ di cipolla nell’olio, aggiungi il radicchio a striscioline e cuoci 5 minuti.', 'Completa con le noci tritate e il parmigiano.'] },
]


// v1.5: more dressings
const MORE_DRESSINGS: Dressing[] = [
  { name: 'al pesto genovese', bases: [...PASTA, 'gnocchi'], minutes: 5, ing: [g('Pesto alla genovese', 25), g('Fagiolini', 60), g('Patate', 60)],
    steps: ['Taglia le patate a cubetti e i fagiolini a pezzi e cuocili nella stessa acqua della pasta.', 'In una ciotola allunga il pesto con un cucchiaio di acqua di cottura.'] },
  { name: 'al tonno e pomodorini', bases: [...PASTA, 'farro', 'couscous'], minutes: 12, ing: [g('Tonno al naturale', 60), g('Pomodorini', 120), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE],
    steps: ['Scalda l’olio con l’aglio, aggiungi i pomodorini tagliati e cuoci 5 minuti.', 'Unisci il tonno sgocciolato, scalda un minuto e completa con il prezzemolo.'] },
  { name: 'con zucca e salvia', bases: ['pasta', 'riso', 'orzo', 'gnocchi'], minutes: 20, months: AUTUMN, ing: [g('Zucca', 150), g('Parmigiano', 10), OLIO, qb('Salvia'), qb('Cipolla'), SALE],
    steps: ['Fai appassire un po’ di cipolla nell’olio con la salvia.', 'Aggiungi la zucca a dadini e un mestolo d’acqua e cuoci 12 minuti, schiacciandola in parte.', 'Completa con il parmigiano.'] },
  { name: 'ai funghi', bases: ['pasta', 'riso', 'orzo', 'farro'], minutes: 15, months: AUTUMN, ing: [g('Funghi champignon', 150), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE],
    steps: ['Pulisci e affetta i funghi.', 'Saltali a fuoco vivo con olio e aglio per 8 minuti, sala e completa con il prezzemolo.'] },
  { name: 'con broccoli e acciughe', bases: PASTA, minutes: 15, months: WINTER, ing: [g('Broccoli', 150), g('Acciughe', 10), OLIO, qb('Aglio'), qb('Peperoncino')],
    steps: ['Cuoci le cimette di broccoli nell’acqua della pasta per 5 minuti.', 'In padella sciogli le acciughe nell’olio con aglio e peperoncino e aggiungi i broccoli scolati, schiacciandoli un po’.'] },
  { name: 'con ceci e rosmarino', bases: ['pasta', 'orzo', 'farro'], minutes: 15, ing: [g('Ceci cotti', 100), OLIO, qb('Rosmarino'), qb('Aglio'), SALE],
    steps: ['Scalda olio, aglio e rosmarino, aggiungi i ceci sciacquati e un mestolo d’acqua.', 'Cuoci 8 minuti e frulla metà dei ceci per avere un sugo cremoso.'] },
  { name: 'con lenticchie e pomodoro', bases: ['pasta', 'riso', 'orzo'], minutes: 20, ing: [g('Lenticchie cotte', 100), g('Passata di pomodoro', 80), g('Carote', 30), g('Sedano', 20), OLIO, SALE],
    steps: ['Fai soffriggere carota e sedano tritati nell’olio per 4 minuti.', 'Aggiungi lenticchie e passata e cuoci 12 minuti a fuoco basso.'] },
  { name: 'con salmone e zucchine', bases: ['pasta', 'riso', 'farro'], minutes: 15, months: SUMMER, ing: [g('Salmone', 80), g('Zucchine', 120), OLIO, qb('Erba cipollina'), qb('Limone'), SALE],
    steps: ['Taglia il salmone a cubetti e le zucchine a dadini.', 'Salta le zucchine nell’olio 5 minuti, aggiungi il salmone e cuoci altri 3 minuti.', 'Completa con erba cipollina e scorza di limone.'] },
  { name: 'con ricotta e spinaci', bases: ['pasta', 'gnocchi'], minutes: 12, ing: [g('Ricotta', 60), g('Spinaci', 120), g('Parmigiano', 10), qb('Noce moscata'), SALE],
    steps: ['Salta gli spinaci in padella per 3 minuti con un pizzico di sale e tritali.', 'Mescola la ricotta con gli spinaci, il parmigiano, la noce moscata e un po’ di acqua di cottura.'] },
  { name: 'con gamberi e zucchine', bases: ['pasta', 'spaghetti', 'riso'], minutes: 15, months: SUMMER, ing: [g('Gamberi', 100), g('Zucchine', 120), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE],
    steps: ['Salta le zucchine a julienne nell’olio con l’aglio per 5 minuti.', 'Aggiungi i gamberi sgusciati e cuoci 2–3 minuti; completa con il prezzemolo.'] },
  { name: 'aglio, olio e peperoncino', bases: ['spaghetti'], minutes: 10, ing: [g('Olio extravergine', 15), qb('Aglio'), qb('Peperoncino'), qb('Prezzemolo')],
    steps: ['Scalda dolcemente l’olio con l’aglio a fettine e il peperoncino senza farli bruciare.', 'Completa con prezzemolo tritato.'] },
  { name: 'al ragù di tacchino', bases: ['pasta', 'gnocchi', 'riso'], minutes: 30, ing: [g('Macinato di tacchino', 80), g('Passata di pomodoro', 120), g('Carote', 30), g('Cipolla', 20), OLIO, SALE],
    steps: ['Soffriggi cipolla e carota tritate nell’olio per 4 minuti.', 'Aggiungi il macinato e rosolalo 5 minuti sgranandolo.', 'Unisci la passata, sala e cuoci a fuoco basso 20 minuti.'] },
  { name: 'con speck e zucchine', bases: ['pasta', 'riso', 'orzo'], minutes: 15, ing: [g('Speck', 30), g('Zucchine', 150), g('Olio extravergine', 5), qb('Cipolla')],
    steps: ['Rosola lo speck a listarelle in padella senza grassi per 2 minuti.', 'Aggiungi olio, cipolla e zucchine a rondelle e cuoci 8 minuti.'] },
  { name: 'con cavolo nero e noci', bases: ['pasta', 'farro', 'orzo'], minutes: 15, months: WINTER, ing: [g('Cavolo nero', 120), g('Noci', 10), g('Parmigiano', 10), OLIO, qb('Aglio'), SALE],
    steps: ['Sbollenta il cavolo nero senza la costa per 5 minuti.', 'Frullalo con olio, aglio, noci, parmigiano e un po’ di acqua di cottura fino a ottenere un pesto.'] },
  { name: 'con piselli e prosciutto cotto', bases: ['pasta', 'riso', 'gnocchi'], minutes: 15, ing: [g('Piselli', 100), g('Prosciutto cotto', 40), g('Olio extravergine', 5), qb('Cipolla'), SALE],
    steps: ['Fai appassire la cipolla nell’olio, aggiungi i piselli e un mestolo d’acqua e cuoci 8 minuti.', 'Unisci il prosciutto a dadini e scalda un minuto.'] },
  { name: 'con pomodorini e mozzarella', bases: ['pasta', 'farro', 'couscous'], minutes: 10, months: SUMMER, ing: [g('Pomodorini', 150), g('Mozzarella', 60), OLIO, qb('Basilico'), SALE],
    steps: ['Taglia pomodorini e mozzarella a dadini e condiscili con olio, sale e basilico.', 'Lascia insaporire mentre cuoce la base: è ottima tiepida o fredda.'] },
]

function primi(): Recipe[] {
  const out: Recipe[] = []
  for (const d of [...DRESSINGS, ...MORE_DRESSINGS])
    for (const b of BASES.filter((x) => d.bases.includes(x.key))) {
      const title = `${b.name} ${d.name}`
      out.push(
        r(title, 'primo', ['pranzo', 'cena'], Math.max(b.minutes, d.minutes) + 5, [b.ing, ...d.ing], [b.cook, ...d.steps, b.finish], {
          months: d.months,
          difficulty: d.steps.length > 2 ? 2 : 1,
        }),
      )
    }
  return out
}

// ---------------------------------------------------------------- secondi

interface Protein {
  key: string
  name: string
  ing: Ingredient
  kind: 'carne' | 'pesce' | 'veg'
}
const PROTEINS: Protein[] = [
  { key: 'pollo', name: 'Petto di pollo', ing: g('Petto di pollo', 150), kind: 'carne' },
  { key: 'tacchino', name: 'Fesa di tacchino', ing: g('Fesa di tacchino', 150), kind: 'carne' },
  { key: 'maiale', name: 'Lonza di maiale', ing: g('Lonza di maiale', 130), kind: 'carne' },
  { key: 'manzo', name: 'Straccetti di manzo', ing: g('Manzo magro a fettine', 120), kind: 'carne' },
  { key: 'salmone', name: 'Salmone', ing: g('Salmone', 150), kind: 'pesce' },
  { key: 'merluzzo', name: 'Merluzzo', ing: g('Merluzzo', 200), kind: 'pesce' },
  { key: 'orata', name: 'Filetti di orata', ing: g('Orata (filetti)', 180), kind: 'pesce' },
  { key: 'branzino', name: 'Filetti di branzino', ing: g('Branzino (filetti)', 180), kind: 'pesce' },
  { key: 'gamberi', name: 'Gamberi', ing: g('Gamberi', 150), kind: 'pesce' },
  { key: 'tofu', name: 'Tofu', ing: g('Tofu', 150), kind: 'veg' },
]

interface Method {
  name: string // "alla piastra con limone"
  for: string[]
  minutes: number
  ing: Ingredient[]
  steps: (p: Protein) => string[]
  months?: number[]
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

const METHODS: Method[] = [
  { name: 'alla piastra con limone ed erbe', for: ['pollo', 'tacchino', 'maiale', 'salmone', 'orata', 'branzino', 'gamberi', 'tofu', 'spada', 'tonno', 'vitello', 'tempeh'], minutes: 15, ing: [OLIO, qb('Limone'), qb('Erbe aromatiche'), SALE],
    steps: (p) => [`Marina ${lower(p.name)} per 10 minuti con succo di limone, erbe tritate e metà dell’olio.`, `Cuoci su una piastra ben calda ${p.kind === 'pesce' ? '3–4 minuti per lato' : '4–5 minuti per lato'}.`, 'Sala a fine cottura e condisci con il resto dell’olio.'] },
  { name: 'al forno con patate e rosmarino', for: ['pollo', 'maiale', 'salmone', 'merluzzo', 'orata', 'branzino'], minutes: 40, ing: [g('Patate', 200), OLIO, qb('Rosmarino'), qb('Aglio'), SALE],
    steps: (p) => ['Accendi il forno a 200 °C. Taglia le patate a spicchi sottili e condiscile con metà dell’olio, rosmarino e sale.', 'Cuoci le patate per 15 minuti.', `Aggiungi ${lower(p.name)} con aglio e il resto dell’olio e cuoci altri ${p.kind === 'pesce' ? '12' : '20'} minuti.`] },
  { name: 'al cartoccio con pomodorini', for: ['salmone', 'merluzzo', 'orata', 'branzino', 'spada', 'sgombro'], minutes: 25, ing: [g('Pomodorini', 100), g('Olive', 10), OLIO, qb('Prezzemolo'), SALE],
    steps: (p) => ['Accendi il forno a 190 °C.', `Su un foglio di carta forno metti ${lower(p.name)}, i pomodorini tagliati, le olive, olio, sale e prezzemolo.`, 'Chiudi il cartoccio e cuoci 15–18 minuti.'] },
  { name: 'alla pizzaiola', for: ['pollo', 'tacchino', 'manzo', 'merluzzo', 'tofu'], minutes: 20, ing: [g('Passata di pomodoro', 120), OLIO, qb('Origano'), qb('Aglio'), qb('Capperi'), SALE],
    steps: (p) => ['Scalda in padella olio e aglio, aggiungi la passata, l’origano e i capperi e cuoci 5 minuti.', `Adagia ${lower(p.name)} nel sugo, copri e cuoci ${p.kind === 'pesce' ? '8' : '10–12'} minuti girando a metà.`] },
  { name: 'impanato al forno', for: ['pollo', 'tacchino', 'merluzzo', 'salmone'], minutes: 25, ing: [g('Pangrattato', 20), OLIO, qb('Prezzemolo'), qb('Limone'), SALE],
    steps: (p) => ['Accendi il forno a 200 °C e mescola il pangrattato con prezzemolo tritato e un pizzico di sale.', `Spennella ${lower(p.name)} con l’olio e passalo nel pangrattato premendo bene.`, 'Cuoci su carta forno per 15–18 minuti, finché è dorato. Servi con limone.'] },
  { name: 'al curry con latte di cocco', for: ['pollo', 'gamberi', 'tofu'], minutes: 25, ing: [g('Latte di cocco', 80, 'ml'), g('Cipolla', 30), g('Curry in polvere', 3), OLIO, SALE],
    steps: (p) => ['Fai appassire la cipolla tritata nell’olio, aggiungi il curry e tostalo 30 secondi.', `Aggiungi ${lower(p.name)} a pezzi e rosola 4 minuti.`, 'Versa il latte di cocco e cuoci a fuoco basso 10 minuti, finché la salsa si addensa.'] },
  { name: 'all’arancia', for: ['pollo', 'tacchino', 'salmone', 'maiale'], minutes: 20, months: [11, 12, 1, 2, 3, 4], ing: [pz('Arancia', 1), OLIO, qb('Zenzero'), SALE],
    steps: (p) => [`Rosola ${lower(p.name)} nell’olio ${p.kind === 'pesce' ? '3 minuti per lato' : '5 minuti per lato'}.`, 'Aggiungi il succo dell’arancia, un po’ di scorza e un pizzico di zenzero.', 'Lascia restringere il fondo per 3 minuti e servi con la salsa.'] },
  { name: 'saltato con verdure e salsa di soia', for: ['pollo', 'manzo', 'gamberi', 'tofu', 'seitan', 'tempeh'], minutes: 20, ing: [g('Peperoni', 80), g('Zucchine', 80), g('Carote', 50), g('Salsa di soia', 10, 'ml'), OLIO, qb('Zenzero')],
    steps: (p) => ['Taglia le verdure a listarelle sottili.', `Salta ${lower(p.name)} a pezzetti in padella molto calda con l’olio per 4 minuti e mettilo da parte.`, 'Nella stessa padella salta le verdure 5 minuti, rimetti la proteina, aggiungi soia e zenzero e mescola un minuto.'] },
  { name: 'in umido con piselli', for: ['pollo', 'tacchino', 'merluzzo', 'manzo'], minutes: 30, ing: [g('Piselli', 100), g('Passata di pomodoro', 80), g('Cipolla', 20), OLIO, SALE],
    steps: (p) => ['Fai appassire la cipolla nell’olio, aggiungi passata e piselli e cuoci 10 minuti.', `Aggiungi ${lower(p.name)} a pezzi, copri e cuoci a fuoco basso ${p.kind === 'pesce' ? '8' : '15'} minuti.`] },
]


// v1.5: more proteins and methods
const MORE_PROTEINS: Protein[] = [
  { key: 'spada', name: 'Pesce spada', ing: g('Pesce spada', 150), kind: 'pesce' },
  { key: 'tonno', name: 'Tonno fresco', ing: g('Tonno fresco', 150), kind: 'pesce' },
  { key: 'sgombro', name: 'Sgombro', ing: g('Sgombro', 150), kind: 'pesce' },
  { key: 'vitello', name: 'Fesa di vitello', ing: g('Vitello (fesa)', 130), kind: 'carne' },
  { key: 'seitan', name: 'Seitan', ing: g('Seitan', 120), kind: 'veg' },
  { key: 'tempeh', name: 'Tempeh', ing: g('Tempeh', 120), kind: 'veg' },
]
const MORE_METHODS: Method[] = [
  { name: 'in crosta di pistacchi', for: ['salmone', 'merluzzo', 'spada', 'tonno', 'pollo'], minutes: 20, ing: [g('Pistacchi', 15), OLIO, qb('Scorza di limone'), SALE],
    steps: (p) => ['Accendi il forno a 200 °C e trita grossolanamente i pistacchi con la scorza di limone.', `Spennella ${lower(p.name)} con l’olio, salalo e premi sopra la granella.`, `Cuoci ${p.kind === 'pesce' ? '10–12' : '18'} minuti.`] },
  { name: 'alla griglia con salmoriglio', for: ['spada', 'tonno', 'sgombro', 'pollo', 'vitello'], minutes: 15, months: SUMMER, ing: [OLIO, qb('Limone'), qb('Origano'), qb('Aglio'), SALE],
    steps: (p) => ['Prepara il salmoriglio: sbatti olio, succo di limone, origano, aglio tritato e sale.', `Griglia ${lower(p.name)} su una piastra rovente ${p.kind === 'pesce' ? '2–3 minuti' : '4 minuti'} per lato.`, 'Servi irrorato con il salmoriglio.'] },
  { name: 'alla mediterranea', for: ['spada', 'tonno', 'merluzzo', 'seitan', 'tempeh'], minutes: 20, ing: [g('Pomodorini', 120), g('Olive', 10), g('Capperi', 5), OLIO, qb('Origano'), SALE],
    steps: (p) => ['Salta i pomodorini tagliati nell’olio per 4 minuti con olive e capperi.', `Aggiungi ${lower(p.name)} e cuoci coperto ${p.kind === 'pesce' ? '6–8' : '8'} minuti, girando a metà.`, 'Completa con origano.'] },
  { name: 'al limone', for: ['pollo', 'tacchino', 'vitello', 'seitan'], minutes: 15, ing: [g('Farina 00', 10), OLIO, qb('Limone'), qb('Prezzemolo'), SALE],
    steps: (p) => [`Infarina leggermente ${lower(p.name)} a fettine sottili.`, 'Rosola in padella con l’olio 2 minuti per lato.', 'Aggiungi il succo di mezzo limone e un cucchiaio d’acqua, lascia addensare un minuto e completa con prezzemolo.'] },
  { name: 'agli agrumi e finocchi', for: ['sgombro', 'salmone', 'orata', 'branzino'], minutes: 25, months: WINTER, ing: [g('Finocchi', 150), pz('Arancia', 1), OLIO, SALE],
    steps: (p) => ['Accendi il forno a 190 °C e affetta sottilmente il finocchio.', `Disponi in teglia il finocchio con metà dell’olio, sopra ${lower(p.name)} e qualche fetta d’arancia.`, 'Cuoci 15–18 minuti e completa con il succo dell’arancia rimasta e il resto dell’olio.'] },
  { name: 'al sesamo con salsa di soia', for: ['tonno', 'salmone', 'pollo', 'tofu', 'tempeh'], minutes: 15, ing: [g('Semi di sesamo', 10), g('Salsa di soia', 10, 'ml'), OLIO, qb('Zenzero')],
    steps: (p) => [`Spennella ${lower(p.name)} con un po’ di soia e passalo nei semi di sesamo.`, `Scottalo in padella con l’olio ${p.kind === 'pesce' ? '1–2 minuti per lato (il tonno resta rosato)' : '4 minuti per lato'}.`, 'Servi con il resto della soia mescolata allo zenzero.'] },
]

const SIDE_FOR: Record<string, string[]> = {
  carne: ['Verdure grigliate', 'Spinaci aglio e olio', 'Insalata mista'],
  pesce: ['Zucchine trifolate', 'Broccoli al vapore con limone', 'Finocchi gratinati'],
  veg: ['Carote al forno con cumino', 'Insalata mista', 'Verdure grigliate'],
}

function secondi(): Recipe[] {
  const out: Recipe[] = []
  for (const m of [...METHODS, ...MORE_METHODS])
    for (const p of [...PROTEINS, ...MORE_PROTEINS].filter((x) => m.for.includes(x.key))) {
      const title = `${p.name} ${m.name}`
      out.push(r(title, 'secondo', ['pranzo', 'cena'], m.minutes, [p.ing, ...m.ing], m.steps(p), { months: m.months, pairs: SIDE_FOR[p.kind], difficulty: m.minutes > 25 ? 2 : 1 }))
    }
  return out
}

// ---------------------------------------------------------------- bowls

interface BowlBase { name: string; ing: Ingredient; cook: string }
const BOWL_BASES: BowlBase[] = [
  { name: 'quinoa', ing: g('Quinoa', 70), cook: 'Sciacqua la quinoa e cuocila in acqua salata per 12 minuti, poi lasciala intiepidire.' },
  { name: 'riso basmati', ing: g('Riso basmati', 70), cook: 'Cuoci il riso in acqua salata per 12 minuti, scolalo e lascialo intiepidire.' },
  { name: 'farro', ing: g('Farro perlato', 70), cook: 'Cuoci il farro in acqua salata per 25 minuti, scolalo e lascialo intiepidire.' },
  { name: 'cous cous', ing: g('Cous cous', 70), cook: 'Copri il cous cous con lo stesso volume di acqua bollente salata, lascialo 5 minuti e sgranalo.' },
  { name: 'patate', ing: g('Patate', 200), cook: 'Lessa le patate a cubetti in acqua salata per 10 minuti e lasciale intiepidire.' },
]
interface BowlTop { name: string; ing: Ingredient[]; prep: string }
const BOWL_TOPS: BowlTop[] = [
  { name: 'pollo, pomodorini e rucola', ing: [g('Petto di pollo', 120), g('Pomodorini', 100), g('Rucola', 30)], prep: 'Cuoci il pollo alla piastra 5 minuti per lato e taglialo a striscioline; taglia i pomodorini.' },
  { name: 'tonno, fagiolini e olive', ing: [g('Tonno al naturale', 80), g('Fagiolini', 120), g('Olive', 10)], prep: 'Lessa i fagiolini 8 minuti; sgocciola il tonno.' },
  { name: 'salmone, avocado e cetriolo', ing: [g('Salmone', 100), g('Avocado', 50), g('Cetrioli', 80), qb('Semi di sesamo')], prep: 'Cuoci il salmone in padella 3 minuti per lato e sfaldalo; taglia avocado e cetriolo a dadini.' },
  { name: 'ceci, carote e spinacino', ing: [g('Ceci cotti', 120), g('Carote', 80), g('Spinacino', 30)], prep: 'Grattugia le carote e sciacqua i ceci.' },
  { name: 'uova sode e verdure grigliate', ing: [pz('Uova', 2), g('Zucchine', 80), g('Peperoni', 80)], prep: 'Rassoda le uova in 9 minuti; griglia zucchine e peperoni a fette.' },
  { name: 'feta, pomodori e cetrioli', ing: [g('Feta', 60), g('Pomodori', 120), g('Cetrioli', 80), qb('Origano')], prep: 'Taglia pomodori e cetrioli a dadini e sbriciola la feta.' },
  { name: 'gamberi, mais e zucchine', ing: [g('Gamberi', 120), g('Mais', 40), g('Zucchine', 100)], prep: 'Salta i gamberi in padella 3 minuti; taglia le zucchine a julienne.' },
  { name: 'mozzarella, pomodorini e basilico', ing: [g('Mozzarella', 100), g('Pomodorini', 120), qb('Basilico')], prep: 'Taglia mozzarella e pomodorini a pezzi.' },
]


const MORE_BOWL_BASES: BowlBase[] = [
  { name: 'bulgur', ing: g('Bulgur', 70), cook: 'Cuoci il bulgur in acqua salata per 10 minuti, scolalo e sgranalo.' },
  { name: 'riso venere', ing: g('Riso venere', 70), cook: 'Cuoci il riso venere in acqua salata per circa 18 minuti, scolalo e lascialo intiepidire.' },
]
const MORE_BOWL_TOPS: BowlTop[] = [
  { name: 'tofu, edamame e carote', ing: [g('Tofu', 100), g('Edamame surgelati', 60), g('Carote', 60), qb('Semi di sesamo')], prep: 'Rosola il tofu a cubetti in padella 6 minuti; lessa gli edamame 4 minuti; grattugia le carote.' },
  { name: 'tacchino, mais e peperoni', ing: [g('Fesa di tacchino', 120), g('Mais', 40), g('Peperoni', 100)], prep: 'Cuoci il tacchino alla piastra e taglialo a striscioline; taglia i peperoni a dadini.' },
  { name: 'lenticchie, zucca e rucola', ing: [g('Lenticchie cotte', 120), g('Zucca', 120), g('Rucola', 30)], prep: 'Cuoci la zucca a dadini in forno a 200 °C per 20 minuti; sciacqua le lenticchie.' },
  { name: 'bresaola, rucola e grana', ing: [g('Bresaola', 60), g('Rucola', 40), g('Grana', 15), g('Pomodorini', 80)], prep: 'Taglia la bresaola a striscioline, il grana a scaglie e i pomodorini a metà.' },
  { name: 'salmone affumicato, avocado e ravanelli', ing: [g('Salmone affumicato', 60), g('Avocado', 50), g('Ravanelli', 50)], prep: 'Taglia il salmone a straccetti, l’avocado a dadini e i ravanelli a fettine sottili.' },
  { name: 'hummus, cetrioli e pomodori', ing: [g('Hummus', 60), g('Cetrioli', 80), g('Pomodori', 100), g('Ceci cotti', 50)], prep: 'Taglia cetrioli e pomodori a dadini; metti l’hummus al centro della ciotola.' },
]

function bowls(): Recipe[] {
  const out: Recipe[] = []
  for (const b of [...BOWL_BASES, ...MORE_BOWL_BASES])
    for (const t of [...BOWL_TOPS, ...MORE_BOWL_TOPS]) {
      const title = `Bowl di ${b.name} con ${t.name}`
      out.push(r(title, 'insalata', ['pranzo', 'cena'], 20, [b.ing, ...t.ing, OLIO, qb('Limone'), SALE], [b.cook, t.prep, 'Componi la ciotola, condisci con olio, limone, sale e pepe e mescola al momento di mangiare.']))
    }
  return out
}

// ---------------------------------------------------------------- frittate e uova

const FRITTATA_VEG: [string, Ingredient, number[] | undefined][] = [
  ['zucchine', g('Zucchine', 150), SUMMER], ['spinaci', g('Spinaci', 150), undefined], ['cipolle', g('Cipolla', 100), undefined],
  ['funghi', g('Funghi champignon', 150), AUTUMN], ['asparagi', g('Asparagi', 150), [3, 4, 5]], ['peperoni', g('Peperoni', 150), SUMMER],
  ['carciofi', pz('Carciofi', 2), [11, 12, 1, 2, 3, 4]], ['patate', g('Patate', 150), undefined],
]
const ARTICLE: Record<string, string> = { zucchine: 'le zucchine', spinaci: 'gli spinaci', cipolle: 'le cipolle', funghi: 'i funghi', asparagi: 'gli asparagi', peperoni: 'i peperoni', carciofi: 'i carciofi puliti', patate: 'le patate' }
function uova(): Recipe[] {
  const out = FRITTATA_VEG.map(([v, ing, months]) =>
    r(`Frittata al forno con ${v}`, 'secondo', ['pranzo', 'cena'], 25, [pz('Uova', 2), ing, g('Parmigiano', 10), g('Olio extravergine', 5), SALE], [
      'Accendi il forno a 180 °C.', `Taglia ${ARTICLE[v]} a pezzi piccoli e cuoci${v === 'spinaci' ? 'li' : v === 'cipolle' || v === 'zucchine' || v === 'patate' ? 'le' : 'li'} 5 minuti in padella con l’olio.`,
      'Sbatti le uova con parmigiano, sale e pepe, unisci le verdure e versa in una teglia piccola con carta forno.', 'Cuoci 15 minuti, finché la frittata è soda al centro.',
    ], { months, pairs: ['Insalata mista'] }),
  )
  out.push(
    r('Uova al pomodoro', 'secondo', ['pranzo', 'cena'], 20, [pz('Uova', 2), g('Passata di pomodoro', 150), OLIO, qb('Basilico'), SALE], ['Cuoci la passata con olio e sale per 8 minuti in una padella piccola.', 'Fai due incavi nel sugo, rompi dentro le uova, copri e cuoci 5–6 minuti.', 'Completa con basilico.']),
    r('Shakshuka', 'piatto unico', ['pranzo', 'cena'], 25, [pz('Uova', 2), g('Pomodori pelati', 200), g('Peperoni', 100), g('Cipolla', 40), OLIO, qb('Cumino'), qb('Paprika'), SALE, g('Pane integrale', 50)], ['Fai appassire cipolla e peperoni a listarelle nell’olio per 8 minuti.', 'Aggiungi pelati, cumino e paprika e cuoci 10 minuti.', 'Rompi le uova nel sugo, copri e cuoci 6 minuti. Servi con il pane.'], { difficulty: 2 }),
    r('Omelette ai funghi e formaggio', 'secondo', ['pranzo', 'cena'], 12, [pz('Uova', 2), g('Funghi champignon', 80), g('Emmental', 20), g('Olio extravergine', 5), SALE], ['Salta i funghi affettati in padella con l’olio per 5 minuti.', 'Sbatti le uova con sale, versale nella padella, cuoci 2 minuti, aggiungi funghi e formaggio e chiudi a metà.']),
    r('Uova in camicia su spinaci', 'secondo', ['pranzo', 'cena'], 15, [pz('Uova', 2), g('Spinaci', 150), g('Olio extravergine', 5), qb('Aceto'), SALE], ['Salta gli spinaci con olio e sale per 3 minuti.', 'Porta a leggero bollore un pentolino d’acqua con un cucchiaio di aceto, crea un vortice e versa un uovo alla volta: cuoci 3 minuti.', 'Servi le uova sugli spinaci.'], { difficulty: 2 }),
  )
  return out
}

// ---------------------------------------------------------------- handwritten

const HAND: Recipe[] = [
  // colazioni
  r('Porridge con mela e cannella', 'colazione', ['colazione'], 10, [g('Fiocchi d’avena', 40), g('Latte', 200, 'ml'), pz('Mela', 1), qb('Cannella'), g('Miele', 5)], ['Porta a bollore il latte con i fiocchi d’avena e cuoci 4–5 minuti mescolando.', 'Aggiungi la mela a dadini e la cannella, cuoci un altro minuto e completa con il miele.']),
  r('Overnight oats ai frutti di bosco', 'colazione', ['colazione'], 5, [g('Fiocchi d’avena', 40), g('Yogurt greco', 100), g('Latte', 80, 'ml'), g('Frutti di bosco', 80), g('Semi di chia', 5)], ['La sera prima mescola in un barattolo avena, yogurt, latte e semi di chia.', 'Lascia in frigo tutta la notte e al mattino aggiungi i frutti di bosco.']),
  r('Yogurt greco, granola e miele', 'colazione', ['colazione', 'spuntino'], 3, [g('Yogurt greco', 150), g('Granola', 30), g('Miele', 10), g('Frutta di stagione', 80)], ['Metti lo yogurt in una ciotola, aggiungi la frutta a pezzi, la granola e il miele.']),
  r('Pancake avena e banana', 'colazione', ['colazione'], 15, [g('Fiocchi d’avena', 40), pz('Banana', 1), pz('Uova', 1), g('Latte', 50, 'ml'), qb('Lievito per dolci')], ['Frulla avena, banana, uovo, latte e un pizzico di lievito.', 'Cuoci piccoli pancake in una padella antiaderente calda, 2 minuti per lato.']),
  r('Toast con avocado e uovo', 'colazione', ['colazione', 'pranzo'], 10, [g('Pane integrale', 60), g('Avocado', 60), pz('Uova', 1), qb('Limone'), qb('Peperoncino'), SALE], ['Tosta il pane.', 'Schiaccia l’avocado con limone e sale e spalmalo sul pane.', 'Completa con l’uovo cotto in camicia o all’occhio di bue e un pizzico di peperoncino.']),
  r('Toast con ricotta, miele e noci', 'colazione', ['colazione'], 5, [g('Pane integrale', 60), g('Ricotta', 60), g('Miele', 10), g('Noci', 10)], ['Tosta il pane, spalma la ricotta e completa con miele e noci tritate.']),
  r('Chia pudding al cacao', 'colazione', ['colazione', 'spuntino'], 5, [g('Semi di chia', 20), g('Latte', 150, 'ml'), g('Cacao amaro', 5), g('Miele', 5), pz('Banana', 1)], ['Mescola chia, latte, cacao e miele e lascia in frigo almeno 3 ore (o tutta la notte).', 'Servi con la banana a rondelle.']),
  r('Smoothie bowl ai frutti rossi', 'colazione', ['colazione'], 5, [g('Frutti di bosco surgelati', 120), pz('Banana', 1), g('Yogurt greco', 80), g('Granola', 20)], ['Frulla frutti di bosco, banana e yogurt finché la crema è densa.', 'Versa in una ciotola e completa con la granola.']),
  r('Bircher muesli', 'colazione', ['colazione'], 5, [g('Fiocchi d’avena', 40), pz('Mela', 1), g('Yogurt bianco', 100), g('Latte', 60, 'ml'), g('Nocciole', 10)], ['Grattugia la mela e mescolala con avena, yogurt e latte.', 'Lascia riposare 15 minuti (o tutta la notte) e completa con le nocciole tritate.']),
  r('Fette biscottate con crema di frutta secca e banana', 'colazione', ['colazione'], 3, [g('Fette biscottate integrali', 30), g('Burro di arachidi', 15), pz('Banana', 1)], ['Spalma il burro di arachidi sulle fette e completa con la banana a rondelle.']),
  r('Uova strapazzate e pane tostato', 'colazione', ['colazione'], 8, [pz('Uova', 2), g('Pane integrale', 50), g('Olio extravergine', 5), qb('Erba cipollina'), SALE], ['Sbatti le uova con sale, cuocile a fuoco basso mescolando di continuo per 2–3 minuti.', 'Servi sul pane tostato con erba cipollina.']),
  r('Skyr con kiwi e semi', 'colazione', ['colazione', 'spuntino'], 3, [g('Skyr', 150), pz('Kiwi', 2), g('Semi misti', 10)], ['Sbuccia i kiwi, tagliali a pezzi e uniscili allo skyr con i semi.'], { months: [11, 12, 1, 2, 3, 4] }),
  r('Muffin avena e mirtilli', 'colazione', ['colazione', 'spuntino'], 30, [g('Fiocchi d’avena', 40), pz('Uova', 1), g('Yogurt bianco', 50), g('Mirtilli', 40), g('Miele', 10), qb('Lievito per dolci')], ['Accendi il forno a 180 °C.', 'Frulla avena, uovo, yogurt, miele e lievito, poi aggiungi i mirtilli.', 'Dividi in 2–3 pirottini e cuoci 20 minuti.'], { difficulty: 2 }),
  r('Latte, caffè e pane con marmellata', 'colazione', ['colazione'], 5, [g('Latte', 200, 'ml'), g('Pane integrale', 50), g('Marmellata', 20)], ['Scalda il latte e prepara il caffè; spalma la marmellata sul pane.']),
  // spuntini
  r('Hummus con bastoncini di carote', 'spuntino', ['spuntino'], 10, [g('Ceci cotti', 80), g('Tahina', 5), qb('Limone'), qb('Aglio'), g('Carote', 100)], ['Frulla ceci, tahina, limone, un pezzetto d’aglio e due cucchiai d’acqua fino a renderli cremosi.', 'Servi con le carote tagliate a bastoncini.']),
  r('Mela e mandorle', 'spuntino', ['spuntino'], 1, [pz('Mela', 1), g('Mandorle', 15)], ['Taglia la mela a spicchi e accompagnala con le mandorle.']),
  r('Gallette con burro di arachidi', 'spuntino', ['spuntino'], 2, [g('Gallette di riso', 20), g('Burro di arachidi', 10)], ['Spalma il burro di arachidi sulle gallette.']),
  r('Edamame al sale', 'spuntino', ['spuntino'], 8, [g('Edamame surgelati', 100), qb('Sale grosso')], ['Lessa gli edamame 5 minuti in acqua salata, scolali e completa con poco sale grosso.']),
  r('Energy balls datteri e avena', 'spuntino', ['spuntino'], 15, [g('Datteri', 30), g('Fiocchi d’avena', 20), g('Cacao amaro', 5), g('Mandorle', 10)], ['Frulla tutti gli ingredienti fino a ottenere un impasto compatto.', 'Forma 4 palline e lasciale in frigo 30 minuti.']),
  r('Ceci croccanti al forno', 'spuntino', ['spuntino'], 30, [g('Ceci cotti', 100), g('Olio extravergine', 5), qb('Paprika'), SALE], ['Asciuga bene i ceci, condiscili con olio, paprika e sale.', 'Cuocili a 200 °C per 25 minuti, mescolando a metà.']),
  r('Smoothie banana e cacao', 'spuntino', ['spuntino', 'colazione'], 3, [pz('Banana', 1), g('Latte', 200, 'ml'), g('Cacao amaro', 5)], ['Frulla tutto con qualche cubetto di ghiaccio.']),
  r('Yogurt, noci e cannella', 'spuntino', ['spuntino'], 2, [g('Yogurt bianco', 125), g('Noci', 10), qb('Cannella')], ['Completa lo yogurt con noci tritate e cannella.']),
  r('Crackers integrali con ricotta e pomodorini', 'spuntino', ['spuntino'], 3, [g('Crackers integrali', 25), g('Ricotta', 50), g('Pomodorini', 60)], ['Spalma la ricotta sui crackers e completa con i pomodorini a fettine.']),
  r('Bresaola, rucola e grana', 'spuntino', ['spuntino', 'pranzo'], 3, [g('Bresaola', 50), g('Rucola', 30), g('Grana', 10), qb('Limone')], ['Disponi la bresaola, aggiungi rucola e scaglie di grana e condisci con limone.']),
  r('Pop corn in padella', 'spuntino', ['spuntino'], 8, [g('Mais da pop corn', 30), g('Olio extravergine', 5), qb('Sale')], ['Scalda l’olio in una pentola con coperchio, aggiungi il mais, copri e scuoti finché smette di scoppiare. Sala.']),
  r('Kefir con frutta', 'spuntino', ['spuntino', 'colazione'], 2, [g('Kefir', 200, 'ml'), g('Frutta di stagione', 100)], ['Servi il kefir con la frutta a pezzi o frullali insieme.']),
  // zuppe e piatti unici
  r('Minestrone di verdure', 'zuppa', ['pranzo', 'cena'], 45, [g('Verdure miste per minestrone', 300), g('Patate', 80), g('Fagioli borlotti cotti', 60), OLIO, qb('Basilico'), SALE], ['Taglia le verdure a dadini.', 'Mettile in una pentola con acqua fredda salata (circa 500 ml a porzione) e cuoci 35 minuti.', 'Aggiungi i fagioli negli ultimi 10 minuti e completa con olio a crudo e basilico.'], { difficulty: 2 }),
  r('Zuppa di lenticchie', 'zuppa', ['pranzo', 'cena'], 40, [g('Lenticchie secche', 70), g('Carote', 40), g('Sedano', 30), g('Cipolla', 30), g('Passata di pomodoro', 50), OLIO, qb('Alloro'), SALE], ['Trita carota, sedano e cipolla e falli appassire nell’olio.', 'Aggiungi lenticchie sciacquate, passata, alloro e acqua a coprire abbondantemente.', 'Cuoci 30–35 minuti finché le lenticchie sono morbide.']),
  r('Vellutata di zucca', 'zuppa', ['pranzo', 'cena'], 30, [g('Zucca', 300), g('Patate', 80), g('Cipolla', 30), OLIO, qb('Noce moscata'), SALE], ['Fai appassire la cipolla nell’olio, aggiungi zucca e patate a cubetti e copri d’acqua.', 'Cuoci 20 minuti e frulla. Regola di sale e completa con noce moscata.'], { months: AUTUMN }),
  r('Vellutata di carote e zenzero', 'zuppa', ['pranzo', 'cena'], 30, [g('Carote', 250), g('Patate', 80), g('Cipolla', 30), qb('Zenzero fresco'), OLIO, SALE], ['Fai appassire cipolla e zenzero grattugiato nell’olio.', 'Aggiungi carote e patate a rondelle, copri d’acqua e cuoci 20 minuti, poi frulla.']),
  r('Crema di piselli e menta', 'zuppa', ['pranzo', 'cena'], 20, [g('Piselli', 200), g('Cipolla', 30), OLIO, qb('Menta'), SALE], ['Fai appassire la cipolla nell’olio, aggiungi i piselli e acqua a filo.', 'Cuoci 10 minuti e frulla con la menta.']),
  r('Zuppa di ceci e rosmarino', 'zuppa', ['pranzo', 'cena'], 25, [g('Ceci cotti', 150), g('Passata di pomodoro', 50), OLIO, qb('Rosmarino'), qb('Aglio'), g('Pane integrale', 40), SALE], ['Scalda olio, aglio e rosmarino, aggiungi ceci, passata e 300 ml d’acqua.', 'Cuoci 15 minuti e frulla metà della zuppa. Servi con pane tostato.']),
  r('Pasta e fagioli', 'piatto unico', ['pranzo', 'cena'], 35, [g('Pasta mista', 60), g('Fagioli borlotti cotti', 150), g('Passata di pomodoro', 50), g('Cipolla', 20), OLIO, qb('Rosmarino'), SALE], ['Fai appassire la cipolla nell’olio con il rosmarino, aggiungi fagioli e passata e copri con acqua.', 'Cuoci 15 minuti e frulla un terzo dei fagioli.', 'Aggiungi la pasta e cuocila direttamente nella zuppa, aggiungendo acqua se serve.'], { difficulty: 2 }),
  r('Pasta e ceci', 'piatto unico', ['pranzo', 'cena'], 30, [g('Ditalini', 60), g('Ceci cotti', 150), OLIO, qb('Aglio'), qb('Rosmarino'), SALE], ['Scalda olio, aglio e rosmarino, aggiungi i ceci e copri con acqua; cuoci 10 minuti.', 'Frulla metà dei ceci, aggiungi la pasta e cuocila nella crema.']),
  r('Ribollita', 'zuppa', ['pranzo', 'cena'], 60, [g('Cavolo nero', 100), g('Verza', 80), g('Fagioli cannellini cotti', 120), g('Pane raffermo', 50), g('Carote', 40), g('Cipolla', 30), OLIO, SALE], ['Fai appassire cipolla e carote nell’olio, aggiungi cavolo nero e verza a strisce e copri d’acqua.', 'Cuoci 30 minuti, aggiungi i fagioli (metà frullati) e cuoci altri 10 minuti.', 'Servi versando la zuppa sul pane a fette, con un filo d’olio.'], { months: [11, 12, 1, 2, 3], difficulty: 2 }),
  r('Dahl di lenticchie rosse', 'piatto unico', ['pranzo', 'cena'], 30, [g('Lenticchie rosse', 70), g('Latte di cocco', 50, 'ml'), g('Pomodori pelati', 100), g('Cipolla', 30), qb('Curcuma'), qb('Zenzero'), g('Riso basmati', 50), SALE], ['Fai appassire la cipolla con zenzero e curcuma.', 'Aggiungi lenticchie, pelati e 250 ml d’acqua e cuoci 15 minuti, poi il latte di cocco per altri 5.', 'Servi con il riso lessato.']),
  r('Chili sin carne', 'piatto unico', ['pranzo', 'cena'], 35, [g('Fagioli rossi cotti', 150), g('Mais', 40), g('Pomodori pelati', 150), g('Peperoni', 80), g('Cipolla', 30), qb('Cumino'), qb('Paprika'), OLIO, SALE], ['Fai appassire cipolla e peperoni a dadini nell’olio.', 'Aggiungi spezie, pelati, fagioli e mais e cuoci 20 minuti finché si addensa.']),
  r('Polpette di ceci al forno', 'secondo', ['pranzo', 'cena'], 35, [g('Ceci cotti', 150), g('Pangrattato', 20), g('Parmigiano', 10), qb('Prezzemolo'), qb('Aglio'), g('Olio extravergine', 5), SALE], ['Frulla i ceci con parmigiano, prezzemolo, aglio e sale; aggiungi pangrattato finché l’impasto si modella.', 'Forma 6–8 polpette, spennellale d’olio e cuocile a 200 °C per 20 minuti girandole a metà.'], { pairs: ['Insalata mista', 'Carote al forno con cumino'], difficulty: 2 }),
  r('Burger di lenticchie', 'secondo', ['pranzo', 'cena'], 30, [g('Lenticchie cotte', 150), g('Fiocchi d’avena', 25), g('Carote', 40), qb('Cumino'), g('Olio extravergine', 5), SALE], ['Frulla lenticchie, avena, carota grattugiata, cumino e sale.', 'Forma 2 burger e cuocili in padella con l’olio 4 minuti per lato.'], { pairs: ['Verdure grigliate'] }),
  r('Falafel al forno', 'secondo', ['pranzo', 'cena'], 35, [g('Ceci cotti', 150), g('Cipolla', 20), qb('Prezzemolo'), qb('Cumino'), qb('Coriandolo'), g('Farina di ceci', 15), g('Olio extravergine', 5), SALE], ['Frulla ceci, cipolla, erbe, spezie e farina fino a un impasto grossolano.', 'Forma 8 palline, spennellale d’olio e cuocile a 200 °C per 20 minuti.'], { pairs: ['Insalata mista'], difficulty: 2 }),
  r('Poke di salmone', 'piatto unico', ['pranzo', 'cena'], 25, [g('Riso basmati', 70), g('Salmone', 100), g('Avocado', 50), g('Edamame surgelati', 40), g('Cetrioli', 60), g('Salsa di soia', 10, 'ml'), qb('Semi di sesamo')], ['Cuoci il riso e lascialo intiepidire.', 'Cuoci il salmone in padella 3 minuti per lato (o usalo crudo solo se abbattuto) e taglialo a cubetti; lessa gli edamame 4 minuti.', 'Componi la ciotola e condisci con soia e sesamo.']),
  r('Piadina integrale con bresaola e rucola', 'piatto unico', ['pranzo', 'cena'], 5, [pz('Piadina integrale', 1), g('Bresaola', 50), g('Rucola', 30), g('Stracchino', 40)], ['Scalda la piadina in padella 1 minuto per lato.', 'Farciscila con stracchino, bresaola e rucola e piegala a metà.']),
  r('Wrap di pollo e verdure croccanti', 'piatto unico', ['pranzo', 'cena'], 15, [pz('Tortilla integrale', 1), g('Petto di pollo', 100), g('Lattuga', 30), g('Carote', 40), g('Yogurt greco', 30), qb('Limone'), SALE], ['Cuoci il pollo alla piastra e taglialo a strisce.', 'Mescola lo yogurt con limone e sale.', 'Farcisci la tortilla con pollo, lattuga, carote grattugiate e salsa, poi arrotolala.']),
  r('Insalata di riso estiva', 'insalata', ['pranzo'], 20, [g('Riso', 70), g('Tonno al naturale', 60), g('Pomodorini', 80), g('Mais', 30), g('Olive', 10), OLIO, SALE], ['Cuoci il riso e raffreddalo sotto l’acqua.', 'Mescolalo con tonno, pomodorini a pezzi, mais e olive e condisci con olio.'], { months: SUMMER }),
  r('Pizza integrale con verdure', 'piatto unico', ['cena'], 40, [g('Impasto per pizza integrale', 180), g('Passata di pomodoro', 60), g('Mozzarella', 80), g('Zucchine', 60), g('Peperoni', 60), OLIO], ['Accendi il forno al massimo.', 'Stendi l’impasto in teglia, condisci con passata, verdure a fette sottili e olio.', 'Cuoci 12 minuti, aggiungi la mozzarella e cuoci altri 5 minuti.'], { difficulty: 2 }),
  // contorni
  r('Verdure grigliate', 'contorno', ['pranzo', 'cena'], 20, [g('Zucchine', 100), g('Melanzane', 100), g('Peperoni', 100), OLIO, qb('Erbe aromatiche'), SALE], ['Taglia le verdure a fette di mezzo centimetro.', 'Grigliale su una piastra calda 3–4 minuti per lato e condiscile con olio, sale ed erbe.'], { months: SUMMER }),
  r('Zucchine trifolate', 'contorno', ['pranzo', 'cena'], 15, [g('Zucchine', 200), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE], ['Taglia le zucchine a rondelle e cuocile in padella con olio e aglio per 10 minuti.', 'Completa con prezzemolo.'], { months: SUMMER }),
  r('Spinaci aglio e olio', 'contorno', ['pranzo', 'cena'], 10, [g('Spinaci', 200), OLIO, qb('Aglio'), SALE], ['Scalda olio e aglio, aggiungi gli spinaci lavati e cuoci 4 minuti mescolando.']),
  r('Broccoli al vapore con limone', 'contorno', ['pranzo', 'cena'], 12, [g('Broccoli', 200), OLIO, qb('Limone'), SALE], ['Cuoci le cimette al vapore per 8 minuti.', 'Condisci con olio, limone e sale.'], { months: WINTER }),
  r('Finocchi gratinati', 'contorno', ['pranzo', 'cena'], 30, [g('Finocchi', 200), g('Parmigiano', 10), g('Pangrattato', 10), OLIO, SALE], ['Taglia i finocchi a spicchi e sbollentali 5 minuti.', 'Mettili in una teglia con olio, parmigiano e pangrattato e gratina a 200 °C per 15 minuti.'], { months: WINTER }),
  r('Carote al forno con cumino', 'contorno', ['pranzo', 'cena'], 30, [g('Carote', 200), OLIO, qb('Cumino'), SALE], ['Taglia le carote a bastoncini, condiscile con olio, cumino e sale.', 'Cuocile a 200 °C per 25 minuti.']),
  r('Cavolfiore al forno con curcuma', 'contorno', ['pranzo', 'cena'], 30, [g('Cavolfiore', 250), OLIO, qb('Curcuma'), SALE], ['Dividi il cavolfiore in cimette, condiscile con olio, curcuma e sale.', 'Cuocile a 200 °C per 25 minuti, finché sono dorate.'], { months: WINTER }),
  r('Fagiolini e patate', 'contorno', ['pranzo', 'cena'], 20, [g('Fagiolini', 150), g('Patate', 100), OLIO, qb('Prezzemolo'), SALE], ['Lessa le patate a cubetti e i fagiolini per 10 minuti.', 'Condiscili tiepidi con olio, sale e prezzemolo.']),
  r('Insalata mista', 'contorno', ['pranzo', 'cena'], 5, [g('Insalata mista', 80), g('Pomodori', 80), g('Carote', 40), OLIO, qb('Aceto'), SALE], ['Lava e asciuga l’insalata, aggiungi pomodori a spicchi e carote grattugiate e condisci.']),
  r('Peperonata leggera', 'contorno', ['pranzo', 'cena'], 30, [g('Peperoni', 200), g('Cipolla', 40), g('Pomodori pelati', 80), OLIO, SALE], ['Cuoci cipolla e peperoni a listarelle nell’olio per 10 minuti.', 'Aggiungi i pelati e cuoci a fuoco basso altri 15 minuti.'], { months: SUMMER }),
  r('Zucca al forno con rosmarino', 'contorno', ['pranzo', 'cena'], 30, [g('Zucca', 250), OLIO, qb('Rosmarino'), SALE], ['Taglia la zucca a fette con la buccia, condiscila con olio, rosmarino e sale.', 'Cuocila a 200 °C per 25 minuti.'], { months: AUTUMN }),
  r('Asparagi al vapore', 'contorno', ['pranzo', 'cena'], 15, [g('Asparagi', 200), OLIO, qb('Limone'), SALE], ['Elimina la parte dura dei gambi e cuoci gli asparagi al vapore 8–10 minuti.', 'Condisci con olio, sale e limone.'], { months: [3, 4, 5] }),
  r('Verza stufata', 'contorno', ['pranzo', 'cena'], 25, [g('Verza', 250), g('Cipolla', 30), OLIO, SALE], ['Taglia la verza a strisce sottili.', 'Stufala con cipolla, olio e mezzo bicchiere d’acqua per 20 minuti, coperta.'], { months: [10, 11, 12, 1, 2, 3] }),
  r('Patate al forno al rosmarino', 'contorno', ['pranzo', 'cena'], 40, [g('Patate', 200), OLIO, qb('Rosmarino'), SALE], ['Taglia le patate a spicchi, condiscile con olio, rosmarino e sale.', 'Cuocile a 200 °C per 35 minuti girandole a metà.']),
  r('Caponata leggera', 'contorno', ['pranzo', 'cena'], 35, [g('Melanzane', 150), g('Sedano', 40), g('Cipolla', 30), g('Pomodorini', 80), g('Olive', 10), g('Capperi', 5), OLIO, qb('Aceto')], ['Cuoci le melanzane a cubetti in forno a 200 °C per 15 minuti.', 'In padella cuoci sedano e cipolla nell’olio, poi pomodorini, olive e capperi per 10 minuti.', 'Unisci le melanzane e sfuma con un cucchiaio di aceto.'], { months: SUMMER, difficulty: 2 }),
  // dolci leggeri
  r('Mela al forno con cannella', 'dolce', ['spuntino'], 30, [pz('Mela', 1), qb('Cannella'), g('Noci', 10)], ['Togli il torsolo alla mela, riempi il foro con cannella e noci.', 'Cuoci a 180 °C per 25 minuti.']),
  r('Banana bread integrale', 'dolce', ['colazione', 'spuntino'], 55, [pz('Banana', 1), g('Farina integrale', 40), pz('Uova', 1), g('Yogurt bianco', 30), g('Miele', 10), qb('Lievito per dolci')], ['Schiaccia la banana e mescolala con uovo, yogurt e miele.', 'Aggiungi farina e lievito, versa in uno stampino e cuoci a 180 °C per 40 minuti.'], { difficulty: 2 }),
  r('Mousse di yogurt e cacao', 'dolce', ['spuntino'], 5, [g('Yogurt greco', 150), g('Cacao amaro', 8), g('Miele', 10)], ['Mescola lo yogurt con cacao e miele fino a renderlo liscio. Servilo freddo.']),
]


// ---------------------------------------------------------------- v1.5: colazioni componibili

const BREAKFAST_BASES: { name: string; ing: Ingredient[]; step: string; minutes: number }[] = [
  { name: 'Yogurt greco', ing: [g('Yogurt greco 0%', 170)], step: 'Metti lo yogurt in una ciotola.', minutes: 3 },
  { name: 'Skyr', ing: [g('Skyr', 150)], step: 'Metti lo skyr in una ciotola e mescolalo per renderlo cremoso.', minutes: 3 },
  { name: 'Porridge', ing: [g('Fiocchi d’avena', 40), g('Latte', 200, 'ml')], step: 'Cuoci i fiocchi d’avena nel latte per 4–5 minuti mescolando, finché diventa cremoso.', minutes: 8 },
  { name: 'Overnight oats', ing: [g('Fiocchi d’avena', 40), g('Yogurt bianco', 80), g('Latte', 80, 'ml')], step: 'La sera prima mescola avena, yogurt e latte in un barattolo e lascia in frigo tutta la notte.', minutes: 5 },
  { name: 'Fette biscottate integrali', ing: [g('Fette biscottate integrali', 30), g('Ricotta light', 50)], step: 'Spalma la ricotta sulle fette biscottate.', minutes: 3 },
]
const BREAKFAST_TOPS: { name: string; ing: Ingredient[]; months?: number[] }[] = [
  { name: 'frutti di bosco e mandorle', ing: [g('Frutti di bosco', 80), g('Mandorle', 10)] },
  { name: 'banana e burro di arachidi', ing: [pz('Banana', 1), g('Burro di arachidi', 10)] },
  { name: 'mela, cannella e noci', ing: [pz('Mela', 1), g('Noci', 10), qb('Cannella')], months: [9, 10, 11, 12, 1, 2, 3] },
  { name: 'fragole e cioccolato fondente', ing: [g('Fragole', 100), g('Cioccolato fondente', 10)], months: [4, 5, 6] },
  { name: 'kiwi e semi di chia', ing: [pz('Kiwi', 1), g('Semi di chia', 8)], months: WINTER },
  { name: 'pesca e granola', ing: [pz('Pesca', 1), g('Granola', 20)], months: [6, 7, 8, 9] },
  { name: 'miele e frutta secca', ing: [g('Miele', 10), g('Frutta secca mista', 15)] },
]
function colazioni(): Recipe[] {
  const out: Recipe[] = []
  for (const b of BREAKFAST_BASES)
    for (const t of BREAKFAST_TOPS)
      out.push(r(`${b.name} con ${t.name}`, 'colazione', ['colazione', 'spuntino'], b.minutes, [...b.ing, ...t.ing], [b.step, 'Completa con ' + t.ing.map((i) => lower(i.food)).join(', ').replace(/, ([^,]*)$/, ' e $1') + '.'], { months: t.months }))
  out.push(
    r('Uova strapazzate e pane tostato', 'colazione', ['colazione'], 8, [pz('Uova', 2), g('Pane integrale', 50), g('Olio extravergine', 5), SALE], ['Sbatti le uova con un pizzico di sale.', 'Cuocile in padella con l’olio a fuoco basso, mescolando, per 2–3 minuti.', 'Servi con il pane tostato.']),
    r('Toast al salmone affumicato e formaggio spalmabile', 'colazione', ['colazione', 'pranzo'], 5, [g('Pane di segale', 60), g('Formaggio spalmabile light', 30), g('Salmone affumicato', 40), qb('Erba cipollina')], ['Tosta il pane, spalma il formaggio e completa con il salmone e l’erba cipollina.']),
    r('Crêpe proteiche all’albume', 'colazione', ['colazione', 'spuntino'], 10, [g('Albume', 120), g('Fiocchi d’avena', 30), g('Marmellata senza zuccheri aggiunti', 15)], ['Frulla albume e avena.', 'Cuoci due crêpe sottili in padella antiaderente, 1–2 minuti per lato.', 'Farciscile con la marmellata.']),
    r('Smoothie banana, avena e latte', 'colazione', ['colazione', 'spuntino'], 5, [pz('Banana', 1), g('Fiocchi d’avena', 20), g('Latte', 200, 'ml'), qb('Cannella')], ['Frulla tutto insieme per un minuto e bevi subito.']),
    r('Smoothie proteico ai frutti di bosco', 'colazione', ['colazione', 'spuntino'], 5, [g('Frutti di bosco', 100), g('Proteine in polvere', 25), g('Bevanda di mandorla', 200, 'ml')], ['Frulla tutto insieme fino a ottenere una crema liscia.']),
  )
  return out
}

// ---------------------------------------------------------------- v1.5: piadine e toast

const FILLINGS: { name: string; ing: Ingredient[] }[] = [
  { name: 'bresaola, rucola e grana', ing: [g('Bresaola', 50), g('Rucola', 20), g('Grana', 15)] },
  { name: 'prosciutto crudo, mozzarella e pomodoro', ing: [g('Prosciutto crudo', 40), g('Mozzarella light', 60), g('Pomodori', 60)] },
  { name: 'tacchino, insalata e formaggio spalmabile', ing: [g('Fesa di tacchino affettata', 60), g('Lattuga', 30), g('Formaggio spalmabile light', 25)] },
  { name: 'tonno, pomodori e insalata', ing: [g('Tonno al naturale', 70), g('Pomodori', 60), g('Lattuga', 30)] },
  { name: 'pollo, avocado e lattuga', ing: [g('Petto di pollo', 90), g('Avocado', 40), g('Lattuga', 30)] },
  { name: 'verdure grigliate e stracchino', ing: [g('Zucchine', 80), g('Melanzane', 80), g('Stracchino', 50)] },
  { name: 'hummus, carote e spinacino', ing: [g('Hummus', 50), g('Carote', 50), g('Spinaci', 30)] },
  { name: 'salmone affumicato e caprino', ing: [g('Salmone affumicato', 50), g('Caprino', 30), g('Rucola', 20)] },
  { name: 'speck, scamorza e radicchio', ing: [g('Speck', 30), g('Scamorza', 40), g('Radicchio', 40)] },
]
function piadine(): Recipe[] {
  const out: Recipe[] = []
  for (const f of FILLINGS) {
    const cooked = f.ing.some((i) => /pollo|zucchine|melanzane/i.test(i.food))
    out.push(r(`Piadina integrale con ${f.name}`, 'piatto unico', ['pranzo', 'cena'], cooked ? 15 : 7, [pz('Piadina integrale', 1), ...f.ing],
      [...(cooked ? ['Cuoci alla piastra ' + f.ing.filter((i) => /pollo|zucchine|melanzane/i.test(i.food)).map((i) => lower(i.food)).join(' e ') + ' a fette sottili.'] : []), 'Scalda la piadina in padella 1 minuto per lato.', 'Farciscila con ' + f.ing.map((i) => lower(i.food)).join(', ').replace(/, ([^,]*)$/, ' e $1') + ', chiudila a metà e scaldala ancora 30 secondi.']))
    out.push(r(`Toast con ${f.name}`, 'spuntino', ['pranzo', 'spuntino'], cooked ? 15 : 6, [g('Pane in cassetta', 50), ...f.ing.map((i) => (i.qty ? { ...i, qty: Math.round(i.qty * 0.7) } : i))],
      [...(cooked ? ['Cuoci alla piastra le parti da cuocere a fette sottili.'] : []), 'Farcisci il pane e tostalo in padella o nel tostapane 2–3 minuti per lato.']))
  }
  return out
}

// ---------------------------------------------------------------- v1.5: vellutate e zuppe

const VELLUTATE: { veg: string; ing: Ingredient; extra: Ingredient[]; months?: number[] }[] = [
  { veg: 'zucca', ing: g('Zucca', 300), extra: [g('Patate', 80), qb('Rosmarino')], months: AUTUMN },
  { veg: 'carote e zenzero', ing: g('Carote', 250), extra: [g('Patate', 60), qb('Zenzero')] },
  { veg: 'broccoli', ing: g('Broccoli', 250), extra: [g('Patate', 80)], months: WINTER },
  { veg: 'zucchine e menta', ing: g('Zucchine', 300), extra: [g('Patate', 60), qb('Menta')], months: SUMMER },
  { veg: 'cavolfiore', ing: g('Cavolfiore', 300), extra: [qb('Curcuma')], months: WINTER },
  { veg: 'porri e patate', ing: g('Porri', 150), extra: [g('Patate', 180)], months: WINTER },
  { veg: 'piselli', ing: g('Piselli', 200), extra: [g('Cipolla', 40), qb('Menta')] },
  { veg: 'funghi', ing: g('Funghi champignon', 250), extra: [g('Patate', 80), qb('Prezzemolo')], months: AUTUMN },
  { veg: 'lenticchie rosse', ing: g('Lenticchie rosse', 70), extra: [g('Carote', 80), g('Pomodori pelati', 100), qb('Cumino')] },
]
const ZUPPE: [string, Ingredient[], number[] | undefined][] = [
  ['Zuppa di ceci e spinaci', [g('Ceci cotti', 150), g('Spinaci', 100), g('Passata di pomodoro', 60), qb('Rosmarino')], WINTER],
  ['Pasta e fagioli', [g('Pasta', 50), g('Fagioli borlotti cotti', 130), g('Passata di pomodoro', 60), g('Sedano', 20), g('Carote', 30)], WINTER],
  ['Zuppa di farro e legumi', [g('Farro perlato', 40), g('Lenticchie cotte', 80), g('Ceci cotti', 60), g('Carote', 40), g('Sedano', 20)], WINTER],
  ['Minestrone con orzo', [g('Verdure miste per minestrone', 250), g('Orzo perlato', 40), g('Fagioli cannellini cotti', 60)], undefined],
  ['Zuppa di lenticchie e zucca', [g('Lenticchie cotte', 150), g('Zucca', 150), qb('Rosmarino')], AUTUMN],
  ['Ribollita leggera', [g('Cavolo nero', 120), g('Fagioli cannellini cotti', 120), g('Pane integrale', 40), g('Carote', 40), g('Pomodori pelati', 80)], WINTER],
  ['Pasta e ceci', [g('Pasta', 50), g('Ceci cotti', 130), qb('Rosmarino'), qb('Aglio')], undefined],
  ['Pasta e lenticchie', [g('Pasta', 50), g('Lenticchie cotte', 130), g('Carote', 30), g('Sedano', 20)], undefined],
]
function zuppe(): Recipe[] {
  const out = VELLUTATE.map((v) =>
    r(`Vellutata di ${v.veg}`, 'zuppa', ['pranzo', 'cena'], 30, [v.ing, ...v.extra, g('Brodo vegetale', 300, 'ml'), OLIO, g('Pane integrale', 40), SALE], [
      'Taglia le verdure a pezzi piccoli.', `Cuocile nel brodo con ${v.extra.filter((x) => x.qty === null).map((x) => lower(x.food)).join(' e ') || 'un pizzico di sale'} per 20–25 minuti, finché sono morbide.`,
      'Frulla con il frullatore a immersione fino a renderla liscia.', 'Servi con un filo d’olio e il pane tostato a cubetti.',
    ], { months: v.months }),
  )
  for (const [title, ing, months] of ZUPPE)
    out.push(r(title, 'zuppa', ['pranzo', 'cena'], 35, [...ing, g('Brodo vegetale', 300, 'ml'), OLIO, qb('Cipolla'), SALE], [
      'Fai appassire la cipolla tritata nell’olio per 3 minuti.', 'Aggiungi le verdure e i legumi, copri con il brodo e cuoci 20 minuti.',
      ing.some((i) => /pasta|orzo|farro/i.test(i.food)) ? 'Aggiungi il cereale e cuocilo nella zuppa per il tempo indicato sulla confezione, aggiungendo brodo se serve.' : 'Frulla un mestolo di zuppa e rimettilo in pentola per renderla più cremosa.',
      'Servi con un filo d’olio a crudo.',
    ], { months, difficulty: 1 }))
  return out
}

// ---------------------------------------------------------------- v1.5: insalate e contorni

const SALADS: [string, Ingredient[], number[] | undefined][] = [
  ['Insalata di pollo, mela e noci', [g('Petto di pollo', 120), pz('Mela', 1), g('Noci', 10), g('Insalata mista', 80)], undefined],
  ['Insalata greca', [g('Pomodori', 150), g('Cetrioli', 100), g('Feta', 50), g('Olive', 15), g('Cipolla', 20), qb('Origano')], SUMMER],
  ['Caprese con rucola', [g('Mozzarella', 125), g('Pomodori', 150), g('Rucola', 20), qb('Basilico')], SUMMER],
  ['Insalata di tonno, fagioli e cipolla', [g('Tonno al naturale', 80), g('Fagioli cannellini cotti', 120), g('Cipolla', 20), g('Insalata mista', 50)], undefined],
  ['Insalata di farro, pomodorini e feta', [g('Farro perlato', 70), g('Pomodorini', 120), g('Feta', 40), g('Cetrioli', 60)], SUMMER],
  ['Insalata di finocchi e arance', [g('Finocchi', 200), pz('Arancia', 1), g('Olive', 10)], WINTER],
  ['Insalata di ceci, pomodori e cetrioli', [g('Ceci cotti', 150), g('Pomodori', 120), g('Cetrioli', 80), qb('Prezzemolo')], SUMMER],
  ['Insalata di polpo e patate', [g('Polpo', 150), g('Patate', 150), qb('Prezzemolo'), qb('Limone')], SUMMER],
  ['Insalata di salmone, spinacino e avocado', [g('Salmone', 100), g('Spinaci', 50), g('Avocado', 50), qb('Semi di sesamo')], undefined],
  ['Insalata di lenticchie, carote e rucola', [g('Lenticchie cotte', 150), g('Carote', 80), g('Rucola', 30)], undefined],
  ['Insalata di uova, fagiolini e patate', [pz('Uova', 2), g('Fagiolini', 120), g('Patate', 120)], SUMMER],
  ['Insalata di bresaola, rucola e grana', [g('Bresaola', 70), g('Rucola', 50), g('Grana', 15), qb('Limone')], undefined],
]
const SIDES: [string, Ingredient[], string[], number[] | undefined][] = [
  ['Verdure grigliate', [g('Zucchine', 100), g('Melanzane', 100), g('Peperoni', 100), OLIO, SALE], ['Taglia le verdure a fette sottili e grigliale su una piastra rovente 2–3 minuti per lato.', 'Condisci con olio e sale.'], SUMMER],
  ['Spinaci aglio e olio', [g('Spinaci', 200), OLIO, qb('Aglio'), SALE], ['Salta gli spinaci in padella con olio e aglio per 3–4 minuti, finché appassiscono.'], undefined],
  ['Zucchine trifolate', [g('Zucchine', 200), OLIO, qb('Aglio'), qb('Prezzemolo'), SALE], ['Taglia le zucchine a rondelle e cuocile in padella con olio e aglio per 8 minuti.', 'Completa con prezzemolo.'], SUMMER],
  ['Broccoli al vapore con limone', [g('Broccoli', 200), OLIO, qb('Limone'), SALE], ['Cuoci le cimette al vapore per 7 minuti.', 'Condisci con olio, limone e sale.'], WINTER],
  ['Finocchi gratinati', [g('Finocchi', 200), g('Parmigiano', 10), g('Pangrattato', 10), OLIO, SALE], ['Affetta i finocchi e sbollentali 5 minuti.', 'Mettili in teglia con olio, parmigiano e pangrattato e gratinali a 200 °C per 15 minuti.'], WINTER],
  ['Carote al forno con cumino', [g('Carote', 200), OLIO, qb('Cumino'), SALE], ['Taglia le carote a bastoncini, condiscile con olio, cumino e sale.', 'Cuocile a 200 °C per 25 minuti.'], undefined],
  ['Patate al forno al rosmarino', [g('Patate', 200), OLIO, qb('Rosmarino'), SALE], ['Taglia le patate a spicchi, condiscile con olio, rosmarino e sale.', 'Cuocile a 200 °C per 35 minuti girandole a metà.'], undefined],
  ['Fagiolini all’olio e limone', [g('Fagiolini', 200), OLIO, qb('Limone'), SALE], ['Lessa i fagiolini in acqua salata per 8 minuti.', 'Condiscili con olio, limone e sale.'], SUMMER],
  ['Cavolini di Bruxelles in padella', [g('Cavolini di Bruxelles', 200), OLIO, qb('Aglio'), SALE], ['Taglia i cavolini a metà e sbollentali 5 minuti.', 'Rosolali in padella con olio e aglio per 6 minuti.'], WINTER],
  ['Insalata mista', [g('Insalata mista', 100), g('Carote', 50), g('Pomodori', 80), OLIO, qb('Aceto'), SALE], ['Lava e taglia le verdure e condiscile al momento.'], undefined],
]
function insalate(): Recipe[] {
  const out = SALADS.map(([title, ing, months]) =>
    r(title, 'insalata', ['pranzo', 'cena'], ing.some((i) => /farro|pollo|polpo|patate|uova|fagiolini|salmone/i.test(i.food)) ? 25 : 10, [...ing, OLIO, SALE], [
      ing.some((i) => /farro|pollo|polpo|patate|uova|fagiolini|salmone/i.test(i.food)) ? 'Cuoci gli ingredienti che lo richiedono (cereali, carne o pesce, patate, uova) e lasciali intiepidire.' : 'Lava e asciuga le verdure.',
      'Taglia tutto a pezzi della stessa misura e riunisci in una ciotola.', 'Condisci con olio, sale e pepe poco prima di mangiare.',
    ], { months }),
  )
  for (const [title, ing, steps, months] of SIDES) out.push(r(title, 'contorno', ['pranzo', 'cena'], 15, ing, steps, { months }))
  return out
}

// ---------------------------------------------------------------- v1.5: spuntini

const SNACKS: [string, Ingredient[], string][] = [
  ['Yogurt greco e mandorle', [g('Yogurt greco 0%', 150), g('Mandorle', 15)], 'Servi lo yogurt con le mandorle.'],
  ['Gallette di riso con burro di arachidi e banana', [g('Gallette di riso', 20), g('Burro di arachidi', 15), pz('Banana', 0.5)], 'Spalma il burro di arachidi sulle gallette e completa con la banana a rondelle.'],
  ['Crackers integrali e grana', [g('Crackers integrali', 25), g('Grana', 20)], 'Accompagna i crackers con il grana a scaglie.'],
  ['Mela e noci', [pz('Mela', 1), g('Noci', 15)], 'Taglia la mela a spicchi e servila con le noci.'],
  ['Hummus con carote e sedano', [g('Hummus', 60), g('Carote', 100), g('Sedano', 60)], 'Taglia carote e sedano a bastoncini e intingili nell’hummus.'],
  ['Fiocchi di latte con frutti di bosco', [g('Fiocchi di latte', 150), g('Frutti di bosco', 80)], 'Mescola i fiocchi di latte con i frutti di bosco.'],
  ['Pane integrale e bresaola', [g('Pane integrale', 40), g('Bresaola', 40)], 'Farcisci il pane con la bresaola.'],
  ['Skyr, kiwi e cioccolato fondente', [g('Skyr', 150), pz('Kiwi', 1), g('Cioccolato fondente', 10)], 'Servi lo skyr con il kiwi a dadini e il cioccolato tritato.'],
  ['Edamame al sale', [g('Edamame surgelati', 120), qb('Sale grosso')], 'Lessa gli edamame per 5 minuti e servili con un pizzico di sale grosso.'],
  ['Barretta e frutta', [pz('Barretta proteica', 1), pz('Mandarini', 2)], 'Uno spuntino da borsa: barretta e frutta.'],
]
const snacks = () => SNACKS.map(([title, ing, step]) => r(title, 'spuntino', ['spuntino'], 3, ing, [step]))

let cache: Recipe[] | null = null
export function builtinRecipes(): Recipe[] {
  if (!cache) {
    const seen = new Set<string>()
    cache = [...HAND, ...colazioni(), ...uova(), ...secondi(), ...primi(), ...bowls(), ...piadine(), ...zuppe(), ...insalate(), ...snacks()].filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)))
  }
  return cache
}
