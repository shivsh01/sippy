import { app, dialog, type Tray } from 'electron'
import { join } from 'node:path'
import { APP_NAME } from '../shared/app-config'
import { selectPlatform } from './platform'
import { createTray } from './tray'

// Held here because a garbage-collected Tray disappears from the taskbar.
let tray: Tray | undefined

function configurePaths(): void {
  app.setName(APP_NAME)
  // Development runs get their own folder, so they never share data or the
  // single-instance lock with an installed copy.
  const testFolder = app.isPackaged ? undefined : process.env['COMPANION_USER_DATA']
  const folder = app.isPackaged ? APP_NAME : `${APP_NAME}-dev`
  app.setPath('userData', testFolder ?? join(app.getPath('appData'), folder))
}

async function start(): Promise<void> {
  await app.whenReady()
  const platform = selectPlatform(process.platform)

  tray = createTray(platform, {
    remindNow: () => {
      if (!tray) return
      // Temporary: milestone 2 replaces this message with the character.
      platform.showTrayMessage(tray, {
        title: APP_NAME,
        body: 'Time for a sip of water!'
      })
    },
    quit: () => {
      app.quit()
    }
  })
  console.info(`[${APP_NAME}] tray ready (platform: ${platform.id})`)
}

configurePaths()

if (app.requestSingleInstanceLock()) {
  // Without this listener Electron quits when the last window closes.
  app.on('window-all-closed', () => undefined)

  start().catch((error: unknown) => {
    // There is no window to show a failure in, so never fail silently.
    dialog.showErrorBox(`${APP_NAME} could not start`, String(error))
    app.exit(1)
  })
} else {
  app.quit()
}
