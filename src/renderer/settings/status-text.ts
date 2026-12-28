import type { SettingsState } from '../../shared/settings-bridge'

export function formatTime(time: number): string {
  return new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}

/** One line that says when the next reminder comes, or what it is waiting for. */
export function statusText(state: SettingsState): string {
  switch (state.hold) {
    case 'paused':
      return state.pausedUntil === undefined
        ? 'Paused'
        : `Paused until ${formatTime(state.pausedUntil)}`
    case 'outsideHours':
      return `Outside your working hours, quiet until ${formatTime(
        new Date(`2000-01-01T${state.settings.workingHours.start}`).getTime()
      )}`
    case 'fullscreen':
      return 'Quiet while a fullscreen app is open'
    case 'locked':
      return 'Quiet while the screen is locked'
    case undefined:
      return state.isDue
        ? 'Reminder due now'
        : `Next reminder at ${formatTime(state.nextReminderAt)}`
  }
}
