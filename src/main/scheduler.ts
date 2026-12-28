import type { Answer } from '../shared/companion-messages'
import type { Timing } from './timing'

/** Saved to disk, so the plan survives restarts and sleep. */
export interface Schedule {
  /** Wall-clock time of the next reminder, in epoch milliseconds. */
  dueAt: number
  kind: 'interval' | 'snooze'
}

export interface SchedulerDeps {
  now: () => number
  /** Runs `callback` once after `delayMs`. Returns a function that cancels it. */
  setTimer: (callback: () => void, delayMs: number) => () => void
  load: () => Schedule | undefined
  save: (schedule: Schedule) => void
  showReminder: () => void
  dismissReminder: () => void
}

/** Timers stop during sleep, so never trust one for longer than this. */
export const MAX_TIMER_MS = 30_000

export class ReminderScheduler {
  readonly #timing: Timing
  readonly #deps: SchedulerDeps
  #schedule: Schedule
  /** When the visible reminder appeared, or undefined if none is showing. */
  #askedAt: number | undefined
  #lastCheckAt: number
  #away = false
  #cancelTimer: () => void = () => undefined

  constructor(timing: Timing, deps: SchedulerDeps) {
    this.#timing = timing
    this.#deps = deps
    this.#lastCheckAt = deps.now()
    this.#schedule = deps.load() ?? this.#plan('interval')
  }

  start(): void {
    this.check()
  }

  /** Compares the plan with the clock. Safe to call at any time, such as after waking up. */
  check(): void {
    const now = this.#deps.now()
    this.#followClockSetBack(now)

    if (this.#askedAt !== undefined) {
      if (now - this.#askedAt >= this.#timing.answerWithinMs) this.answer('later')
    } else if (this.#schedule.dueAt - now > this.#waitFor(this.#schedule.kind)) {
      // Further away than any wait we would plan, so the clock was set back
      // while the app was closed, or the wait is now shorter.
      this.#schedule = this.#plan(this.#schedule.kind)
    } else if (this.#schedule.dueAt <= now && !this.#away) {
      this.#ask()
    }
    this.#armTimer()
  }

  remindNow(): void {
    if (this.#askedAt !== undefined) return
    this.#ask()
    this.#armTimer()
  }

  /** Ignored unless a reminder is showing, so a double click counts once. */
  answer(answer: Answer): void {
    if (this.#askedAt === undefined) return
    this.#askedAt = undefined
    this.#schedule = this.#plan(answer === 'drank' ? 'interval' : 'snooze')
    this.#deps.dismissReminder()
    this.#armTimer()
  }

  /** While the screen is locked, a due reminder waits until the user is back. */
  setAway(away: boolean): void {
    this.#away = away
    this.check()
  }

  #ask(): void {
    this.#askedAt = this.#deps.now()
    this.#deps.showReminder()
  }

  #waitFor(kind: Schedule['kind']): number {
    return kind === 'interval' ? this.#timing.intervalMs : this.#timing.snoozeMs
  }

  #plan(kind: Schedule['kind']): Schedule {
    const schedule = { kind, dueAt: this.#deps.now() + this.#waitFor(kind) }
    this.#deps.save(schedule)
    return schedule
  }

  /** If the clock moved backwards while running, move our timestamps with it. */
  #followClockSetBack(now: number): void {
    const setBackBy = this.#lastCheckAt - now
    this.#lastCheckAt = now
    if (setBackBy <= 0) return
    this.#schedule = { ...this.#schedule, dueAt: this.#schedule.dueAt - setBackBy }
    this.#deps.save(this.#schedule)
    if (this.#askedAt !== undefined) this.#askedAt -= setBackBy
  }

  #armTimer(): void {
    this.#cancelTimer()
    const now = this.#deps.now()
    const wakeAt =
      this.#askedAt === undefined
        ? this.#schedule.dueAt
        : this.#askedAt + this.#timing.answerWithinMs
    // Already due means we are waiting for the screen to unlock.
    const delay = wakeAt > now ? Math.min(wakeAt - now, MAX_TIMER_MS) : MAX_TIMER_MS
    this.#cancelTimer = this.#deps.setTimer(() => {
      this.check()
    }, delay)
  }
}
