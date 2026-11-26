import { Link } from 'react-router-dom'
import { AREAS, Icon } from '../areas'
import { Page } from '../ui'

export default function Aree() {
  return (
    <Page title="Tutte le aree" subtitle="Life Hub">
      <div className="grid grid-cols-3 gap-3">
        {AREAS.map((a) => (
          <Link key={a.key} to={a.route} className="surface flex flex-col items-start p-3.5 active:scale-[0.97]">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] text-white" style={{ background: a.color }}>
              <Icon name={a.icon} size={22} />
            </span>
            <span className="mt-3 text-[15px] font-semibold leading-tight">{a.label}</span>
            <span className="mt-0.5 text-[12px] leading-tight text-muted">{a.hint}</span>
          </Link>
        ))}
      </div>
      <Link to="/impostazioni" className="surface flex items-center gap-3 p-3.5 active:scale-[0.99]">
        <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-field text-ink"><Icon name="impostazioni" size={22} /></span>
        <span className="flex-1">
          <span className="block font-semibold">Impostazioni</span>
          <span className="block text-[13px] text-muted">Profilo, promemoria, Google Watch, backup, sincronizzazione</span>
        </span>
        <span className="text-xl text-faint">›</span>
      </Link>
    </Page>
  )
}
