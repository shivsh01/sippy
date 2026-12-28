import type { MenuItemConstructorOptions } from 'electron'

export interface TrayActions {
  remindNow: () => void
  setPaused: (on: boolean) => void
  openSettings: () => void
  quit: () => void
}

export function trayMenuTemplate(
  actions: TrayActions,
  paused: boolean
): MenuItemConstructorOptions[] {
  const item = (label: string, action: () => void): MenuItemConstructorOptions => ({
    label,
    click: () => {
      action()
    }
  })
  return [
    item('Remind me now', actions.remindNow),
    item(paused ? 'Resume reminders' : 'Pause for 1 hour', () => {
      actions.setPaused(!paused)
    }),
    { type: 'separator' },
    item('Settings', actions.openSettings),
    { type: 'separator' },
    item('Quit', actions.quit)
  ]
}
