import { afterEach, expect, test } from 'vitest'
import {
  addSip,
  changeGoal,
  dayKey,
  parseSipLog,
  summarise,
  type SipLog
} from '../../src/main/sip-log'

const GOAL = 3
const day = (date: number, hour = 12, minute = 0) => new Date(2027, 0, date, hour, minute).getTime()

/** A log with the given number of sips on each January day. */
function log(counts: Record<number, number>, goal = GOAL): SipLog {
  return Object.fromEntries(
    Object.entries(counts).map(([date, count]) => [dayKey(day(Number(date))), { count, goal }])
  )
}

const originalZone = process.env['TZ']
afterEach(() => {
  if (originalZone === undefined) delete process.env['TZ']
  else process.env['TZ'] = originalZone
})

test('counts sips per local day, with a new day at midnight', () => {
  let sips: SipLog = {}
  sips = addSip(sips, day(4, 23, 59), GOAL)
  sips = addSip(sips, day(5, 0, 0), GOAL)
  sips = addSip(sips, day(5, 9), GOAL)
  expect(sips).toEqual(log({ 4: 1, 5: 2 }))
})

test('the week runs from six days ago to today and fills in empty days', () => {
  const { week } = summarise(log({ 1: 9, 4: 2, 10: 1 }), day(10), GOAL)
  expect(week.map((entry) => entry.day)).toEqual([
    '2027-01-04',
    '2027-01-05',
    '2027-01-06',
    '2027-01-07',
    '2027-01-08',
    '2027-01-09',
    '2027-01-10'
  ])
  expect(week.map((entry) => entry.count)).toEqual([2, 0, 0, 0, 0, 0, 1])
})

test('the week crosses a new year', () => {
  expect(summarise({}, day(2), GOAL).week[0]?.day).toBe('2026-12-27')
})

test('an unfinished today does not break the streak', () => {
  expect(summarise(log({ 7: 3, 8: 4, 9: 3, 10: 1 }), day(10), GOAL).streak).toBe(3)
})

test('reaching the goal today extends the streak', () => {
  expect(summarise(log({ 8: 3, 9: 3, 10: 3 }), day(10), GOAL).streak).toBe(3)
})

test('a missed day ends the streak but not the best streak', () => {
  const stats = summarise(log({ 1: 3, 2: 3, 3: 3, 4: 3, 5: 2, 9: 3 }), day(10), GOAL)
  expect(stats).toMatchObject({ streak: 1, bestStreak: 4 })
})

test('no sips means no streak', () => {
  expect(summarise({}, day(10), GOAL)).toMatchObject({ streak: 0, bestStreak: 0 })
})

test('a new goal changes today but not earlier days', () => {
  const sips = changeGoal(log({ 8: 3, 9: 3, 10: 3 }), day(10), 10)
  expect(summarise(sips, day(10), 10).streak).toBe(2)
  expect(summarise(sips, day(10), 10).week.at(-1)).toMatchObject({ count: 3, goal: 10 })
})

test.each(['America/New_York', 'Europe/Berlin', 'Asia/Kolkata', 'Pacific/Auckland'])(
  'streaks survive daylight-saving changes in %s',
  (zone) => {
    process.env['TZ'] = zone
    let sips: SipLog = {}
    for (let date = 0; date < 365; date += 1) {
      sips = addSip(sips, new Date(2027, 0, 1 + date, 8).getTime(), 1)
    }
    const lastDay = new Date(2027, 0, 365, 23, 30).getTime()
    expect(summarise(sips, lastDay, 1)).toMatchObject({ streak: 365, bestStreak: 365 })
  }
)

test('drops damaged entries when reading the log', () => {
  const good = { count: 2, goal: 8 }
  expect(
    parseSipLog({
      '2027-01-05': good,
      '2027-01-06': { count: -1, goal: 8 },
      '2027-01-07': { count: 1, goal: 0 },
      '2027-01-08': 'x',
      yesterday: good
    })
  ).toEqual({ '2027-01-05': good })
  expect(parseSipLog(null)).toEqual({})
})
