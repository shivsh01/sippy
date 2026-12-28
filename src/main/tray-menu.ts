import type { MenuItemConstructorOptions } from 'electron'

export interface TrayActions {
  remindNow: () => void
  quit: () => void
}

export function trayMenuTemplate(actions: TrayActions): MenuItemConstructorOptions[] {
  return [
    {
      label: 'Remind me now',
      click: () => {
        actions.remindNow()
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        actions.quit()
      }
    }
  ]
}
