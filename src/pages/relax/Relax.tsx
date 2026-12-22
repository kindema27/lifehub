import { Link } from 'react-router-dom'
import { useRelaxLogs } from '../../relax/data'
import { BREATHS, PATH, breathByKey, dayStreak, minutesOn, nextStep } from '../../relax/logic'
import { dateKey } from '../../lib/calc'
import { useSetting } from '../../settings'
import { Card, Page, Ring } from '../../ui'
import { SoundsCard } from './SoundsCard'

export const XC = 'var(--color-relax)'
export const XHEX = 'var(--color-relax)'

const GAMES = [
  { key: 'koi', name: 'Stagno di koi', hint: 'Dai da mangiare ai pesci' },
  { key: 'seta', name: 'Seta', hint: 'Tessi luce a specchio' },
  { key: 'sfumature', name: 'Sfumature', hint: 'Rimetti in ordine i colori' },
  { key: 'lanterne', name: 'Lanterne', hint: 'Lasciale salire nel cielo' },
] as const

type GameKey = (typeof GAMES)[number]['key']

function Fish({ x, y, rot, s = 1, base, spot }: { x: number; y: number; rot: number; s?: number; base: string; spot?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M-2 0 C 4 -7, 20 -6, 26 0 C 20 6, 4 7, -2 0 Z" fill="rgba(3,30,36,.3)" transform="translate(4 5)" />
      <path d="M-4 0 L -13 -6 Q -10 0 -13 6 Z" fill="rgba(255,240,228,.6)" />
      <ellipse cx="17" cy="-6" rx="5" ry="2" transform="rotate(-35 17 -6)" fill="rgba(255,245,235,.55)" />
      <ellipse cx="17" cy="6" rx="5" ry="2" transform="rotate(35 17 6)" fill="rgba(255,245,235,.55)" />
      <path d="M-4 0 C 4 -7, 20 -6, 26 0 C 20 6, 4 7, -4 0 Z" fill={base} />
      {spot && <ellipse cx="14" cy="-1" rx="6" ry="3.4" fill={spot} />}
      {spot && <ellipse cx="4" cy="1.5" rx="3.5" ry="2.2" fill={spot} />}
    </g>
  )
}

