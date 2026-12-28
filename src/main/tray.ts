import { app, Menu, Tray } from 'electron'
import { join } from 'node:path'
import { APP_NAME } from '../shared/app-config'
import type { Platform } from './platform'
import { trayMenuTemplate, type TrayActions } from './tray-menu'

/** Packaged builds keep the icons as real files next to the app, outside app.asar. */
function trayIconPath(fileName: string): string {
  const root = app.isPackaged ? process.resourcesPath : join(app.getAppPath(), 'resources')
  return join(root, 'tray', fileName)
}

export function createTray(platform: Platform, actions: TrayActions): Tray {
  const tray = new Tray(trayIconPath(platform.trayIconFile))
  tray.setToolTip(APP_NAME)
  tray.setContextMenu(Menu.buildFromTemplate(trayMenuTemplate(actions)))
  return tray
}
