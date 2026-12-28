import type { MenuItemConstructorOptions } from 'electron'

export interface TrayActions {
  remindNow: () => void
  setPaused: (on: boolean) => void
  openSettings: () => void
  installUpdate: () => void
  quit: () => void
}

export interface TrayState {
  paused: boolean
  /** A downloaded update that is waiting for a restart. */
  updateVersion: string | undefined
}

export function trayMenuTemplate(
  actions: TrayActions,
  { paused, updateVersion }: TrayState
): MenuItemConstructorOptions[] {
  const item = (label: string, action: () => void): MenuItemConstructorOptions => ({
    label,
    click: () => {
      action()
    }
  })
  return [
    ...(updateVersion === undefined
      ? []
      : [
          item(`Restart to update to ${updateVersion}`, actions.installUpdate),
          { type: 'separator' } as const
        ]),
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
