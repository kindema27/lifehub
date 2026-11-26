import type { Course } from '../../recipes/types'

/** Tint per course: warm for breakfast and pasta, green for vegetables, blue-ish for soups… */
export const COURSE_TINT: Record<Course, { bg: string; fg: string }> = {
  colazione: { bg: '#fbefd9', fg: '#b7791f' },
  primo: { bg: '#fce8d8', fg: '#c2621f' },
  secondo: { bg: '#fbe1e3', fg: '#c03b4f' },
  'piatto unico': { bg: '#ece6fb', fg: '#6a4fc4' },
  insalata: { bg: '#e3f4e6', fg: '#2f8f5b' },
  zuppa: { bg: '#f8e6da', fg: '#a8572a' },
  contorno: { bg: '#e6f2dc', fg: '#4d8a2a' },
  spuntino: { bg: '#dff2f0', fg: '#0e8f86' },
  dolce: { bg: '#fbe4ef', fg: '#b0508c' },
}

/** Minimal line drawing of the dish type, on its tint. */
export function RecipeArt({ course, size = 64, radius = 18 }: { course: Course; size?: number; radius?: number }) {
  const t = COURSE_TINT[course]
  const p = { fill: 'none', stroke: t.fg, strokeWidth: 1.7, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  const s = size * 0.56
  return (
    <span className="flex shrink-0 items-center justify-center" style={{ width: size, height: size, borderRadius: radius, background: t.bg }}>
      <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden>
        {(course === 'zuppa' || course === 'insalata' || course === 'colazione') && (
          <g {...p}>
            <path d="M5 15h22a11 11 0 0 1-22 0z" />
            {course === 'zuppa' && <path d="M12 10c0-2 2-2 2-4M18 10c0-2 2-2 2-4" />}
            {course === 'insalata' && <path d="M10 14c1-4 4-6 7-6M15 14c1-3 3-5 6-5M20 14c0-2 1-3 2-4" />}
            {course === 'colazione' && <path d="M11 11.5h10M13 9h6" />}
            <path d="M11 27h10" />
          </g>
        )}
        {(course === 'primo' || course === 'secondo' || course === 'piatto unico' || course === 'contorno') && (
          <g {...p}>
            <circle cx="16" cy="17" r="11" />
            <circle cx="16" cy="17" r="6.5" />
            {course === 'primo' && <path d="M12.5 15.5c2-1.5 5-1.5 7 0M12.5 18.5c2 1.5 5 1.5 7 0" />}
            {course === 'secondo' && <path d="M13 17.5c1.5-3 4.5-3.5 6-1.5" />}
            {course === 'contorno' && <path d="M14 15l1.5 1.5M18 17l-1.5 1.5M15 19l1 0" />}
            {course === 'piatto unico' && <path d="M16 10.5v13M9.5 17h13" />}
          </g>
        )}
        {(course === 'spuntino' || course === 'dolce') && (
          <g {...p}>
            <path d="M16 9c5 0 9 3.6 9 9s-4 9-9 9-9-3.6-9-9 4-9 9-9z" />
            <path d="M16 9c0-2.5 1.2-4 3-5" />
            {course === 'dolce' && <path d="M12 18h8" />}
          </g>
        )}
      </svg>
    </span>
  )
}
