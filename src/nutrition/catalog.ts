// Built-in knowledge about common Italian foods: aisle, protein group, colour, season.
// Matching is by keyword on the normalized food name; the user can override the aisle per food.

export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

export const AISLES = [
  'Frutta e verdura',
  'Pane e cereali',
  'Carne',
  'Pesce',
  'Salumi',
  'Latticini e uova',
  'Legumi e conserve',
  'Dispensa',
  'Surgelati',
  'Bevande',
  'Casa e altro',
] as const

const AISLE_WORDS: [string, string[]][] = [
  ['Dispensa', ['burro di arachidi', 'frutta secca', 'crema di nocciole', 'bevanda vegetale']],
  ['Frutta e verdura', ['fagiolini', 'piselli freschi', 'fave fresche']],
  ['Surgelati', ['surgelat', 'gelato']],
  ['Salumi', ['prosciutto', 'bresaola', 'speck', 'salame', 'mortadella', 'fesa di tacchino a fette']],
  ['Pesce', ['salmone', 'merluzzo', 'orata', 'branzino', 'spigola', 'sgombro', 'alici', 'acciughe', 'gamberi', 'pesce', 'pesci', 'platessa', 'sogliola', 'sardine', 'polpo', 'calamari', 'seppie', 'cozze', 'vongole', 'trota', 'nasello', 'tonno fresco']],
  ['Carne', ['pollo', 'tacchino', 'coniglio', 'manzo', 'vitello', 'maiale', 'agnello', 'macinato', 'hamburger', 'bistecca', 'fesa', 'petto', 'carne']],
  ['Latticini e uova', ['latte', 'yogurt', 'mozzarella', 'ricotta', 'parmigiano', 'grana', 'formaggio', 'formaggi', 'stracchino', 'feta', 'fiocchi di latte', 'scamorza', 'emmental', 'burro', 'uova', 'uovo', 'albume', 'kefir', 'skyr', 'philadelphia', 'quark']],
  ['Legumi e conserve', ['lenticchie', 'ceci', 'fagioli', 'piselli secchi', 'cicerchie', 'fave', 'tonno', 'passata', 'pelati', 'polpa di pomodoro', 'legumi', 'edamame', 'tofu', 'hummus']],
  ['Pane e cereali', ['pasta', 'riso', 'pane', 'farro', 'orzo', 'avena', 'fiocchi', 'fette biscottate', 'gallette', 'cracker', 'grissini', 'cous cous', 'couscous', 'quinoa', 'piadina', 'patate', 'gnocchi', 'muesli', 'cereali', 'farina', 'biscotti', 'polenta', 'bulgur', 'grano saraceno']],
  ['Bevande', ['acqua', 'succo', 'spremuta', 'bevanda', 'caffe', ' te ', 'tisana']],
  ['Dispensa', ['olio', ' sale ', ' pepe ', 'spezie', 'miele', 'marmellata', 'confettura', 'noci', 'mandorle', 'nocciole', 'pistacchi', 'anacardi', 'frutta secca', ' semi ', 'cioccolato', 'cacao', 'aceto', 'zucchero', 'burro di arachidi', 'crema di', 'origano', 'basilico secco', 'dado', 'brodo']],
  ['Frutta e verdura', ['mela', 'mele', 'pera', 'pere', 'banana', 'arancia', 'arance', 'mandarin', 'clementin', 'kiwi', 'fragol', 'ciliegi', 'pesca', 'pesche', 'albicocc', 'uva', 'cachi', 'melone', 'anguria', 'fichi', 'frutti di bosco', 'mirtilli', 'lamponi', 'ananas', 'frutta', 'zucchin', 'pomodor', 'melanzan', 'peperon', 'cavolfior', 'broccol', 'carciof', 'spinaci', 'zucca', 'finocch', 'asparag', 'carot', 'insalata', 'lattuga', 'rucola', 'valeriana', 'cavolo', 'verza', 'porri', 'piselli', 'fagiolini', 'cetriol', 'radicchio', 'sedano', 'cipoll', 'aglio', 'funghi', 'bietol', 'cime di rapa', 'verdur', 'limone', 'avocado', 'basilico', 'prezzemolo', 'patata dolce']],
]

export function guessAisle(food: string): string {
  const n = ` ${normalize(food)} `
  for (const [aisle, words] of AISLE_WORDS) if (words.some((w) => n.includes(w))) return aisle
  return 'Casa e altro'
}

export const PROTEIN_GROUPS = ['legumi', 'pesce', 'carne bianca', 'carne rossa', 'salumi', 'uova', 'formaggi'] as const
export type ProteinGroup = (typeof PROTEIN_GROUPS)[number]

