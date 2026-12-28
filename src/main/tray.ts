import { Menu, Tray } from 'electron'
import { APP_NAME } from '../shared/app-config'
import type { Platform } from './platform'
import { trayIconPath } from './resource-path'
import { trayMenuTemplate, type TrayActions } from './tray-menu'

export function createTray(platform: Platform, actions: TrayActions): Tray {
  const tray = new Tray(trayIconPath(platform.trayIconFile))
  tray.setToolTip(APP_NAME)
  tray.setContextMenu(Menu.buildFromTemplate(trayMenuTemplate(actions)))
  return tray
}
