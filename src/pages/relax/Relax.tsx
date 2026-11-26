import { Link } from 'react-router-dom'
import { useRelaxLogs } from '../../relax/data'
import { BREATHS, PATH, breathByKey, dayStreak, minutesOn, nextStep } from '../../relax/logic'
import { dateKey } from '../../lib/calc'
import { useSetting } from '../../settings'
import { Card, Page, Ring } from '../../ui'

export const XC = 'var(--color-relax)'
export const XHEX = '#3d4f9a'

const GAMES = [
  { key: 'bolle', name: 'Bolle', hint: 'Scoppiale una a una', art: 'bolle' },
  { key: 'zen', name: 'Giardino zen', hint: 'Disegna onde nella sabbia', art: 'zen' },
  { key: 'lucciole', name: 'Lucciole', hint: 'Toccale e ascolta', art: 'lucciole' },
  { key: 'mandala', name: 'Mandala', hint: 'Disegna a specchio', art: 'mandala' },
] as const

function GameArt({ kind }: { kind: (typeof GAMES)[number]['art'] }) {
  return (
    <svg viewBox="0 0 120 72" className="h-full w-full" aria-hidden>
      {kind === 'bolle' && (
        <g>
          <rect width="120" height="72" fill="#e6ecfb" />
          {[0, 1, 2, 3, 4].map((x) => [0, 1, 2].map((y) => (
            <circle key={`${x}${y}`} cx={18 + x * 21 + (y % 2) * 10} cy={16 + y * 20} r="8.5" fill={x === 2 && y === 1 ? '#e6ecfb' : '#fff'} stroke="#9fb0e6" strokeWidth="1.2" />
          )))}
        </g>
      )}
      {kind === 'zen' && (
        <g>
          <rect width="120" height="72" fill="#efe6d6" />
          {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M-5 ${14 + i * 9} C 30 ${4 + i * 9}, 60 ${26 + i * 9}, 125 ${12 + i * 9}`} fill="none" stroke="#d8c8ad" strokeWidth="2" />)}
          <ellipse cx="88" cy="40" rx="11" ry="8" fill="#9a958c" />
          <ellipse cx="86" cy="37" rx="5" ry="3" fill="#b3aea4" />
        </g>
      )}
      {kind === 'lucciole' && (
        <g>
          <rect width="120" height="72" fill="#1d2550" />
          {[[22, 20, 3], [52, 44, 4], [80, 18, 2.5], [96, 50, 3.5], [36, 58, 2], [66, 30, 2]].map(([x, y, r], i) => (
            <g key={i}><circle cx={x} cy={y} r={r * 3.2} fill="#f6e27a" opacity=".16" /><circle cx={x} cy={y} r={r} fill="#fbeea3" /></g>
          ))}
        </g>
      )}
      {kind === 'mandala' && (
        <g>
          <rect width="120" height="72" fill="#f3e9f6" />
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 45} 60 36)`} d="M60 36 C 64 26, 70 22, 60 10 C 50 22, 56 26, 60 36" fill="none" stroke="#b0508c" strokeWidth="1.4" opacity=".75" />
          ))}
          <circle cx="60" cy="36" r="4" fill="#b0508c" opacity=".6" />
        </g>
      )}
    </svg>
  )
}

