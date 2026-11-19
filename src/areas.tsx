// The 7 macroareas and their phase status (from the analysis document).
export interface Area {
  key: string
  label: string
  color: string
  phase: number
  route?: string // set once the area is built
  subs: string[]
}

export const AREAS: Area[] = [
  { key: 'nutrizione', label: 'Nutrizione', color: 'var(--color-nutrizione)', phase: 2, route: '/nutrizione', subs: ['Piano', 'Menu settimanale', 'Lista della spesa', 'Varietà'] },
  { key: 'allenamento', label: 'Allenamento', color: 'var(--color-allenamento)', phase: 3, route: '/allenamento', subs: ['Schede', 'Sessione live', 'Presenze', 'Progressi'] },
  { key: 'corpo', label: 'Corpo e peso', color: 'var(--color-corpo)', phase: 1, route: '/corpo', subs: ['Pesate', 'BMI', 'Trend', 'Variazioni'] },
  { key: 'acqua', label: 'Idratazione', color: 'var(--color-acqua)', phase: 1, route: '/acqua', subs: ['Obiettivo', 'Registro', 'Promemoria'] },
  { key: 'lavoro', label: 'Lavoro', color: 'var(--color-lavoro)', phase: 3, route: '/lavoro', subs: ['Attività', 'Settimana', 'Diario'] },
  { key: 'finanze', label: 'Finanze', color: 'var(--color-finanze)', phase: 4, route: '/finanze', subs: ['Banca', 'Categorie', 'Budget', 'Ricorrenti'] },
  { key: 'vita', label: 'Vita e casa', color: 'var(--color-vita)', phase: 4, route: '/vita', subs: ['Scadenze di auto, casa e documenti'] },
]

type IconName = 'oggi' | 'corpo' | 'acqua' | 'aree' | 'impostazioni' | 'cibo' | 'palestra' | 'lavoro' | 'finanze' | 'vita'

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
          <circle cx="12" cy="12" r="3" />
          <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
        </g>
      )}
    </svg>
  )
}
