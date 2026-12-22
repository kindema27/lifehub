// Monthly report as a PDF (A4), drawn with jsPDF: totals, spending by area with last month, top shops, subscriptions.
import type { Category, Txn } from './types'
import { detectRecurring, monthReport, prevMonth, topMerchants } from './logic'

const eur = (n: number, d = 0) => n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d })
const hex = (h: string): [number, number, number] => { const v = h.replace('#', ''); return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)] }
const daysIn = (m: string) => new Date(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0).getDate()

export async function monthPdf(txns: Txn[], cats: Category[], month: string, name: string): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const W = 210, L = 18, R = W - 18
  const label = new Date(month + '-15T12:00').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })
  const rep = monthReport(txns, cats, month)
  const prev = monthReport(txns, cats, prevMonth(month))
  const INK: [number, number, number] = [27, 29, 51], MUTED: [number, number, number] = [95, 99, 122], TEAL = hex('#0e8f86'), CORAL = hex('#dd5b2f')
  let y = 22

  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(...INK)
  doc.text(`Resoconto di ${label}`, L, y)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...MUTED)
  doc.text(`${name ? name + ' · ' : ''}Life Hub · creato il ${new Date().toLocaleDateString('it-IT')}`, L, (y += 7))

  // totals
  y += 10
  const boxes: [string, string, [number, number, number]][] = [
    ['Entrate', eur(rep.income), TEAL],
    ['Uscite', eur(rep.expenses), CORAL],
    ['Saldo', eur(rep.income - rep.expenses), INK],
  ]
  const bw = (R - L - 8) / 3
  boxes.forEach(([t, v, c], i) => {
    const x = L + i * (bw + 4)
    doc.setFillColor(244, 244, 248); doc.roundedRect(x, y, bw, 22, 3, 3, 'F')
    doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(t, x + 4, y + 7)
    doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(...c); doc.text(v, x + 4, y + 17)
    doc.setFont('helvetica', 'normal')
  })
  y += 30
  doc.setFontSize(10); doc.setTextColor(...MUTED)
  const diff = rep.expenses - prev.expenses
  doc.text(prev.expenses ? `Uscite ${diff >= 0 ? 'in più' : 'in meno'} rispetto al mese prima: ${eur(Math.abs(diff))} · media al giorno ${eur(rep.expenses / daysIn(month), 2)}` : `Media al giorno: ${eur(rep.expenses / daysIn(month), 2)}`, L, y)

  // by area
  y += 12
  doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...INK); doc.text('Spese per area', L, y)
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(...MUTED); doc.text('barra chiara = mese prima', R, y, { align: 'right' })
  y += 6
  const max = Math.max(1, ...rep.byMacro.map((b) => Math.max(b.amount, b.prev)))
  for (const b of rep.byMacro) {
    if (y > 270) { doc.addPage(); y = 20 }
    const c = hex(b.color ?? '#8a96a5')
    doc.setFontSize(10); doc.setTextColor(...INK); doc.text(b.name, L, y + 3.5)
    doc.text(eur(b.amount), R, y + 3.5, { align: 'right' })
    const bx = L + 48, bwid = R - L - 48 - 26
    doc.setFillColor(238, 238, 244); doc.roundedRect(bx, y, bwid, 4.5, 2, 2, 'F')
    doc.setFillColor(c[0] + (255 - c[0]) * 0.65, c[1] + (255 - c[1]) * 0.65, c[2] + (255 - c[2]) * 0.65)
    if (b.prev > 0) doc.roundedRect(bx, y, Math.max(1, (b.prev / max) * bwid), 4.5, 2, 2, 'F')
    doc.setFillColor(...c)
    if (b.amount > 0) doc.roundedRect(bx, y, Math.max(1, (b.amount / max) * bwid), 4.5, 2, 2, 'F')
    y += 8
  }
  if (rep.uncategorized > 0) { doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(`Da smistare: ${eur(rep.uncategorized)}`, L, (y += 2)); y += 4 }

  // top shops
  const top = topMerchants(txns, `${month}-01`, `${month}-${daysIn(month)}`, 10)
  if (top.length) {
    y += 8
    if (y > 230) { doc.addPage(); y = 20 }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...INK); doc.text('Dove hai speso di più', L, y)
    doc.setFont('helvetica', 'normal'); y += 7
    top.forEach((m, i) => {
      if (y > 280) { doc.addPage(); y = 20 }
      doc.setFontSize(10); doc.setTextColor(...MUTED); doc.text(`${i + 1}.`, L, y)
      doc.setTextColor(...INK); doc.text(m.name, L + 7, y)
      doc.setTextColor(...MUTED); doc.text(`${m.count} ${m.count === 1 ? 'volta' : 'volte'}`, R - 30, y, { align: 'right' })
      doc.setTextColor(...INK); doc.text(eur(m.total), R, y, { align: 'right' })
      y += 6
    })
  }

  // subscriptions
  const subs = detectRecurring(txns)
  if (subs.length) {
    y += 6
    if (y > 240) { doc.addPage(); y = 20 }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.setTextColor(...INK); doc.text('Spese ricorrenti', L, y)
    doc.setFont('helvetica', 'normal'); y += 7
    for (const s of subs) {
      if (y > 280) { doc.addPage(); y = 20 }
      doc.setFontSize(10); doc.setTextColor(...INK); doc.text(`${s.name} (${s.period})`, L, y)
      if (s.increase) { doc.setTextColor(...CORAL); doc.text(`aumentato da ${eur(s.increase.from, 2)}`, R - 32, y, { align: 'right' }) }
      doc.setTextColor(...INK); doc.text(eur(s.amount, 2), R, y, { align: 'right' })
      y += 6
    }
    doc.setFontSize(9); doc.setTextColor(...MUTED); doc.text(`Totale all'anno: ${eur(subs.reduce((t, s) => t + s.yearly, 0))}`, L, (y += 2))
  }

  doc.setFontSize(8); doc.setTextColor(...MUTED)
  const pages = doc.getNumberOfPages()
  for (let p = 1; p <= pages; p++) { doc.setPage(p); doc.text(`${p} / ${pages}`, R, 290, { align: 'right' }) }
  return doc.output('blob')
}
