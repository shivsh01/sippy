import type { Settings } from './settings'

/** Why a due reminder is waiting. */
export type HoldReason = 'paused' | 'locked' | 'outsideHours' | 'fullscreen'

export interface DaySummary {
  /** "YYYY-MM-DD" in local time. */
  day: string
  count: number
  goal: number
}

export interface SipStats {
  /** The last seven days, oldest first. The last one is today. */
  week: DaySummary[]
  /** Days in a row that reached the goal. Today counts once it does. */
  streak: number
  bestStreak: number
}

/** Everything the settings page shows. */
export interface SettingsState {
  settings: Settings
  stats: SipStats
  /** Undefined where the system does not support it, such as during development. */
  startAtLogin: boolean | undefined
  nextReminderAt: number
  isDue: boolean
  hold: HoldReason | undefined
  pausedUntil: number | undefined
  /** The user dragged the character away from its default corner. */
  moved: boolean
  /** Why the drawn character is used instead of video clips. */
  characterProblem: string | undefined
  version: string
  /** A downloaded update that is waiting for a restart. */
  updateVersion: string | undefined
}

export type SettingsAction =
  | { type: 'update'; settings: Settings }
  | { type: 'pause'; on: boolean }
  | { type: 'startAtLogin'; on: boolean }
  | { type: 'resetPosition' }
  | { type: 'openCharacterFolder' }
  | { type: 'installUpdate' }

/** Exposed to the settings page as `window.settingsApi`. */
export interface SettingsBridge {
  readonly appName: string
  getState: () => Promise<SettingsState>
  send: (action: SettingsAction) => void
  /** Returns a function that stops listening. */
  onState: (listener: (state: SettingsState) => void) => () => void
}

export const SETTINGS_GET_CHANNEL = 'settings:get'
export const SETTINGS_ACTION_CHANNEL = 'settings:action'
export const SETTINGS_STATE_CHANNEL = 'settings:state'
