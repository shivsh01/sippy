import { expect, test, vi } from 'vitest'
import { trayMenuTemplate } from '../../src/main/tray-menu'

function setup(paused = false, updateVersion?: string) {
  const actions = {
    remindNow: vi.fn(),
    setPaused: vi.fn(),
    openSettings: vi.fn(),
    installUpdate: vi.fn(),
    quit: vi.fn()
  }
  const items = trayMenuTemplate(actions, { paused, updateVersion }).filter(
    (item) => item.type !== 'separator'
  )
  const click = (label: string) => {
    const item = items.find((entry) => entry.label === label)
    // Electron passes event details that these handlers ignore.
    ;(item?.click as (() => void) | undefined)?.()
  }
  return { actions, click, labels: items.map((item) => item.label) }
}

test('lists the menu items in order', () => {
  expect(setup().labels).toEqual(['Remind me now', 'Pause for 1 hour', 'Settings', 'Quit'])
})

test('each item runs only its own action', () => {
  const { actions, click } = setup()
  click('Remind me now')
  expect(actions.remindNow).toHaveBeenCalledOnce()
  expect(actions.quit).not.toHaveBeenCalled()
  click('Settings')
  expect(actions.openSettings).toHaveBeenCalledOnce()
  click('Quit')
  expect(actions.quit).toHaveBeenCalledOnce()
})

test('pausing turns into resuming', () => {
  const running = setup(false)
  running.click('Pause for 1 hour')
  expect(running.actions.setPaused).toHaveBeenCalledWith(true)
  const paused = setup(true)
  paused.click('Resume reminders')
  expect(paused.actions.setPaused).toHaveBeenCalledWith(false)
})

test('offers a downloaded update first', () => {
  const { actions, click, labels } = setup(false, '1.2.3')
  expect(labels[0]).toBe('Restart to update to 1.2.3')
  click('Restart to update to 1.2.3')
  expect(actions.installUpdate).toHaveBeenCalledOnce()
})
