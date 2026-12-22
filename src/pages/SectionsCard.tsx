// Settings: hide sections you don't need for a while, choose photos or illustrations as backgrounds.
import { ART_CREDITS } from '../anim/art'
import { refreshMobilityReminders } from '../mobility/data'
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
      className="relative h-[30px] w-[50px] shrink-0 rounded-full transition-colors" style={{ background: on ? 'var(--deep, #3c3e7c)' : 'var(--color-line)' }}>
      <span className="absolute top-[3px] h-6 w-6 rounded-full bg-card shadow transition-[left]" style={{ left: on ? 23 : 3 }} />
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
    if (key === 'allenamento') await refreshMobilityReminders().catch(() => undefined)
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
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]" style={{ background: on ? a?.color : 'var(--color-line)', color: 'var(--on-accent)' }}>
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

/** Photo credits, small, at the end of the settings page. */
export function PhotoCredits() {
  return (
    <p className="px-2 text-center text-[11.5px] leading-relaxed text-muted">
      Foto di sfondo da Unsplash (licenza Unsplash, uso libero):{' '}
      {PHOTO_CREDITS.map((c, i) => <span key={c.area}>{i ? ', ' : ''}{c.author} ({c.label})</span>)}.
      <br />
      Disegni degli esercizi:{' '}
      {ART_CREDITS.map((c, i) => <span key={c.url}>{i ? ' e ' : ''}<a href={c.url} target="_blank" rel="noreferrer" className="underline">{c.name}</a></span>)}, licenza{' '}
      <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.it" target="_blank" rel="noreferrer" className="underline">CC BY-SA 4.0</a>; ricolorati e ritagliati, e con la stessa licenza.
    </p>
  )
}
