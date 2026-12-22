import { Link } from 'react-router-dom'
import { AREAS, Icon } from '../areas'
import { SCENES, type AreaKey } from '../art/scenes'
import { Page } from '../ui'
import { photoUrl } from '../art/photos'
import { useShown } from '../sections'
import { useDark } from '../lib/theme'

export default function Aree() {
  const dark = useDark()
  const shown = useShown()
  return (
    <Page title="Tutte le aree" subtitle="Life Hub">
      <div className="grid grid-cols-2 gap-3">
        {AREAS.filter((a) => shown(a.key)).map((a) => {
          const key = a.key as AreaKey
          const sc = SCENES[key]
          return (
            <Link key={a.key} to={a.route} className="surface group overflow-hidden active:scale-[0.97]" style={{ ['--deep' as string]: sc.deep }}>
              <div className="relative h-[92px] overflow-hidden">
                <img src={photoUrl(key, true)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-active:scale-105" />
                <span className="absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-[12px] border border-white/50 backdrop-blur-md" style={{ background: `color-mix(in srgb, ${sc.deep} 55%, transparent)`, color: '#fff' }}>
                  <Icon name={a.icon} size={19} />
                </span>
              </div>
              <div className="px-3.5 pb-3.5 pt-2.5">
                <span className="block text-[16px] font-semibold leading-tight" style={{ color: dark ? a.color : sc.deep }}>{a.label}</span>
                <span className="mt-0.5 block text-[12.5px] leading-tight text-muted">{a.hint}</span>
              </div>
            </Link>
          )
        })}
      </div>
      <Link to="/sfide" className="surface flex items-center gap-3 p-3.5 active:scale-[0.99]">
        <span className="flex h-11 w-11 items-center justify-center rounded-[14px] text-[20px]" style={{ background: 'color-mix(in srgb, #5b4fd1 14%, transparent)' }} aria-hidden>🏆</span>
        <span className="flex-1">
          <span className="block font-semibold">Sfide con gli amici</span>
          <span className="block text-[13px] text-muted">Passi, allenamenti, acqua o relax: chi fa di più in 7, 14 o 30 giorni</span>
        </span>
        <span className="text-xl text-faint">›</span>
      </Link>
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
