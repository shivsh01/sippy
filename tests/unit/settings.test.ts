import { expect, test } from 'vitest'
import { holdReason, isWithinHours, PAUSE_MS, type Surroundings } from '../../src/main/quiet'
import { parseSettingsAction } from '../../src/main/settings-action'
import { DEFAULT_SETTINGS, parseSettings, type Settings } from '../../src/shared/settings'

const at = (hour: number, minute = 0) => new Date(2027, 0, 5, hour, minute).getTime()
const hours = (start: string, end: string) => ({ enabled: true, start, end })

test('no saved settings means the defaults', () => {
  for (const raw of [undefined, null, 'x', 5, []]) {
    expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS)
  }
})

test('keeps valid settings', () => {
  const settings: Settings = {
    intervalMin: 90,
    workingHours: { enabled: true, start: '22:00', end: '06:30' },
    dailyGoal: 12,
    message: 'पानी पी लो! 💧',
    sound: true,
    reducedAnimation: true
  }
  expect(parseSettings(settings)).toEqual(settings)
})

test('replaces only the fields that are not valid', () => {
  const parsed = parseSettings({
    intervalMin: 1,
    workingHours: { enabled: true, start: '24:00', end: '7:5' },
    dailyGoal: 2.5,
    sound: true,
    reducedAnimation: 'no'
  })
  expect(parsed).toEqual({
    ...DEFAULT_SETTINGS,
    workingHours: { ...DEFAULT_SETTINGS.workingHours, enabled: true },
    sound: true
  })
})

test.each([0, -1, 21, NaN, '8'])('rejects the goal %o', (dailyGoal) => {
  expect(parseSettings({ dailyGoal }).dailyGoal).toBe(8)
})

test('trims the message, and rejects one that is too long or not text', () => {
  const current: Settings = { ...DEFAULT_SETTINGS, message: 'Drink up' }
  const message = (raw: unknown) => parseSettings({ message: raw }, current).message
  expect(message('  Water, please ')).toBe('Water, please')
  expect(message('   ')).toBe('')
  expect(message('x'.repeat(80))).toHaveLength(80)
  for (const bad of ['x'.repeat(81), 5, null, undefined]) expect(message(bad)).toBe('Drink up')
})

test.each([
  ['09:00', '18:00', at(8, 59), false],
  ['09:00', '18:00', at(9), true],
  ['09:00', '18:00', at(17, 59), true],
  ['09:00', '18:00', at(18), false],
  // Past midnight.
  ['22:00', '06:00', at(21, 59), false],
  ['22:00', '06:00', at(22), true],
  ['22:00', '06:00', at(23, 59), true],
  ['22:00', '06:00', at(0), true],
  ['22:00', '06:00', at(5, 59), true],
  ['22:00', '06:00', at(6), false],
  ['22:00', '06:00', at(12), false],
  // Up to midnight, and all day.
  ['18:00', '00:00', at(23, 59), true],
  ['18:00', '00:00', at(0), false],
  ['09:00', '09:00', at(3), true]
])('hours %s to %s at %i', (start, end, now, expected) => {
  expect(isWithinHours(hours(start, end), now)).toBe(expected)
})

test('working hours do nothing when turned off', () => {
  expect(isWithinHours({ enabled: false, start: '09:00', end: '18:00' }, at(3))).toBe(true)
})

const calm: Surroundings = {
  now: at(12),
  pausedUntil: 0,
  locked: false,
  workingHours: hours('09:00', '18:00'),
  isFullscreen: () => false
}

test('gives the reason a reminder is held', () => {
  expect(holdReason(calm)).toBeUndefined()
  expect(holdReason({ ...calm, pausedUntil: at(12, 30) })).toBe('paused')
  expect(holdReason({ ...calm, locked: true })).toBe('locked')
  expect(holdReason({ ...calm, now: at(20) })).toBe('outsideHours')
  expect(holdReason({ ...calm, isFullscreen: () => true })).toBe('fullscreen')
})

test('a pause ends on time, and also when the clock was set back', () => {
  expect(holdReason({ ...calm, pausedUntil: at(12) })).toBeUndefined()
  expect(holdReason({ ...calm, pausedUntil: at(12) + PAUSE_MS })).toBe('paused')
  expect(holdReason({ ...calm, pausedUntil: at(12) + PAUSE_MS + 1 })).toBeUndefined()
})

test('accepts only known actions from the settings page', () => {
  const parse = (raw: unknown) => parseSettingsAction(raw, DEFAULT_SETTINGS)
  expect(parse({ type: 'pause', on: true })).toEqual({ type: 'pause', on: true })
  expect(parse({ type: 'startAtLogin', on: false })).toEqual({ type: 'startAtLogin', on: false })
  for (const type of ['resetPosition', 'openCharacterFolder', 'installUpdate']) {
    expect(parse({ type, extra: 1 })).toEqual({ type })
  }
  for (const bad of [null, 'pause', {}, { type: 'pause' }, { type: 'update' }, { type: 'quit' }]) {
    expect(parse(bad)).toBeUndefined()
  }
})

test('an update with a bad field keeps the current value', () => {
  const current: Settings = { ...DEFAULT_SETTINGS, dailyGoal: 5 }
  const action = parseSettingsAction({ type: 'update', settings: { dailyGoal: 99 } }, current)
  expect(action).toEqual({ type: 'update', settings: current })
})
