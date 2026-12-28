import type { WorkingHours } from '../shared/settings'
import type { HoldReason } from '../shared/settings-bridge'

export const PAUSE_MS = 60 * 60 * 1000

function minutes(time: string): number {
  const [hour = 0, minute = 0] = time.split(':').map(Number)
  return hour * 60 + minute
}

export function isWithinHours(hours: WorkingHours, now: number): boolean {
  if (!hours.enabled) return true
  const date = new Date(now)
  const current = date.getHours() * 60 + date.getMinutes()
  const start = minutes(hours.start)
  const end = minutes(hours.end)
  if (start === end) return true
  return start < end ? current >= start && current < end : current >= start || current < end
}

/** A pause further away than an hour means the clock was set back, so it no longer counts. */
export function activePause(pausedUntil: number, now: number): number | undefined {
  return pausedUntil > now && pausedUntil - now <= PAUSE_MS ? pausedUntil : undefined
}

export interface Surroundings {
  now: number
  pausedUntil: number
  locked: boolean
  workingHours: WorkingHours
  isFullscreen: () => boolean
}

/** The reason to hold back a reminder right now, if there is one. */
export function holdReason(around: Surroundings): HoldReason | undefined {
  if (activePause(around.pausedUntil, around.now) !== undefined) return 'paused'
  if (around.locked) return 'locked'
  if (!isWithinHours(around.workingHours, around.now)) return 'outsideHours'
  return around.isFullscreen() ? 'fullscreen' : undefined
}
