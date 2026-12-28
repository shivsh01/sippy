export interface Timing {
  /** Wait after "Drank it". */
  intervalMs: number
  /** Wait after "Later". */
  snoozeMs: number
  /** An unanswered reminder counts as "Later" after this long. */
  answerWithinMs: number
}

const SECOND = 1000
const MINUTE = 60 * SECOND

export const DEFAULT_TIMING: Timing = {
  intervalMs: 45 * MINUTE,
  snoozeMs: 10 * MINUTE,
  answerWithinMs: 60 * SECOND
}

/** Reads the testing switches `--interval-seconds=20` and `--snooze-seconds=10`. */
export function timingFromArgs(args: readonly string[]): Timing {
  const read = (name: string, fallback: number): number => {
    const prefix = `--${name}=`
    const seconds = Number(args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length))
    return Number.isFinite(seconds) && seconds > 0 ? seconds * SECOND : fallback
  }
  return {
    ...DEFAULT_TIMING,
    intervalMs: read('interval-seconds', DEFAULT_TIMING.intervalMs),
    snoozeMs: read('snooze-seconds', DEFAULT_TIMING.snoozeMs)
  }
}
