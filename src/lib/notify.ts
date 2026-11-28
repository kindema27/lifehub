// Water reminders: native local notifications on Android (Capacitor), best-effort timers on the web.
import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { LifeHub } from '../native/plugin'

const WATER_BASE_ID = 1000
const WATER_MAX = 60

export const isNative = () => Capacitor.isNativePlatform()

let webTimers: number[] = []

export async function ensurePermission(): Promise<boolean> {
  if (isNative()) {
    const cur = await LocalNotifications.checkPermissions()
    if (cur.display === 'granted') return true
    const req = await LocalNotifications.requestPermissions()
    return req.display === 'granted'
  }
  if (typeof Notification === 'undefined') return false
  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false
  return (await Notification.requestPermission()) === 'granted'
}

export async function cancelWater() {
  webTimers.forEach((t) => clearTimeout(t))
  webTimers = []
  if (isNative()) {
    // also clears reminders scheduled by versions before 0.8 (notifications plugin)
    const ids = Array.from({ length: WATER_MAX }, (_, i) => ({ id: WATER_BASE_ID + i }))
    await LocalNotifications.cancel({ notifications: ids }).catch(() => undefined)
    await LifeHub.schedule({ group: 'water', items: [] }).catch(() => undefined)
  }
}

export interface WaterReminder {
  at: Date
  body: string
  ml?: number
}

export async function scheduleWater(reminders: WaterReminder[]) {
  await cancelWater()
  const list = reminders.slice(0, WATER_MAX)
  if (!list.length) return
  if (isNative()) {
    // posted natively: the "Bevuto" button records the glass without opening the app
    await LifeHub.schedule({
      group: 'water',
      items: list.map((r, i) => ({ id: WATER_BASE_ID + i, at: r.at.getTime(), title: 'È ora di bere', body: r.body, type: 'water', ml: r.ml ?? 150, route: 'acqua' })),
    })
    return
  }
  // Web: only works while the app is open (limitation of browsers without a native shell)
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  for (const r of list) {
    const delay = r.at.getTime() - Date.now()
    if (delay <= 0 || delay > 2 ** 31 - 1) continue
    webTimers.push(window.setTimeout(() => new Notification('È ora di bere', { body: r.body }), delay))
  }
}

export async function createChannels() {
  if (!isNative()) return
  await LocalNotifications.createChannel({
    id: 'water',
    name: 'Promemoria acqua',
    description: 'Ricordati di bere durante la giornata',
    importance: 4,
  })
  await LocalNotifications.createChannel({
    id: 'promemoria',
    name: 'Promemoria',
    description: 'Recupero in palestra, scadenze, attività',
    importance: 4,
  })
}

export async function testNotification() {
  const ok = await ensurePermission()
  if (!ok) return false
  if (isNative()) {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 999,
          title: 'Prova',
          body: 'Le notifiche di Life Hub funzionano.',
          schedule: { at: new Date(Date.now() + 3000) },
          channelId: 'water',
        },
      ],
    })
  } else {
    new Notification('Prova', { body: 'Le notifiche di Life Hub funzionano.' })
  }
  return true
}
