// Reminder at meal time with what to eat and how much, from the week's menu (today and the next 2 days).
import { db } from '../db'
import { dateKey } from '../lib/calc'
import { isNative } from '../lib/notify'
import { LifeHub } from '../native/plugin'
import { isShown } from '../sections'
import { getSetting } from '../settings'
import { choiceText, optionById, pickedLines } from '../pages/nutrizione/common'
import { activePlan } from './data'
import { MEALS, mealLabel } from './types'
import { mondayOf } from './variety'

export const MEAL_TIMES: Record<string, string> = { colazione: '07:45', spuntino: '10:30', pranzo: '12:45', merenda: '16:30', cena: '19:45' }
const BASE_ID = 5200
const MAX = 15
let webTimers: number[] = []

export async function refreshMealReminders(now = new Date()) {
  const [n, sections, plan] = await Promise.all([getSetting('nutrition'), getSetting('sections'), activePlan()])
  webTimers.forEach((t) => clearTimeout(t))
  webTimers = []
  const items: { id: number; at: number; title: string; body: string }[] = []
  if (n.mealReminders && plan && isShown(sections.hidden, 'nutrizione')) {
    for (let d = 0; d < 3 && items.length < MAX; d++) {
      const day = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + d))
      const week = await db.weekMenus.get(mondayOf(day))
      if (!week || week.deletedAt) continue
      for (const m of MEALS) {
        const slot = week.slots.find((s) => s.date === day && s.meal === m.key)
        const option = slot ? optionById(plan, slot.optionId) : undefined
        if (!slot || !option) continue
        const [h, mi] = (n.mealTimes?.[m.key] ?? MEAL_TIMES[m.key]).split(':').map(Number)
        const at = new Date(`${day}T00:00`).getTime() + (h * 60 + mi) * 60_000
        if (at <= now.getTime() || items.length >= MAX) continue
        const lines = pickedLines(option, slot.picks).map((l) => l.choice && choiceText(l.choice)).filter(Boolean)
        items.push({ id: BASE_ID + items.length, at, title: `${mealLabel(m.key)}: è ora`, body: lines.join(' · ') || option.label })
      }
    }
  }
  if (isNative()) {
    await LifeHub.schedule({ group: 'meals', items: items.map((i) => ({ ...i, type: 'meal', route: 'nutrizione/oggi' })) }).catch(() => undefined)
    return items
  }
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted')
    for (const i of items) {
      const delay = i.at - Date.now()
      if (delay > 0 && delay < 2 ** 31 - 1) webTimers.push(window.setTimeout(() => new Notification(i.title, { body: i.body }), delay))
    }
  return items
}