function GameArt({ kind }: { kind: GameKey }) {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
      {kind === 'koi' && (
        <g>
          <defs>
            <radialGradient id="ga-pond" cx="45%" cy="40%" r="75%"><stop offset="0" stopColor="#2f8f8a" /><stop offset=".6" stopColor="#1c6a6d" /><stop offset="1" stopColor="#0e4450" /></radialGradient>
            <radialGradient id="ga-pad" cx="35%" cy="35%" r="70%"><stop offset="0" stopColor="#79b169" /><stop offset="1" stopColor="#3d7a49" /></radialGradient>
          </defs>
          <rect width="160" height="100" fill="url(#ga-pond)" />
          <circle cx="104" cy="58" r="10" fill="none" stroke="rgba(230,255,250,.35)" />
          <circle cx="104" cy="58" r="17" fill="none" stroke="rgba(230,255,250,.18)" />
          <Fish x={44} y={62} rot={-18} base="#f8f2ea" spot="#e3502a" />
          <Fish x={96} y={30} rot={160} s={0.9} base="#ef7a30" />
          <Fish x={112} y={72} rot={200} s={0.8} base="#f3b23f" />
          <path d="M28 24 L 28 4 A 20 20 0 1 0 45 14 Z" fill="url(#ga-pad)" transform="translate(-4 0)" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <ellipse key={i} cx="31" cy="22" rx="6" ry="2.6" transform={`rotate(${i * 45} 24 22) translate(-1 0)`} fill="#f4a9bf" />)}
          <circle cx="24" cy="22" r="3" fill="#f7d36b" />
          <path d="M140 96 L 140 78 A 18 18 0 1 0 155 88 Z" fill="url(#ga-pad)" />
        </g>
      )}
      {kind === 'seta' && (
        <g>
          <rect width="160" height="100" fill="#0f1330" />
          <g style={{ mixBlendMode: 'screen' }} fill="none" strokeWidth=".8">
            {Array.from({ length: 6 }, (_, i) => (
              <g key={i} transform={`rotate(${i * 60} 80 50)`}>
                {[0, 1, 2, 3, 4].map((k) => (
                  <path key={k} d={`M80 50 C ${92 + k * 3} ${40 - k * 4}, ${104 + k * 2} ${18 + k}, ${86 - k * 2} ${8 + k * 3}`} stroke={`hsla(${200 + i * 22 + k * 8},85%,65%,.55)`} />
                ))}
                {[0, 1, 2, 3].map((k) => (
                  <path key={`m${k}`} d={`M80 50 C ${68 - k * 3} ${40 - k * 4}, ${56 - k * 2} ${18 + k}, ${74 + k * 2} ${8 + k * 3}`} stroke={`hsla(${280 + i * 12 + k * 8},85%,68%,.45)`} />
                ))}
              </g>
            ))}
          </g>
          <circle cx="80" cy="50" r="10" fill="rgba(200,190,255,.18)" />
        </g>
      )}
      {kind === 'sfumature' && (
        <g>
          <rect width="160" height="100" fill="#fff" />
          {Array.from({ length: 7 }, (_, x) => Array.from({ length: 4 }, (_, y) => {
            const u = x / 6, v = y / 3
            const mix = (a: number[], b: number[], t: number) => a.map((c, i) => c + (b[i] - c) * t)
            const top = mix([253, 226, 167], [243, 166, 180], u), bot = mix([159, 211, 199], [107, 127, 198], u)
            const swapped = (x === 2 && y === 1) || (x === 4 && y === 2)
            const c = mix(top, bot, v).map(Math.round)
            const c2 = mix(mix([253, 226, 167], [243, 166, 180], x === 2 ? 4 / 6 : 2 / 6), mix([159, 211, 199], [107, 127, 198], x === 2 ? 4 / 6 : 2 / 6), x === 2 ? 2 / 3 : 1 / 3).map(Math.round)
            const col = swapped ? c2 : c
            return <rect key={`${x}${y}`} x={6 + x * 21.4} y={6 + y * 22.4} width="19.4" height="20.4" rx="4" fill={`rgb(${col.join(',')})`} />
          }))}
          {[[0, 0], [6, 0], [0, 3], [6, 3]].map(([x, y]) => <circle key={`${x}${y}`} cx={6 + x * 21.4 + 9.7} cy={6 + y * 22.4 + 10.2} r="1.4" fill="rgba(21,24,30,.35)" />)}
        </g>
      )}
      {kind === 'lanterne' && (
        <g>
          <defs>
            <linearGradient id="ga-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141a4a" /><stop offset=".55" stopColor="#2e2d6e" /><stop offset=".85" stopColor="#6a4a86" /><stop offset="1" stopColor="#c27887" /></linearGradient>
            <radialGradient id="ga-glow"><stop offset="0" stopColor="rgba(255,180,90,.6)" /><stop offset="1" stopColor="rgba(255,180,90,0)" /></radialGradient>
          </defs>
          <rect width="160" height="72" fill="url(#ga-sky)" />
          <rect y="70" width="160" height="30" fill="#14163f" />
          {[[18, 10], [40, 22], [70, 8], [100, 18], [132, 30], [148, 12], [58, 34]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".9" fill="#fff8e6" opacity=".8" />)}
          <circle cx="122" cy="16" r="7" fill="#fbf0d4" />
          {([[46, 40, 1], [78, 26, 0.75], [104, 50, 0.6], [26, 58, 0.5]] as const).map(([x, y, s], i) => (
            <g key={i}>
              <circle cx={x} cy={y} r={14 * s} fill="url(#ga-glow)" />
              <path d={`M${x - 5 * s} ${y - 7 * s} L ${x + 5 * s} ${y - 7 * s} L ${x + 3.8 * s} ${y + 7 * s} L ${x - 3.8 * s} ${y + 7 * s} Z`} fill="#f7b45a" />
              <ellipse cx={x} cy={72 + (72 - y) * 0.35} rx={4 * s} ry={2 * s} fill="rgba(255,200,120,.55)" />
            </g>
          ))}
          <path d="M0 72 Q 20 64 40 69 T 80 67 T 120 70 T 160 66 V 72 Z" fill="#121433" />
          {[0, 1, 2, 3].map((i) => <line key={i} x1={114 - 8 + i} x2={130 - i * 2} y1={78 + i * 5} y2={78 + i * 5} stroke="rgba(255,236,200,.25)" strokeWidth="1.2" />)}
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
                  style={ok ? { background: XHEX, color: 'var(--on-accent)' } : isNext ? { background: 'var(--color-card)', color: XHEX, boxShadow: `inset 0 0 0 2px ${XHEX}` } : { background: 'var(--color-field)', color: 'var(--color-faint)' }}>
                  {ok ? '✓' : s.n}
                </span>
                {i < PATH.length - 1 && <span className="h-0.5 w-3 shrink-0" style={{ background: ok ? XHEX : 'var(--color-line)' }} />}
              </div>
            )
          })}
        </div>
        {next ? (
          <Link to={next.kind === 'grounding' ? `/relax/grounding?step=${next.n}` : `/relax/breath-${next.kind}?min=${next.minutes}&step=${next.n}`}
            className="mt-3 flex items-center gap-4 rounded-[20px] p-4 text-on-accent active:scale-[0.99]" style={{ background: XHEX }}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/15">
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z" fill="#fff" /></svg>
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] text-on-accent-soft">Tappa {next.n} · {next.minutes} min{nextBreath ? ` · ${nextBreath.name}` : ''}</span>
              <span className="display block text-[19px] font-semibold leading-tight">{next.title}</span>
              <span className="block text-[13px] text-on-accent-soft">{next.note}</span>
            </span>
          </Link>
        ) : (
          <p className="mt-3 text-sm text-muted">Hai completato tutte le tappe. Ripeti quelle che preferisci qui sotto.</p>
        )}
      </Card>

      <SoundsCard />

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
              <div className="h-[104px]"><GameArt kind={g.key} /></div>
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
