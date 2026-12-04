// Sections the user can hide for a while (e.g. "Lavoro" during holidays). A hidden section
// disappears everywhere: bottom bar, area grid, home cards, + shortcuts, widget, reminders.
import { useSetting } from './settings'

export type SectionKey = 'nutrizione' | 'ricette' | 'allenamento' | 'corpo' | 'acqua' | 'lavoro' | 'finanze' | 'vita' | 'todo' | 'relax'

export const SECTIONS: { key: SectionKey; label: string; hint: string }[] = [
  { key: 'nutrizione', label: 'Cibo', hint: 'Piano, menu e spesa' },
  { key: 'ricette', label: 'Ricette', hint: 'Ricettario' },
  { key: 'allenamento', label: 'Sport', hint: 'Palestra e sessioni' },
  { key: 'corpo', label: 'Corpo', hint: 'Peso e BMI' },
  { key: 'acqua', label: 'Acqua', hint: 'Bicchieri e promemoria' },
  { key: 'lavoro', label: 'Lavoro', hint: 'Calendario e Gantt' },
  { key: 'finanze', label: 'Spese', hint: 'Conto e budget' },
  { key: 'vita', label: 'Casa', hint: 'Scadenze' },
  { key: 'todo', label: 'Da fare', hint: 'Checklist personale' },
  { key: 'relax', label: 'Relax', hint: 'Respiro e giochi' },
]

/** Is a section shown? Pure, for code outside React. */
export const isShown = (hidden: readonly string[] | undefined, key: string) => !(hidden ?? []).includes(key)

/** In React: `const shown = useShown(); shown('acqua')`. */
export function useShown() {
  const s = useSetting('sections')
  return (key: string) => isShown(s.hidden, key)
}

/** Route → section, for the guard and for the bottom bar. */
export function sectionOfPath(path: string): SectionKey | null {
  const seg = path.replace(/^#?\/?/, '').split(/[/?]/)[0]
  return (SECTIONS.find((x) => x.key === seg)?.key ?? null)
}

/** Bottom bar: the first 4 visible sections in this order (Oggi and Altro are always there). */
export const NAV_PRIORITY: SectionKey[] = ['nutrizione', 'allenamento', 'lavoro', 'finanze', 'todo', 'vita', 'relax', 'acqua', 'corpo', 'ricette']
export const navSections = (hidden: readonly string[]) => NAV_PRIORITY.filter((k) => isShown(hidden, k)).slice(0, 4)
