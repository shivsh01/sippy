import { expect, test, vi } from 'vitest'
import { trayMenuTemplate } from '../../src/main/tray-menu'

function clickItem(label: string) {
  const actions = { remindNow: vi.fn(), quit: vi.fn() }
  const item = trayMenuTemplate(actions).find((entry) => entry.label === label)
  // Electron passes event details that these handlers ignore.
  ;(item?.click as (() => void) | undefined)?.()
  return actions
}

test('offers "Remind me now" first and "Quit" last', () => {
  const labels = trayMenuTemplate({ remindNow: vi.fn(), quit: vi.fn() })
    .filter((item) => item.type !== 'separator')
    .map((item) => item.label)
  expect(labels).toEqual(['Remind me now', 'Quit'])
})

test('"Remind me now" only triggers a reminder', () => {
  const actions = clickItem('Remind me now')
  expect(actions.remindNow).toHaveBeenCalledOnce()
  expect(actions.quit).not.toHaveBeenCalled()
})

test('"Quit" only quits', () => {
  const actions = clickItem('Quit')
  expect(actions.quit).toHaveBeenCalledOnce()
  expect(actions.remindNow).not.toHaveBeenCalled()
})
