import { app, dialog, Menu } from 'electron'
import { join } from 'node:path'
import { APP_ID, APP_NAME } from '../shared/app-config'
import { CompanionApp } from './companion-app'
import { selectPlatform } from './platform'

// Held here because a garbage-collected Tray disappears from the taskbar.
let companion: CompanionApp | undefined

function configurePaths(): void {
  app.setName(APP_NAME)
  // Matches the installer's shortcut, so Windows groups them. Does nothing elsewhere.
  app.setAppUserModelId(APP_ID)
  // Development runs get their own folder, so they never share data or the
  // single-instance lock with an installed copy.
  const testFolder = app.isPackaged ? undefined : process.env['COMPANION_USER_DATA']
  const folder = app.isPackaged ? APP_NAME : `${APP_NAME}-dev`
  app.setPath('userData', testFolder ?? join(app.getPath('appData'), folder))
}

async function start(): Promise<void> {
  await app.whenReady()
  // The settings window needs no menu bar.
  Menu.setApplicationMenu(null)
  const platform = selectPlatform(process.platform)
  companion = new CompanionApp(platform)
  companion.start()
  console.info(`[${APP_NAME}] tray ready (platform: ${platform.id})`)
}

configurePaths()

if (app.requestSingleInstanceLock()) {
  // Without this listener Electron quits when the last window closes.
  app.on('window-all-closed', () => undefined)
  // Starting the app again is how people look for a window that is not there.
  app.on('second-instance', () => companion?.openSettings())

  start().catch((error: unknown) => {
    // There is no window to show a failure in, so never fail silently.
    dialog.showErrorBox(`${APP_NAME} could not start`, String(error))
    app.exit(1)
  })
} else {
  app.quit()
}
