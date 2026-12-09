// The plan as plain text, in the same format the importer reads (parse.ts): used for the template to fill
// in and to export a plan, edit it and import it again.
import { PROTEIN_GROUPS } from './catalog'
import { MEALS, type Choice, type Plan } from './types'

const WEEKDAY_NAMES = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']

const cleanFood = (f: string) => f.replace(/[,;]/g, ' ').replace(/\s+/g, ' ').trim()

function qtyText(c: Choice): string {
  if (c.unit === 'q.b.') return 'q.b.'
  if (c.qty == null) return ''
  const n = String(c.qty).replace('.', ',')
  return !c.unit || c.unit === 'g' ? `${n}g` : `${n} ${c.unit}`
}

/** "Pasta di semola: 80g" */
const firstChoice = (c: Choice) => { const q = qtyText(c); return q ? `${cleanFood(c.food)}: ${q}` : cleanFood(c.food) }
/** "Riso (80g)" */
const altChoice = (c: Choice) => { const q = qtyText(c); return q ? `${cleanFood(c.food)} (${q})` : cleanFood(c.food) }

export function planToText(plan: Plan, targets: Record<string, number> = {}): string {
  const out: string[] = [`# ${plan.name}`, '# Piano esportato da Life Hub: modificalo e reimportalo da Cibo → Piano → Importa un piano.', '']
  plan.days.forEach((day, i) => {
    const wds = plan.days.length > 1 ? plan.weekMap.map((id, wd) => (id === day.id ? wd : -1)).filter((wd) => wd >= 0) : []
    const head = [wds.map((wd) => WEEKDAY_NAMES[wd]).join(', '), `${i + 1}° giorno`].filter(Boolean).join(' - ')
    const own = wds.length === 1 && day.label === WEEKDAY_NAMES[wds[0]]
    out.push(own || day.label === `Giorno ${i + 1}` || !day.label.trim() ? head : `${head} (${day.label.replace(/[()]/g, '')})`)
    for (const m of MEALS) {
      const slot = day.slots.find((s) => s.meal === m.key)
      if (!slot?.options.length) continue
      out.push(m.label)
      slot.options.forEach((o, oi) => {
        if (slot.options.length > 1) out.push(`Opzione ${oi + 1}`)
        for (const it of o.items) {
          const [first, ...rest] = it.choices.filter((c) => c.food.trim())
          if (!first) continue
          out.push(firstChoice(first))
          if (rest.length) out.push(`Oppure: ${rest.map(altChoice).join(', ')}`)
        }
      })
    }
    out.push('')
  })
  const freq = PROTEIN_GROUPS.filter((g) => (targets[g] ?? 0) > 0)
  if (freq.length) {
    out.push('Frequenze settimanali')
    for (const g of freq) out.push(`${g.charAt(0).toUpperCase() + g.slice(1)}: ${targets[g]} ${targets[g] === 1 ? 'volta' : 'volte'}`)
    out.push('')
  }
  const notes = (plan.notes ?? '').split('\n').map((n) => n.trim()).filter(Boolean)
  if (notes.length) out.push('Regole', ...notes, '')
  return out.join('\n')
}

export const PLAN_TEMPLATE = `# MODELLO DI PIANO ALIMENTARE PER LIFE HUB
# 1. Compila questo file (va bene qualsiasi app di note o editor di testo).
# 2. Importalo: Cibo → Piano → Importa un piano → "PDF, foto o testo" e scegli il file.
# 3. Controlla la bozza, premi "Crea il piano e rivedilo", poi in Oggi "Crea il menu della settimana".
# Le righe che iniziano con # sono istruzioni: l'app le ignora, puoi lasciarle o cancellarle.
#
# COME SI SCRIVE
# - Ogni giorno inizia con il suo titolo: "Lunedì - 1° giorno". Il giorno della settimana dice quando usarlo.
#   Se il piano ha un solo giorno tipo, scrivi solo "1° giorno": vale per tutta la settimana.
# - Sotto ogni giorno i pasti: Colazione, Spuntino, Pranzo, Merenda, Cena. Quelli che non ti servono puoi toglierli.
# - Un alimento per riga, con la grammatura dopo i due punti: "Pasta di semola: 80g".
#   Altre unità: "Latte: 200 ml", "Uova: 2 pz", "Olio q.b.". Senza quantità: "Verdure fresche".
# - Alternative equivalenti dell'alimento della riga sopra: "Oppure: Riso (80g), Farro (80g)".
# - Due pasti completamente diversi a scelta: scrivi "Opzione 1" e "Opzione 2" sotto il pasto (vedi la colazione).
# - In fondo: quante volte a settimana per ogni secondo piatto e le regole del nutrizionista.

Lunedì - 1° giorno
Colazione
Opzione 1
Latte parzialmente scremato: 200 ml
Fette biscottate integrali: 30g
Oppure: Biscotti integrali (30g), Cornflakes (30g)
Opzione 2
Yogurt greco: 150g
Frutta fresca: 150g
Spuntino
Frutta fresca: 200g
Pranzo
Pasta di semola: 80g
Oppure: Riso (80g), Farro (80g)
Ceci secchi: 50g
Oppure: Lenticchie secche (50g), Legumi in scatola (150g)
Verdure fresche
Olio di oliva extra vergine: 10g
Merenda
Frutta secca: 20g
Cena
Pane integrale: 80g
Petto di pollo: 150g
Oppure: Tacchino fesa (150g), Pesci di mare (180g)
Verdure fresche
Olio di oliva extra vergine: 10g

Martedì - 2° giorno
Colazione
# scrivi qui gli alimenti, uno per riga
Spuntino
Pranzo
Merenda
Cena

Mercoledì - 3° giorno
Colazione
Spuntino
Pranzo
Merenda
Cena

Giovedì - 4° giorno
Colazione
Spuntino
Pranzo
Merenda
Cena

Venerdì - 5° giorno
Colazione
Spuntino
Pranzo
Merenda
Cena

Sabato - 6° giorno
Colazione
Spuntino
Pranzo
Merenda
Cena

Domenica - 7° giorno
Colazione
Spuntino
Pranzo
Merenda
Cena

Frequenze settimanali
# Quante volte a settimana per ogni secondo piatto. "2-3 volte" vale 3, "<1 volta" vale 1, 0 = nessun obiettivo.
Carne bianca: 0 volte
Carne rossa: 0 volte
Salumi: 0 volte
Formaggi: 0 volte
Pesce: 0 volte
Uova: 0 volte
Legumi: 0 volte

Regole
# Una regola per riga, per esempio:
# Bere almeno 2 L di acqua al giorno
# Evitare le fritture
`
