import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Updates, type UpdateSource } from '../../src/main/updates'

const HOUR = 60 * 60 * 1000

vi.mock('electron-updater', () => ({ default: {} }))

function setup() {
  const listeners = new Map<string, (value: unknown) => void>()
  const source = {
    checkForUpdates: vi.fn(() => Promise.resolve()),
    quitAndInstall: vi.fn(),
    on: vi.fn((event: string, listener: (value: unknown) => void) => listeners.set(event, listener))
  }
  const onReady = vi.fn()
  const updates = new Updates(source as unknown as UpdateSource, onReady)
  updates.start()
  const emit = (event: string, value: unknown) => listeners.get(event)?.(value)
  return { source, onReady, updates, emit }
}

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('checks a minute after the start, then every six hours', () => {
  const { source } = setup()
  expect(source.checkForUpdates).not.toHaveBeenCalled()
  vi.advanceTimersByTime(60 * 1000)
  expect(source.checkForUpdates).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(12 * HOUR)
  expect(source.checkForUpdates).toHaveBeenCalledTimes(3)
})

test('announces a downloaded update once, and stops checking', () => {
  const { source, onReady, updates, emit } = setup()
  emit('update-downloaded', { version: '1.2.3' })
  expect(onReady).toHaveBeenCalledOnce()
  expect(updates.readyVersion).toBe('1.2.3')
  vi.advanceTimersByTime(24 * HOUR)
  expect(source.checkForUpdates).not.toHaveBeenCalled()
})

test('installs only when an update is ready', () => {
  const { source, updates, emit } = setup()
  updates.installNow()
  expect(source.quitAndInstall).not.toHaveBeenCalled()
  emit('update-downloaded', { version: '1.2.3' })
  updates.installNow()
  expect(source.quitAndInstall).toHaveBeenCalledExactlyOnceWith(true, true)
})

test('being offline does not stop later checks', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  const { source, emit, updates } = setup()
  source.checkForUpdates.mockRejectedValueOnce(new Error('offline'))
  await vi.advanceTimersByTimeAsync(60 * 1000)
  emit('error', new Error('offline'))
  expect(warn).toHaveBeenCalledOnce()
  expect(updates.readyVersion).toBeUndefined()
  await vi.advanceTimersByTimeAsync(6 * HOUR)
  expect(source.checkForUpdates).toHaveBeenCalledTimes(2)
})
