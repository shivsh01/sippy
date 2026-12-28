import { expect, test, vi } from 'vitest'
import { MAX_TIMER_MS, ReminderScheduler, type Schedule } from '../../src/main/scheduler'
import { createTiming, type Timing } from '../../src/main/timing'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DEFAULT_TIMING = createTiming(45, [])
const START = Date.UTC(2027, 0, 4, 9, 0, 0)

/** A fake computer: `wall` is the clock people see, `uptime` drives timers. */
function setup(options: { saved?: Schedule; timing?: Partial<Timing>; wall?: number } = {}) {
  let wall = options.wall ?? START
  let uptime = 0
  let timer: { at: number; callback: () => void } | undefined
  const disk = { schedule: options.saved }
  const delays: number[] = []
  const show = vi.fn()
  const dismiss = vi.fn()
  const world = { held: false }

  const launch = () => {
    timer = undefined
    const scheduler = new ReminderScheduler(
      { ...DEFAULT_TIMING, ...options.timing },
      {
        now: () => wall,
        setTimer: (callback, delayMs) => {
          delays.push(delayMs)
          const own = { at: uptime + delayMs, callback }
          timer = own
          return () => {
            if (timer === own) timer = undefined
          }
        },
        load: () => disk.schedule,
        save: (schedule) => {
          disk.schedule = schedule
        },
        isHeld: () => world.held,
        showReminder: show,
        dismissReminder: dismiss,
        onChecked: () => undefined
      }
    )
    scheduler.start()
    return scheduler
  }

  return {
    launch,
    show,
    dismiss,
    disk,
    world,
    delays,
    dueIn: () => (disk.schedule?.dueAt ?? NaN) - wall,
    /** Time passes normally and timers fire. */
    pass(ms: number) {
      const end = uptime + ms
      while (timer && timer.at <= end) {
        const { at, callback } = timer
        wall += at - uptime
        uptime = at
        timer = undefined
        callback()
      }
      wall += end - uptime
      uptime = end
    },
    /** The wall clock moves but timers do not: sleep, app closed, or a clock change. */
    jump(ms: number) {
      wall += ms
    }
  }
}

test('the first reminder comes after 45 minutes, not before', () => {
  const pc = setup()
  pc.launch()
  pc.pass(45 * MINUTE - 1)
  expect(pc.show).not.toHaveBeenCalled()
  pc.pass(1)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('never sleeps on one long timer', () => {
  const pc = setup()
  pc.launch()
  pc.pass(3 * HOUR)
  expect(Math.max(...pc.delays)).toBeLessThanOrEqual(MAX_TIMER_MS)
  expect(Math.min(...pc.delays)).toBeGreaterThan(0)
})

test('"Drank it" plans the next reminder a full interval later', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(45 * MINUTE)
  scheduler.answer('drank')
  expect(pc.dismiss).toHaveBeenCalledOnce()
  expect(pc.disk.schedule).toMatchObject({ kind: 'interval' })
  expect(pc.dueIn()).toBe(45 * MINUTE)
  pc.pass(45 * MINUTE)
  expect(pc.show).toHaveBeenCalledTimes(2)
})

test('"Later" comes back after 10 minutes', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(45 * MINUTE)
  scheduler.answer('later')
  pc.pass(10 * MINUTE - 1)
  expect(pc.show).toHaveBeenCalledOnce()
  pc.pass(1)
  expect(pc.show).toHaveBeenCalledTimes(2)
})

test('an unanswered reminder leaves after 60 seconds and counts as "Later"', () => {
  const pc = setup()
  pc.launch()
  pc.pass(45 * MINUTE)
  pc.pass(60 * SECOND - 1)
  expect(pc.dismiss).not.toHaveBeenCalled()
  pc.pass(1)
  expect(pc.dismiss).toHaveBeenCalledOnce()
  expect(pc.disk.schedule?.kind).toBe('snooze')
  expect(pc.dueIn()).toBe(10 * MINUTE)
})

test('a second click on an answer is ignored', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(45 * MINUTE)
  scheduler.answer('drank')
  scheduler.answer('later')
  expect(pc.dismiss).toHaveBeenCalledOnce()
  expect(pc.disk.schedule?.kind).toBe('interval')
})

test('"Remind me now" shows one at once and never stacks', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(5 * MINUTE)
  scheduler.remindNow()
  scheduler.remindNow()
  expect(pc.show).toHaveBeenCalledOnce()
  scheduler.answer('drank')
  expect(pc.dueIn()).toBe(45 * MINUTE)
})

