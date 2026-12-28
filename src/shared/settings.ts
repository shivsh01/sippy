export const INTERVALS_MIN = [30, 45, 60, 90] as const
export type IntervalMin = (typeof INTERVALS_MIN)[number]

export const MAX_DAILY_GOAL = 20

export interface WorkingHours {
  enabled: boolean
  /** "HH:MM", 24-hour. An end before the start means the range runs past midnight. */
  start: string
  end: string
}

export interface Settings {
  intervalMin: IntervalMin
  workingHours: WorkingHours
  /** Sips per day. */
  dailyGoal: number
  sound: boolean
  reducedAnimation: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  intervalMin: 45,
  workingHours: { enabled: false, start: '09:00', end: '18:00' },
  dailyGoal: 8,
  sound: false,
  reducedAnimation: false
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/

function field(raw: unknown, name: string): unknown {
  return typeof raw === 'object' && raw !== null
    ? (raw as Record<string, unknown>)[name]
    : undefined
}

/** Reads settings from untrusted input. Any field that is not valid comes from `fallback`. */
export function parseSettings(raw: unknown, fallback: Settings = DEFAULT_SETTINGS): Settings {
  const flag = (value: unknown, otherwise: boolean) =>
    typeof value === 'boolean' ? value : otherwise
  const time = (value: unknown, otherwise: string) =>
    typeof value === 'string' && TIME.test(value) ? value : otherwise

  const hours = field(raw, 'workingHours')
  const goal = field(raw, 'dailyGoal')
  const goalIsValid =
    typeof goal === 'number' && Number.isInteger(goal) && goal >= 1 && goal <= MAX_DAILY_GOAL
  return {
    intervalMin:
      INTERVALS_MIN.find((minutes) => minutes === field(raw, 'intervalMin')) ??
      fallback.intervalMin,
    workingHours: {
      enabled: flag(field(hours, 'enabled'), fallback.workingHours.enabled),
      start: time(field(hours, 'start'), fallback.workingHours.start),
      end: time(field(hours, 'end'), fallback.workingHours.end)
    },
    dailyGoal: goalIsValid ? goal : fallback.dailyGoal,
    sound: flag(field(raw, 'sound'), fallback.sound),
    reducedAnimation: flag(field(raw, 'reducedAnimation'), fallback.reducedAnimation)
  }
}
