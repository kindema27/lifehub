// "Fine giornata" reminder at the end of each working day: opens the day's summary in Lavoro.
import { isNative } from '../lib/notify'
import { LifeHub } from '../native/plugin'
import { isShown } from '../sections'
import { getSetting } from '../settings'
import { workdayEnds } from './summary'

const BASE_ID = 5600

export async function refreshWorkdayReminders(now = new Date()) {
  if (!isNative()) return
  const [work, sections] = await Promise.all([getSetting('work'), getSetting('sections')])
  const on = work.endSummary !== false && isShown(sections.hidden, 'lavoro')
  const items = on
    ? workdayEnds(now, work.dayEnd, work.workdays).map((at, i) => ({ id: BASE_ID + i, at, title: 'Fine giornata', body: 'Guarda cosa hai chiuso oggi e cosa ti aspetta domani.', type: 'plain' as const, route: 'lavoro/calendario' }))
    : []
  await LifeHub.schedule({ group: 'workday', items }).catch(() => undefined)
}
