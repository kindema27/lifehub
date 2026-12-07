// Native bridge to the Android widget and to reminders whose buttons work without opening the app.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export interface ReminderItem {
  id: number
  at: number // ms
  title: string
  body: string
  type: 'water' | 'deadline' | 'plain' | 'mobility'
  ref?: string
  ml?: number
  route?: string
}

export interface QuickAction {
  kind: 'water' | 'gym' | 'deadline' | 'mobility'
  at: number
  ml?: number
  sport?: string
  ref?: string
}

export interface WidgetData {
  date: string
  water: { ml: number; goal: number; dose: number }
  gym: { week: number; target: number; today: boolean; live: boolean; sport: string }
  work: { when: string; title: string } | null
  deadline: { when: string; title: string; ref: string } | null
  /** rows of the widget, following the hidden sections */
  show: { water: boolean; gym: boolean; work: boolean; deadline: boolean; weight: boolean; breathe: boolean }
}

interface LifeHubNative {
  setWidget(o: { data: WidgetData }): Promise<void>
  takeActions(): Promise<{ actions: QuickAction[] }>
  schedule(o: { group: 'water' | 'deadline' | 'plain' | 'mobility'; items: ReminderItem[] }): Promise<void>
  /** pattern: vibrate, pause, vibrate… in ms */
  vibrate(o: { pattern: number[] }): Promise<void>
  addListener(event: 'quickAction', fn: () => void): Promise<PluginListenerHandle>
}

export const LifeHub = registerPlugin<LifeHubNative>('LifeHub')
