import { expect, test } from 'vitest'
import { companionBounds } from '../../src/main/companion-bounds'
import { parseSchedule } from '../../src/main/schedule-store'
import { DEFAULT_TIMING, timingFromArgs } from '../../src/main/timing'
import { nextPhase } from '../../src/renderer/companion/phase'
import { parseCompanionMessage } from '../../src/shared/companion-messages'

test.each([
  { type: 'ready' },
  { type: 'finished' },
  { type: 'answer', answer: 'drank' },
  { type: 'answer', answer: 'later' },
  { type: 'pointer', overSolid: true }
])('accepts the message %o', (message) => {
  expect(parseCompanionMessage(message)).toEqual(message)
})

test.each([
  undefined,
  null,
  'ready',
  [],
  {},
  { type: 'quit' },
  { type: 'answer' },
  { type: 'answer', answer: 'never' },
  { type: 'pointer', overSolid: 'yes' }
])('rejects the message %o', (message) => {
  expect(parseCompanionMessage(message)).toBeUndefined()
})

test('drops unexpected fields from a message', () => {
  expect(parseCompanionMessage({ type: 'ready', extra: 1 })).toEqual({ type: 'ready' })
})

test('reads a saved schedule and rejects a damaged one', () => {
  expect(parseSchedule({ dueAt: 5, kind: 'snooze' })).toEqual({ dueAt: 5, kind: 'snooze' })
  for (const bad of [undefined, null, 'x', {}, { dueAt: '5', kind: 'snooze' }]) {
    expect(parseSchedule(bad)).toBeUndefined()
  }
  expect(parseSchedule({ dueAt: NaN, kind: 'snooze' })).toBeUndefined()
  expect(parseSchedule({ dueAt: 5, kind: 'other' })).toBeUndefined()
})

test('uses 45 and 10 minutes unless a testing switch says otherwise', () => {
  expect(timingFromArgs(['app'])).toEqual(DEFAULT_TIMING)
  expect(timingFromArgs(['app', '--interval-seconds=20', '--snooze-seconds=5'])).toMatchObject({
    intervalMs: 20_000,
    snoozeMs: 5_000
  })
})

test.each(['0', '-5', 'abc', '', 'Infinity'])('ignores the interval "%s"', (value) => {
  expect(timingFromArgs([`--interval-seconds=${value}`])).toEqual(DEFAULT_TIMING)
})

test('sits in the bottom-right corner of the work area', () => {
  const workArea = { x: 100, y: 50, width: 1920, height: 1040 }
  const bounds = companionBounds(workArea)
  expect(bounds.x + bounds.width).toBe(2020)
  expect(bounds.y + bounds.height).toBe(1090)
})

test('walks in, talks, idles, walks out and is gone', () => {
  expect(nextPhase('offstage', 'enter')).toBe('walkIn')
  expect(nextPhase('walkIn', 'actEnded')).toBe('talk')
  expect(nextPhase('talk', 'actEnded')).toBe('idle')
  expect(nextPhase('talk', 'leave')).toBe('walkOut')
  expect(nextPhase('idle', 'leave')).toBe('walkOut')
  expect(nextPhase('walkOut', 'actEnded')).toBe('gone')
})

test('ignores events that do not fit the phase', () => {
  expect(nextPhase('talk', 'enter')).toBe('talk')
  expect(nextPhase('idle', 'actEnded')).toBe('idle')
  expect(nextPhase('gone', 'leave')).toBe('gone')
})
