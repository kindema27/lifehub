import { Link } from 'react-router-dom'
import { AREAS } from '../areas'
import { Page } from '../ui'

export default function Aree() {
  return (
    <Page title="Aree" subtitle="Le macroaree di Life Hub" action={<Link to="/impostazioni" className="rounded-[12px] bg-white/15 px-3 py-2 text-sm font-semibold text-white">Impostazioni</Link>}>
      <div className="grid grid-cols-2 gap-3">
        {AREAS.map((a) => {
          const body = (
            <>
              <div className="mb-3 h-1.5 w-10 rounded-full" style={{ background: a.color }} />
              <div className="font-semibold">{a.label}</div>
              <div className="mt-1 text-xs text-muted">{a.subs.join(' · ')}</div>
              <div className="mt-3 text-xs font-medium" style={{ color: a.route ? a.color : '#8a96a5' }}>
                {a.route ? 'Attiva' : `Fase ${a.phase}`}
              </div>
            </>
          )
          return a.route ? (
            <Link key={a.key} to={a.route} className="rounded-[20px] bg-card shadow-[0_1px_2px_rgba(24,34,47,0.06)] ring-1 ring-line/70 p-4 active:scale-[0.98]">{body}</Link>
          ) : (
            <div key={a.key} className="rounded-2xl border border-dashed border-line p-4 opacity-80">{body}</div>
          )
        })}
      </div>
    </Page>
  )
}
