import { parseSettings, type Settings } from '../shared/settings'
import type { SettingsAction } from '../shared/settings-bridge'

/** Rebuilds an action from untrusted input. Invalid settings fields keep their current value. */
export function parseSettingsAction(raw: unknown, current: Settings): SettingsAction | undefined {
  if (typeof raw !== 'object' || raw === null || !('type' in raw)) return undefined
  switch (raw.type) {
    case 'update':
      return 'settings' in raw
        ? { type: 'update', settings: parseSettings(raw.settings, current) }
        : undefined
    case 'pause':
    case 'startAtLogin':
      return 'on' in raw && typeof raw.on === 'boolean' ? { type: raw.type, on: raw.on } : undefined
    case 'resetPosition':
    case 'openCharacterFolder':
    case 'installUpdate':
      return { type: raw.type }
    default:
      return undefined
  }
}
