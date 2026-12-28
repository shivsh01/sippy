import type { BrowserWindow } from 'electron'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, vi } from 'vitest'
import { selectPlatform } from '../../src/main/platform'
import { isBusyState } from '../../src/main/platform/windows-fullscreen'

vi.mock('electron', () => ({ app: {} }))

function fakeWindow() {
  const setIgnoreMouseEvents = vi.fn()
  return { setIgnoreMouseEvents, window: { setIgnoreMouseEvents } as unknown as BrowserWindow }
}

test('uses the Windows platform only on Windows', () => {
  expect(selectPlatform('win32').id).toBe('windows')
  expect(selectPlatform('linux').id).toBe('fallback')
  expect(selectPlatform('darwin').id).toBe('fallback')
})

test.each(['win32', 'linux'] as const)('the %s tray icon exists', (os) => {
  const file = resolve('resources/tray', selectPlatform(os).trayIconFile)
  expect(existsSync(file)).toBe(true)
})

test('Windows click-through still forwards pointer moves', () => {
  const { window, setIgnoreMouseEvents } = fakeWindow()
  selectPlatform('win32').setClickThrough(window, true)
  expect(setIgnoreMouseEvents).toHaveBeenLastCalledWith(true, { forward: true })
  selectPlatform('win32').setClickThrough(window, false)
  expect(setIgnoreMouseEvents).toHaveBeenLastCalledWith(false)
})

test('the fallback never ignores the mouse, so buttons stay clickable', () => {
  const { window, setIgnoreMouseEvents } = fakeWindow()
  selectPlatform('linux').setClickThrough(window, true)
  expect(setIgnoreMouseEvents).not.toHaveBeenCalled()
})

test('stays quiet for fullscreen apps, games, presentations and the screen saver only', () => {
  expect([1, 2, 3, 4, 5, 6, 7].filter(isBusyState)).toEqual([1, 2, 3, 4])
})

test('a failing fullscreen check allows reminders', () => {
  // shell32.dll does not exist here, so this takes the error path.
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  if (process.platform !== 'win32') {
    expect(selectPlatform('win32').isFullscreenActive()).toBe(false)
    expect(log).toHaveBeenCalledOnce()
  }
  log.mockRestore()
})
