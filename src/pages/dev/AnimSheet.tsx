// Contact sheet of all exercise animations (keyframes side by side), for visual checks: #/dev/anim
import { StillFigure, type Anim } from '../../anim/figure'
import { MOBILITY_ANIM } from '../../anim/mobility'
import { GYM_ANIM } from '../../anim/gym'

export default function AnimSheet() {
  const which = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('set') ?? 'mob'
  const all: Record<string, Anim> = which === 'gym' ? GYM_ANIM : MOBILITY_ANIM
  return (
    <div style={{ background: '#fff', padding: 8, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
      {Object.entries(all).map(([id, a]) => (
        <div key={id} style={{ border: '1px solid #eee', borderRadius: 8, padding: 4 }}>
          <div style={{ fontSize: 11, fontWeight: 600 }}>{id}</div>
          <div style={{ display: 'flex' }}>
            {a.frames.map((_, i) => <StillFigure key={i} anim={a} frame={i} size={Math.floor(240 / Math.max(2, a.frames.length))} />)}
          </div>
        </div>
      ))}
    </div>
  )
}
