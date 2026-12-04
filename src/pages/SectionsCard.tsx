// Settings: hide sections you don't need for a while, choose photos or illustrations as backgrounds.
import { AREAS, Icon } from '../areas'
import { PHOTO_CREDITS } from '../art/photos'
import { refreshWaterReminders } from '../data'
import { scheduleDeadlineReminders } from '../finance/data'
import { SECTIONS, isShown } from '../sections'
import { setSetting, useSetting } from '../settings'
import { Card } from '../ui'

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className="relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors" style={{ background: on ? 'var(--deep, #3c3e7c)' : 'rgb(44 48 84 / .18)' }}>
      <span className="absolute top-[3px] h-6 w-6 rounded-full bg-white shadow transition-[left]" style={{ left: on ? 23 : 3 }} />
    </button>
  )
}

export function SectionsCard() {
  const { hidden } = useSetting('sections')
  const set = async (key: string, show: boolean) => {
    const next = show ? hidden.filter((k) => k !== key) : [...new Set([...hidden, key])]
    await setSetting('sections', { hidden: next })
    // reminders follow the sections
    if (key === 'acqua') await refreshWaterReminders().catch(() => undefined)
    if (key === 'vita') await scheduleDeadlineReminders().catch(() => undefined)
  }
  const off = SECTIONS.filter((x) => !isShown(hidden, x.key)).length
  return (
    <Card title="Sezioni" right={off ? <span className="text-sm text-muted">{off} nascoste</span> : undefined}>
      <p className="mb-2 text-sm text-muted">Spegni quelle che non ti servono in questo periodo: spariscono dalla barra, dalla home, dal +, dal widget e smettono di mandare promemoria. I dati restano: riaccendile quando vuoi.</p>
      <ul className="divide-y divide-line">
        {SECTIONS.map((x) => {
          const a = AREAS.find((y) => y.key === x.key)
          const on = isShown(hidden, x.key)
          return (
            <li key={x.key} className="flex items-center gap-3 py-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]" style={{ background: on ? a?.color : 'rgb(44 48 84 / .12)', color: '#fff' }}>
                {a && <Icon name={a.icon} size={19} />}
              </span>
              <span className={`min-w-0 flex-1 ${on ? '' : 'opacity-50'}`}>
                <span className="block text-[15px] font-semibold">{x.label}</span>
                <span className="block text-[12.5px] text-muted">{x.hint}</span>
              </span>
              <Switch on={on} onChange={(v) => set(x.key, v)} label={`Mostra ${x.label}`} />
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function BackgroundCard() {
  const look = useSetting('look')
  const opt = (k: 'foto' | 'illustrato', label: string, hint: string) => (
    <button onClick={() => setSetting('look', { background: k })} aria-pressed={look.background === k}
      className="flex-1 rounded-[16px] p-3 text-left transition" style={look.background === k ? { background: 'var(--deep, #3c3e7c)', color: '#fff' } : { background: 'var(--color-field)' }}>
      <span className="block font-semibold">{label}</span>
      <span className="block text-[12.5px] opacity-75">{hint}</span>
    </button>
  )
  return (
    <Card title="Sfondi">
      <div className="flex gap-2">
        {opt('foto', 'Foto', 'Paesaggi veri, toni pastello')}
        {opt('illustrato', 'Illustrati', 'Disegnati, più leggeri')}
      </div>
      {look.background === 'foto' && (
        <details className="mt-3 text-[13px] text-muted">
          <summary className="cursor-pointer font-semibold">Crediti delle foto</summary>
          <p className="mt-1">Foto da Unsplash, libere da usare con la licenza Unsplash. Grazie a:</p>
          <ul className="mt-1 space-y-0.5">
            {PHOTO_CREDITS.map((c) => <li key={c.area}>{c.label}: {c.author}</li>)}
          </ul>
        </details>
      )}
    </Card>
  )
}
