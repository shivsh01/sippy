import type { Tray } from 'electron'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, vi } from 'vitest'
import { selectPlatform } from '../../src/main/platform'

const message = { title: 'Title', body: 'Body' }

test('uses the Windows platform only on Windows', () => {
  expect(selectPlatform('win32').id).toBe('windows')
  expect(selectPlatform('linux').id).toBe('fallback')
  expect(selectPlatform('darwin').id).toBe('fallback')
})

test.each(['win32', 'linux'] as const)('the %s tray icon exists', (os) => {
  const file = resolve('resources/tray', selectPlatform(os).trayIconFile)
  expect(existsSync(file)).toBe(true)
})

test('Windows shows a tray balloon', () => {
  const displayBalloon = vi.fn()
  selectPlatform('win32').showTrayMessage({ displayBalloon } as unknown as Tray, message)
  expect(displayBalloon).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'Title', content: 'Body' })
  )
})

test('the fallback logs and never calls the Windows-only balloon', () => {
  const log = vi.spyOn(console, 'info').mockImplementation(() => undefined)
  const displayBalloon = vi.fn()
  selectPlatform('linux').showTrayMessage({ displayBalloon } as unknown as Tray, message)
  expect(displayBalloon).not.toHaveBeenCalled()
  expect(log).toHaveBeenCalledOnce()
  log.mockRestore()
})
