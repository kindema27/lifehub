// Native bridge to the Android widget and to reminders whose buttons work without opening the app.
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export interface ReminderItem {
  id: number
  at: number // ms
  title: string
  body: string
  type: 'water' | 'deadline' | 'plain' | 'mobility' | 'meal'
  ref?: string
  ml?: number
  route?: string
}

export interface QuickAction {
  kind: 'water' | 'gym' | 'deadline' | 'mobility' | 'workout'
  at: number
  ml?: number
  sport?: string
  ref?: string
  /** workout notification: start / end a set, +15 s of rest */
  op?: 'start' | 'end' | 'rest'
  sessionId?: string
  setId?: string
  sec?: number
}

/** A set in the workout notification. */
export interface WorkoutStep {
  setId: string
  label: string // "Panca piana · serie 2 di 4 · 60 kg"
  restSec: number
  since?: number // ms, only for the running set
}

/** Fixed notification of the gym session (see Workout.java). */
export interface WorkoutState {
  sessionId: string
  title: string
  sessionStart: number
  running: WorkoutStep | null
  restUntil: number
  plan: WorkoutStep[]
  /** beeps and voice in the last seconds of the rest */
  cues?: boolean
}

export interface WidgetData {
  date: string
  water: { ml: number; goal: number; dose: number }
  gym: { week: number; target: number; today: boolean; live: boolean; sport: string }
  work: { when: string; title: string } | null
  deadline: { when: string; title: string; ref: string } | null
  /** open to-dos of today (and late), for the "Da fare" widget */
  todos?: { open: number; items: { title: string; when: string }[] } | null
  /** rows of the widget, following the hidden sections */
  show: { water: boolean; gym: boolean; work: boolean; deadline: boolean; weight: boolean; breathe: boolean }
}

interface LifeHubNative {
  setWidget(o: { data: WidgetData }): Promise<void>
  takeActions(): Promise<{ actions: QuickAction[] }>
  schedule(o: { group: 'water' | 'deadline' | 'plain' | 'mobility' | 'meals' | 'todos' | 'focus' | 'workday' | 'weekly'; items: ReminderItem[] }): Promise<void>
  /** fixed notification during a gym session; null removes it */
  setWorkout(o: { state: WorkoutState | null }): Promise<void>
  /** pattern: vibrate, pause, vibrate… in ms */
  vibrate(o: { pattern: number[] }): Promise<void>
  addListener(event: 'quickAction', fn: () => void): Promise<PluginListenerHandle>
}

export const LifeHub = registerPlugin<LifeHubNative>('LifeHub')