const PROTEIN_WORDS: [ProteinGroup, string[]][] = [
  ['salumi', ['prosciutto', 'bresaola', 'speck', 'salame', 'mortadella']],
  ['legumi', ['lenticchie', 'ceci', 'fagioli', 'cicerchie', 'fave', 'legumi', 'edamame', 'tofu', 'hummus', 'piselli secchi']],
  ['pesce', ['salmone', 'merluzzo', 'orata', 'branzino', 'spigola', 'sgombro', 'alici', 'acciughe', 'gamberi', 'pesce', 'pesci', 'platessa', 'sogliola', 'sardine', 'polpo', 'calamari', 'seppie', 'cozze', 'vongole', 'trota', 'nasello', 'tonno']],
  ['carne bianca', ['pollo', 'tacchino', 'coniglio']],
  ['carne rossa', ['manzo', 'vitello', 'maiale', 'agnello', 'macinato', 'hamburger', 'bistecca']],
  ['uova', ['uova', 'uovo', 'albume', 'frittata']],
  ['formaggi', ['mozzarella', 'ricotta', 'parmigiano', 'grana', 'formaggio', 'formaggi', 'stracchino', 'feta', 'fiocchi di latte', 'scamorza', 'emmental', 'philadelphia']],
]

export function proteinGroup(food: string): ProteinGroup | null {
  const n = normalize(food)
  if (n.includes('fagiolini')) return null
  for (const [g, words] of PROTEIN_WORDS) if (words.some((w) => n.includes(w))) return g
  return null
}

/** Months (1–12) in season in Italy, and colour family for vegetables/fruit. */
const PRODUCE: [string, number[], string][] = [
  ['zucchin', [5, 6, 7, 8, 9], 'verde'],
  ['pomodor', [6, 7, 8, 9], 'rosso'],
  ['melanzan', [6, 7, 8, 9], 'viola'],
  ['peperon', [6, 7, 8, 9], 'rosso'],
  ['cavolfior', [10, 11, 12, 1, 2, 3], 'bianco'],
  ['broccol', [10, 11, 12, 1, 2, 3, 4], 'verde'],
  ['carciof', [11, 12, 1, 2, 3, 4], 'verde'],
  ['spinaci', [10, 11, 12, 1, 2, 3, 4, 5], 'verde'],
  ['zucca', [9, 10, 11, 12], 'arancione'],
  ['finocch', [10, 11, 12, 1, 2, 3, 4], 'bianco'],
  ['asparag', [3, 4, 5], 'verde'],
  ['carot', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'arancione'],
  ['cavolo nero', [11, 12, 1, 2, 3], 'verde'],
  ['verza', [10, 11, 12, 1, 2, 3], 'verde'],
  ['porri', [10, 11, 12, 1, 2, 3, 4], 'bianco'],
  ['piselli', [4, 5, 6], 'verde'],
  ['fagiolini', [6, 7, 8, 9], 'verde'],
  ['cetriol', [6, 7, 8, 9], 'verde'],
  ['radicchio', [10, 11, 12, 1, 2, 3], 'viola'],
  ['bietol', [1, 2, 3, 4, 5, 9, 10, 11, 12], 'verde'],
  ['cime di rapa', [11, 12, 1, 2, 3], 'verde'],
  ['arancia', [11, 12, 1, 2, 3, 4], 'arancione'],
  ['arance', [11, 12, 1, 2, 3, 4], 'arancione'],
  ['mandarin', [11, 12, 1, 2], 'arancione'],
  ['clementin', [11, 12, 1, 2], 'arancione'],
  ['kiwi', [11, 12, 1, 2, 3, 4], 'verde'],
  ['fragol', [4, 5, 6], 'rosso'],
  ['ciliegi', [5, 6, 7], 'rosso'],
  ['pesca', [6, 7, 8, 9], 'giallo'],
  ['pesche', [6, 7, 8, 9], 'giallo'],
  ['albicocc', [6, 7, 8], 'arancione'],
  ['uva', [8, 9, 10], 'viola'],
  ['cachi', [10, 11, 12], 'arancione'],
  ['melone', [6, 7, 8, 9], 'arancione'],
  ['anguria', [6, 7, 8], 'rosso'],
  ['fichi', [8, 9], 'viola'],
  ['mela', [8, 9, 10, 11, 12, 1, 2, 3, 4], 'rosso'],
  ['mele', [8, 9, 10, 11, 12, 1, 2, 3, 4], 'rosso'],
  ['pera', [8, 9, 10, 11, 12, 1, 2], 'giallo'],
  ['pere', [8, 9, 10, 11, 12, 1, 2], 'giallo'],
  ['insalata', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'verde'],
  ['lattuga', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'verde'],
  ['rucola', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], 'verde'],
]

export function produceInfo(food: string): { months: number[]; color: string } | null {
  const n = normalize(food)
  const hit = PRODUCE.find(([w]) => n.includes(w))
  return hit ? { months: hit[1], color: hit[2] } : null
}