export default function Relax() {
  const logs = useRelaxLogs()
  const cfg = useSetting('relax')
  const today = dateKey()
  const minutes = minutesOn(logs, today)
  const streak = dayStreak(logs.map((l) => l.date), today)
  const done = [...new Set(logs.filter((l) => l.pathDay).map((l) => l.pathDay!))]
  const next = nextStep(done)
  const nextBreath = next && next.kind !== 'grounding' ? breathByKey(next.kind) : null
  const week = logs.filter((l) => l.date >= new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10)).reduce((s, l) => s + l.minutes, 0)

  return (
    <Page
      title="Relax"
      subtitle="Respira, rallenta, gioca"
      accent={XC}
      band={
        <div className="flex items-center gap-5">
          <Ring value={minutes} max={cfg.dailyGoalMin} color="#c9d4ff" size={92} stroke={9}>
            <div className="display num text-2xl font-bold leading-none text-white">{Math.round(minutes)}</div>
            <div className="text-[11px] text-white/70">di {cfg.dailyGoalMin} min</div>
          </Ring>
          <div className="space-y-2">
            <div><div className="display num text-[26px] font-bold leading-none">{streak}</div><div className="text-sm text-white/75">{streak === 1 ? 'giorno di fila' : 'giorni di fila'}</div></div>
            <div><div className="display num text-[20px] font-bold leading-none">{Math.round(week)} min</div><div className="text-sm text-white/75">negli ultimi 7 giorni</div></div>
          </div>
        </div>
      }
    >
      <Card title="Il tuo percorso" right={<span className="num text-sm text-muted">{done.length} di {PATH.length}</span>}>
        <div className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-1">
          {PATH.map((s, i) => {
            const ok = done.includes(s.n)
            const isNext = next?.n === s.n
            return (
              <div key={s.n} className="flex items-center">
                <span className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
                  style={ok ? { background: XHEX, color: '#fff' } : isNext ? { background: '#fff', color: XHEX, boxShadow: `inset 0 0 0 2px ${XHEX}` } : { background: 'var(--color-field)', color: '#9aa1ac' }}>
                  {ok ? '✓' : s.n}
                </span>
                {i < PATH.length - 1 && <span className="h-0.5 w-3 shrink-0" style={{ background: ok ? XHEX : 'var(--color-line)' }} />}
              </div>
            )
          })}
        </div>
        {next ? (
          <Link to={next.kind === 'grounding' ? `/relax/grounding?step=${next.n}` : `/relax/breath-${next.kind}?min=${next.minutes}&step=${next.n}`}
            className="mt-3 flex items-center gap-4 rounded-[20px] p-4 text-white active:scale-[0.99]" style={{ background: XHEX }}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15">
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="#fff" /></svg>
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] text-white/70">Tappa {next.n} · {next.minutes} min{nextBreath ? ` · ${nextBreath.name}` : ''}</span>
              <span className="display block text-[19px] font-semibold leading-tight">{next.title}</span>
              <span className="block text-[13px] text-white/75">{next.note}</span>
            </span>
          </Link>
        ) : (
          <p className="mt-3 text-sm text-muted">Hai completato tutte le tappe. Ripeti quelle che preferisci qui sotto.</p>
        )}
      </Card>

      <Card title="Respira">
        <div className="divide-y divide-line">
          {BREATHS.map((b) => (
            <Link key={b.key} to={`/relax/breath-${b.key}?min=${b.defaultMin}`} className="flex items-center gap-3 py-3 active:opacity-70">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: 'color-mix(in srgb, #3d4f9a 12%, transparent)' }}>
                <span className="h-4 w-4 rounded-full" style={{ background: XHEX, boxShadow: '0 0 0 5px rgba(61,79,154,.18)' }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{b.name}</span>
                <span className="block text-[13px] text-muted">{b.short}</span>
              </span>
              <span className="num shrink-0 text-sm text-muted">{b.defaultMin} min</span>
            </Link>
          ))}
        </div>
      </Card>

      <Link to="/relax/grounding" className="surface flex items-center gap-4 p-4 active:scale-[0.99]">
        <span className="display flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] text-lg font-bold text-white" style={{ background: '#6a7bc4' }}>5</span>
        <span className="min-w-0">
          <span className="block font-semibold">Quando l’ansia sale: 5-4-3-2-1</span>
          <span className="block text-[13px] text-muted">Torna nel presente usando i cinque sensi, in 3 minuti</span>
        </span>
      </Link>

      <div>
        <h2 className="display mb-2 px-1 text-[18px] font-semibold">Giochi rilassanti</h2>
        <div className="grid grid-cols-2 gap-3">
          {GAMES.map((g) => (
            <Link key={g.key} to={`/relax/${g.key}`} className="surface overflow-hidden p-0! active:scale-[0.98]">
              <div className="h-[84px]"><GameArt kind={g.art} /></div>
              <div className="p-3">
                <div className="font-semibold">{g.name}</div>
                <div className="text-[12px] text-muted">{g.hint}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </Page>
  )
}
