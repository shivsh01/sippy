import { expect, test } from 'vitest'
import { parseSchedule } from '../../src/main/store'
import { createTiming } from '../../src/main/timing'
import { nextPhase } from '../../src/renderer/companion/phase'
import { parseCompanionMessage } from '../../src/shared/companion-messages'

test.each([
  { type: 'ready' },
  { type: 'finished' },
  { type: 'answer', answer: 'drank' },
  { type: 'answer', answer: 'later' },
  { type: 'pointer', overSolid: true },
  { type: 'drag', active: false }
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
  { type: 'pointer', overSolid: 'yes' },
  { type: 'drag' }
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

test('uses the chosen interval and a 10-minute snooze', () => {
  expect(createTiming(30, ['app'])).toEqual({
    intervalMs: 30 * 60_000,
    snoozeMs: 10 * 60_000,
    answerWithinMs: 60_000
  })
})

test('testing switches win over the settings', () => {
  expect(createTiming(45, ['app', '--interval-seconds=20', '--snooze-seconds=5'])).toMatchObject({
    intervalMs: 20_000,
    snoozeMs: 5_000
  })
})

test.each(['0', '-5', 'abc', '', 'Infinity'])('ignores the interval "%s"', (value) => {
  expect(createTiming(45, [`--interval-seconds=${value}`])).toEqual(createTiming(45, []))
})

test('walks in, waves, talks, idles, walks out and is gone', () => {
  expect(nextPhase('offstage', 'enter')).toBe('walkIn')
  expect(nextPhase('walkIn', 'actEnded')).toBe('wave')
  expect(nextPhase('wave', 'actEnded')).toBe('talk')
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

test('celebrates before walking out', () => {
  expect(nextPhase('idle', 'celebrate')).toBe('celebrate')
  expect(nextPhase('celebrate', 'actEnded')).toBe('walkOut')
})
