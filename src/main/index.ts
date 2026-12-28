import { app, dialog, powerMonitor, type Tray } from 'electron'
import { join } from 'node:path'
import { APP_NAME } from '../shared/app-config'
import { CompanionWindow } from './companion-window'
import { selectPlatform, type Platform } from './platform'
import { createScheduleStore } from './schedule-store'
import { ReminderScheduler } from './scheduler'
import { timingFromArgs } from './timing'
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

function createReminders(platform: Platform): ReminderScheduler {
  const companion = new CompanionWindow(platform, (answer) => {
    scheduler.answer(answer)
  })
  const scheduler = new ReminderScheduler(timingFromArgs(process.argv), {
    ...createScheduleStore(),
    now: () => Date.now(),
    setTimer: (callback, delayMs) => {
      const timer = setTimeout(callback, delayMs)
      return () => {
        clearTimeout(timer)
      }
    },
    showReminder: () => {
      companion.show()
    },
    dismissReminder: () => {
      companion.leave()
    }
  })

  // Quitting is not an answer, so the reminder stays due for the next start.
  app.on('before-quit', () => {
    companion.close()
  })
  powerMonitor.on('resume', () => {
    scheduler.check()
  })
  powerMonitor.on('lock-screen', () => {
    scheduler.setAway(true)
  })
  powerMonitor.on('unlock-screen', () => {
    scheduler.setAway(false)
  })
  return scheduler
}

async function start(): Promise<void> {
  await app.whenReady()
  const platform = selectPlatform(process.platform)
  const scheduler = createReminders(platform)

  tray = createTray(platform, {
    remindNow: () => {
      scheduler.remindNow()
    },
    quit: () => {
      app.quit()
    }
  })
  app.on('will-quit', () => tray?.destroy())
  scheduler.start()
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