test('after a long sleep there is one reminder, not a backlog', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(10 * MINUTE)
  pc.jump(9 * HOUR)
  scheduler.check() // the "resume" event
  expect(pc.show).toHaveBeenCalledOnce()
  scheduler.answer('drank')
  pc.pass(45 * MINUTE - 1)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('a short sleep keeps the original plan', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(10 * MINUTE)
  pc.jump(20 * MINUTE)
  scheduler.check()
  expect(pc.show).not.toHaveBeenCalled()
  pc.pass(15 * MINUTE)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('notices a missed wake-up within 30 seconds even without a resume event', () => {
  const pc = setup()
  pc.launch()
  pc.jump(9 * HOUR)
  pc.pass(MAX_TIMER_MS)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('sleeping while a reminder is showing counts as "Later"', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(45 * MINUTE)
  pc.jump(2 * HOUR)
  scheduler.check()
  expect(pc.dismiss).toHaveBeenCalledOnce()
  expect(pc.show).toHaveBeenCalledOnce()
  expect(pc.dueIn()).toBe(10 * MINUTE)
})

test('a held reminder shows once, within 30 seconds of the hold ending', () => {
  const pc = setup()
  pc.launch()
  pc.world.held = true
  pc.pass(3 * HOUR)
  expect(pc.show).not.toHaveBeenCalled()
  pc.world.held = false
  pc.pass(MAX_TIMER_MS)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('"Remind me now" works even while reminders are held', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.world.held = true
  scheduler.remindNow()
  expect(pc.show).toHaveBeenCalledOnce()
})

test('passes the answer on, so the character can react to it', () => {
  const pc = setup()
  const scheduler = pc.launch()
  scheduler.remindNow()
  scheduler.answer('drank')
  expect(pc.dismiss).toHaveBeenLastCalledWith('drank')
  scheduler.remindNow()
  pc.pass(60 * SECOND)
  expect(pc.dismiss).toHaveBeenLastCalledWith('later')
})

test('answering reports whether it counted', () => {
  const pc = setup()
  const scheduler = pc.launch()
  expect(scheduler.answer('drank')).toBe(false)
  scheduler.remindNow()
  expect(scheduler.answer('drank')).toBe(true)
  expect(scheduler.answer('drank')).toBe(false)
})

test('a new interval counts from the moment it is chosen', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(40 * MINUTE)
  scheduler.setTiming(createTiming(30, []))
  expect(pc.show).not.toHaveBeenCalled()
  expect(pc.dueIn()).toBe(30 * MINUTE)
})

test('changing other settings leaves the plan alone', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.pass(40 * MINUTE)
  scheduler.setTiming(createTiming(45, []))
  expect(pc.dueIn()).toBe(5 * MINUTE)
})

test('a new interval does not cut a snooze short', () => {
  const pc = setup()
  const scheduler = pc.launch()
  scheduler.remindNow()
  scheduler.answer('later')
  scheduler.setTiming(createTiming(90, []))
  expect(pc.dueIn()).toBe(10 * MINUTE)
})

test('a restart keeps the remaining wait', () => {
  const pc = setup()
  pc.launch()
  pc.pass(30 * MINUTE)
  pc.launch()
  pc.pass(15 * MINUTE - 1)
  expect(pc.show).not.toHaveBeenCalled()
  pc.pass(1)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('starting the app after a reminder was missed shows one', () => {
  const pc = setup({ saved: { kind: 'interval', dueAt: START - 12 * HOUR } })
  pc.launch()
  expect(pc.show).toHaveBeenCalledOnce()
})

test('quitting during a reminder does not lose it', () => {
  const pc = setup()
  pc.launch()
  pc.pass(45 * MINUTE)
  pc.launch()
  expect(pc.show).toHaveBeenCalledTimes(2)
})

test('setting the clock back while running does not delay the reminder', () => {
  const pc = setup()
  pc.launch()
  pc.pass(35 * MINUTE)
  pc.jump(-3 * HOUR)
  // The change is noticed at the next check, so allow for one timer.
  pc.pass(10 * MINUTE + MAX_TIMER_MS)
  expect(pc.show).toHaveBeenCalledOnce()
})

test('setting the clock back during a reminder still lets it time out', () => {
  const pc = setup()
  pc.launch()
  pc.pass(45 * MINUTE)
  pc.jump(-3 * HOUR)
  pc.pass(60 * SECOND + MAX_TIMER_MS)
  expect(pc.dismiss).toHaveBeenCalledOnce()
})

test('setting the clock back while the app is closed waits one interval at most', () => {
  const pc = setup({ saved: { kind: 'interval', dueAt: START + 26 * HOUR } })
  pc.launch()
  expect(pc.dueIn()).toBe(45 * MINUTE)
})

test('a saved snooze is limited to the snooze length', () => {
  const pc = setup({ saved: { kind: 'snooze', dueAt: START + 26 * HOUR } })
  pc.launch()
  expect(pc.dueIn()).toBe(10 * MINUTE)
})

test('setting the clock forward shows one reminder', () => {
  const pc = setup()
  const scheduler = pc.launch()
  pc.jump(24 * HOUR)
  pc.pass(MAX_TIMER_MS)
  expect(pc.show).toHaveBeenCalledOnce()
  scheduler.answer('drank')
  expect(pc.dueIn()).toBe(45 * MINUTE)
})

test('a shorter interval applies to a plan saved with a longer one', () => {
  const pc = setup({
    saved: { kind: 'interval', dueAt: START + 40 * MINUTE },
    timing: { intervalMs: 20 * SECOND }
  })
  pc.launch()
  expect(pc.dueIn()).toBe(20 * SECOND)
})
