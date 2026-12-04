import { describe, expect, it } from 'vitest'
import { isShown, navSections, sectionOfPath } from './sections'

describe('sezioni nascoste', () => {
  it('fills the bottom bar with the next visible sections', () => {
    expect(navSections([])).toEqual(['nutrizione', 'allenamento', 'lavoro', 'finanze'])
    expect(navSections(['lavoro'])).toEqual(['nutrizione', 'allenamento', 'finanze', 'todo'])
    expect(navSections(['nutrizione', 'allenamento', 'lavoro', 'finanze', 'todo', 'vita', 'relax', 'acqua'])).toEqual(['corpo', 'ricette'])
  })
  it('maps routes and flags', () => {
    expect(sectionOfPath('/lavoro/gantt')).toBe('lavoro')
    expect(sectionOfPath('/relax/breath-sospiro?min=1')).toBe('relax')
    expect(sectionOfPath('/impostazioni')).toBeNull()
    expect(isShown(['acqua'], 'acqua')).toBe(false)
    expect(isShown(undefined, 'acqua')).toBe(true)
  })
})
