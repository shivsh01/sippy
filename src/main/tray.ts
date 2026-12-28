import { Menu, Tray } from 'electron'
import { APP_NAME } from '../shared/app-config'
import type { Platform } from './platform'
import { trayIconPath } from './resource-path'
import { trayMenuTemplate, type TrayActions } from './tray-menu'

export class AppTray {
  readonly #tray: Tray
  readonly #actions: TrayActions
  #paused: boolean | undefined

  constructor(platform: Platform, actions: TrayActions) {
    this.#tray = new Tray(trayIconPath(platform.trayIconFile))
    this.#actions = actions
    this.#tray.on('double-click', actions.openSettings)
  }

  /** Replacing the menu closes it if it is open, so do that only when it changes. */
  setPaused(paused: boolean): void {
    if (paused === this.#paused) return
    this.#paused = paused
    this.#tray.setToolTip(paused ? `${APP_NAME} (paused)` : APP_NAME)
    this.#tray.setContextMenu(Menu.buildFromTemplate(trayMenuTemplate(this.#actions, paused)))
  }

  destroy(): void {
    this.#tray.destroy()
  }
}
