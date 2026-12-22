// The 7 macroareas and their phase status (from the analysis document).
export interface Area {
  key: string
  label: string
  color: string
  icon: IconName
  route: string
  hint: string
}

export const AREAS: Area[] = [
  { key: 'nutrizione', label: 'Cibo', color: 'var(--color-nutrizione)', icon: 'cibo', route: '/nutrizione', hint: 'Piano, menu e spesa' },
  { key: 'ricette', label: 'Ricette', color: 'var(--color-ricette)', icon: 'ricette', route: '/ricette', hint: 'Centinaia di idee' },
  { key: 'allenamento', label: 'Sport', color: 'var(--color-allenamento)', icon: 'palestra', route: '/allenamento', hint: 'Palestra, sessioni e tempi' },
  { key: 'corpo', label: 'Corpo', color: 'var(--color-corpo)', icon: 'corpo', route: '/corpo', hint: 'Peso e BMI' },
  { key: 'acqua', label: 'Acqua', color: 'var(--color-acqua)', icon: 'acqua', route: '/acqua', hint: 'Obiettivo e promemoria' },
  { key: 'relax', label: 'Relax', color: 'var(--color-relax)', icon: 'relax', route: '/relax', hint: 'Respiro e giochi' },
  { key: 'lavoro', label: 'Lavoro', color: 'var(--color-lavoro)', icon: 'lavoro', route: '/lavoro', hint: 'Calendario e Gantt' },
  { key: 'finanze', label: 'Spese', color: 'var(--color-finanze)', icon: 'finanze', route: '/finanze', hint: 'Conto, budget e grafici' },
  { key: 'vita', label: 'Casa', color: 'var(--color-vita)', icon: 'vita', route: '/vita', hint: 'Scadenze' },
  { key: 'todo', label: 'Da fare', color: 'var(--color-todo)', icon: 'todo', route: '/todo', hint: 'Checklist e calendario' },
]

export type IconName = 'oggi' | 'corpo' | 'acqua' | 'aree' | 'impostazioni' | 'cibo' | 'palestra' | 'lavoro' | 'finanze' | 'vita' | 'relax' | 'ricette' | 'piu' | 'todo'

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {name === 'oggi' && (
        <g {...p}>
          <rect x="3.5" y="5" width="17" height="15" rx="3" />
          <path d="M3.5 10h17M8 3v4M16 3v4" />
          <circle cx="12" cy="15" r="1.6" fill="currentColor" />
        </g>
      )}
      {name === 'cibo' && (
        <g {...p}>
          <path d="M5 11h14a7 7 0 0 1-14 0z" />
          <path d="M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5" />
          <path d="M8 21h8" />
        </g>
      )}
      {name === 'todo' && (
        <g {...p}>
          <rect x="4" y="4" width="16" height="16" rx="5" />
          <path d="M8.5 12.2l2.4 2.4 4.8-5" />
        </g>
      )}
      {name === 'relax' && (
        <g {...p}>
          <path d="M12 20c-4.5-2.2-7-5.4-7-9.2C8.2 11 10.6 12.6 12 15c1.4-2.4 3.8-4 7-4.2 0 3.8-2.5 7-7 9.2z" />
          <path d="M12 15c-.9-3.6-.6-7.4 0-11 .6 3.6.9 7.4 0 11z" />
        </g>
      )}
      {name === 'ricette' && (
        <g {...p}>
          <path d="M6 4.5h10a2 2 0 0 1 2 2V20H8a2 2 0 0 1-2-2z" />
          <path d="M6 18a2 2 0 0 1 2-2h10M10 8.5h5M10 11.5h3" />
        </g>
      )}
      {name === 'palestra' && (
        <g {...p}>
          <path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11" />
        </g>
      )}
      {name === 'lavoro' && (
        <g {...p}>
          <rect x="3.5" y="7" width="17" height="12.5" rx="2.5" />
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17" />
        </g>
      )}
      {name === 'finanze' && (
        <g {...p}>
          <rect x="3.5" y="6" width="17" height="12" rx="2.5" />
          <path d="M3.5 10h17M7 14.5h4" />
        </g>
      )}
      {name === 'vita' && (
        <g {...p}>
          <path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z" />
        </g>
      )}
      {name === 'corpo' && (
        <g {...p}>
          <rect x="4" y="4" width="16" height="16" rx="4" />
          <path d="M8.5 10a3.5 3.5 0 0 1 7 0" />
          <path d="M12 10l1.6-2" />
        </g>
      )}
      {name === 'acqua' && (
        <g {...p}>
          <path d="M12 3.5c3 3.8 6 7.4 6 10.6a6 6 0 0 1-12 0c0-3.2 3-6.8 6-10.6z" />
          <path d="M9 14.5a3 3 0 0 0 3 3" />
        </g>
      )}
      {name === 'aree' && (
        <g {...p}>
          <rect x="4" y="4" width="7" height="7" rx="2" />
          <rect x="13" y="4" width="7" height="7" rx="2" />
          <rect x="4" y="13" width="7" height="7" rx="2" />
          <rect x="13" y="13" width="7" height="7" rx="2" />
        </g>
      )}
      {name === 'impostazioni' && (
        <g {...p}>
          <path d="M18.79 10.31 L21.11 10.70 L21.11 13.30 L18.79 13.69 A7 7 0 0 1 18.00 15.61 L19.36 17.52 L17.52 19.36 L15.61 18.00 A7 7 0 0 1 13.69 18.79 L13.30 21.11 L10.70 21.11 L10.31 18.79 A7 7 0 0 1 8.39 18.00 L6.48 19.36 L4.64 17.52 L6.00 15.61 A7 7 0 0 1 5.21 13.69 L2.89 13.30 L2.89 10.70 L5.21 10.31 A7 7 0 0 1 6.00 8.39 L4.64 6.48 L6.48 4.64 L8.39 6.00 A7 7 0 0 1 10.31 5.21 L10.70 2.89 L13.30 2.89 L13.69 5.21 A7 7 0 0 1 15.61 6.00 L17.52 4.64 L19.36 6.48 L18.00 8.39 A7 7 0 0 1 18.79 10.31Z" />
          <circle cx="12" cy="12" r="3" />
        </g>
      )}
      {name === 'piu' && (
        <g {...p} strokeWidth={2.2}>
          <path d="M12 5v14M5 12h14" />
        </g>
      )}
    </svg>
  )
}
