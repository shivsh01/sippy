import type { SipStats } from '../shared/settings-bridge'

interface DayEntry {
  count: number
  /** The goal on that day, so changing it later does not rewrite old streaks. */
  goal: number
}

/** Sips per local day, keyed "YYYY-MM-DD". */
export type SipLog = Readonly<Record<string, DayEntry>>

export function dayKey(time: number): string {
  const date = new Date(time)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function daysBefore(day: string, count: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number)
  // Noon, so that a daylight-saving change cannot land on the wrong day.
  return dayKey(new Date(year, month - 1, date - count, 12).getTime())
}

export function parseSipLog(raw: unknown): SipLog {
  if (typeof raw !== 'object' || raw === null) return {}
  const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) >= 0
  const log: Record<string, DayEntry> = {}
  for (const [day, entry] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || typeof entry !== 'object' || entry === null) continue
    const { count, goal } = entry as Record<string, unknown>
    if (isCount(count) && isCount(goal) && goal > 0) log[day] = { count, goal }
  }
  return log
}

export function addSip(log: SipLog, now: number, goal: number): SipLog {
  const today = dayKey(now)
  return { ...log, [today]: { count: (log[today]?.count ?? 0) + 1, goal } }
}

/** A new goal applies to today, but not to earlier days. */
export function changeGoal(log: SipLog, now: number, goal: number): SipLog {
  const today = dayKey(now)
  const entry = log[today]
  return entry ? { ...log, [today]: { ...entry, goal } } : log
}

export function summarise(log: SipLog, now: number, goal: number): SipStats {
  const today = dayKey(now)
  const reached = (day: string) => {
    const entry = log[day]
    return entry !== undefined && entry.count >= entry.goal
  }
  const streakEndingOn = (day: string) => {
    let length = 0
    while (reached(daysBefore(day, length))) length += 1
    return length
  }
  return {
    week: [6, 5, 4, 3, 2, 1, 0].map((ago) => {
      const day = daysBefore(today, ago)
      return { day, count: log[day]?.count ?? 0, goal: log[day]?.goal ?? goal }
    }),
    // Today is still open, so an unfinished day does not break the streak yet.
    streak: streakEndingOn(reached(today) ? today : daysBefore(today, 1)),
    bestStreak: Math.max(0, ...Object.keys(log).map(streakEndingOn))
  }
}
