import { app, powerMonitor, shell } from 'electron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { Answer } from '../shared/companion-messages'
import type { HoldReason, SettingsState } from '../shared/settings-bridge'
import { findCharacterProblem, prepareCharacterFolder } from './character-loader'
import { CompanionWindow } from './companion-window'
import type { Platform } from './platform'
import { activePause, holdReason, PAUSE_MS } from './quiet'
import { bundledCharacterFolder, characterFolders, userCharacterFolder } from './resource-path'
import { ReminderScheduler } from './scheduler'
import { parseSettingsAction } from './settings-action'
import { SettingsWindow } from './settings-window'
import { addSip, changeGoal, summarise } from './sip-log'
import { AppStore } from './store'
import { createTiming } from './timing'
import { AppTray } from './tray'
import { createUpdateSource, Updates } from './updates'

/** Only builds made for a release contain the address to update from. */
function hasUpdateFeed(): boolean {
  return app.isPackaged && existsSync(join(process.resourcesPath, 'app-update.yml'))
}

/** Connects the scheduler, the windows, the tray and the saved data. */
export class CompanionApp {
  readonly #platform: Platform
  readonly #store = new AppStore()
  readonly #companion: CompanionWindow
  readonly #settingsWindow: SettingsWindow
  readonly #scheduler: ReminderScheduler
  readonly #tray: AppTray
  readonly #updates: Updates | undefined
  #locked = false

  constructor(platform: Platform) {
    this.#platform = platform
    const store = this.#store

    this.#companion = new CompanionWindow({
      platform,
      onAnswer: (answer) => {
        this.#answer(answer)
      },
      getSettings: () => store.settings,
      getPlace: () => store.place,
      savePlace: (place) => {
        store.place = place
        this.#refresh()
      }
    })
    this.#settingsWindow = new SettingsWindow({
      getState: () => this.#state(),
      onAction: (raw) => {
        this.#act(raw)
      }
    })
    this.#scheduler = new ReminderScheduler(this.#timing(), {
      now: () => Date.now(),
      setTimer: (callback, delayMs) => {
        const timer = setTimeout(callback, delayMs)
        return () => {
          clearTimeout(timer)
        }
      },
      load: () => store.schedule,
      save: (schedule) => {
        store.saveSchedule(schedule)
      },
      isHeld: () => this.#hold() !== undefined,
      showReminder: () => {
        this.#companion.show()
      },
      dismissReminder: (answer) => {
        this.#companion.leave(answer)
      },
      onChecked: () => {
        this.#refresh()
      }
    })
    this.#tray = new AppTray(platform, {
      remindNow: () => {
        this.#scheduler.remindNow()
      },
      setPaused: (on) => {
        this.#setPaused(on)
      },
      openSettings: () => {
        this.openSettings()
      },
      installUpdate: () => {
        this.#installUpdate()
      },
      quit: () => {
        app.quit()
      }
    })
    if (platform.canUpdate && hasUpdateFeed()) {
      this.#updates = new Updates(createUpdateSource(), () => {
        this.#refresh()
      })
    }
  }

  start(): void {
    this.#updates?.start()
    powerMonitor.on('resume', () => {
      this.#scheduler.check()
    })
    powerMonitor.on('lock-screen', () => {
      this.#locked = true
    })
    powerMonitor.on('unlock-screen', () => {
      this.#locked = false
      this.#scheduler.check()
    })
    // Quitting is not an answer, so the reminder stays due for the next start.
    app.on('before-quit', () => {
      this.#companion.close()
    })
    app.on('will-quit', () => {
      this.#tray.destroy()
    })
    this.#scheduler.start()
  }

  openSettings(): void {
    this.#settingsWindow.open()
  }

  #timing() {
    return createTiming(this.#store.settings.intervalMin, process.argv)
  }

  #hold(): HoldReason | undefined {
    return holdReason({
      now: Date.now(),
      pausedUntil: this.#store.pausedUntil,
      locked: this.#locked,
      workingHours: this.#store.settings.workingHours,
      isFullscreen: () => this.#platform.isFullscreenActive()
    })
  }

  #answer(answer: Answer): void {
    // Ask first: a second click on "Drank it" must not count as a second sip.
    const counted = this.#scheduler.answer(answer)
    if (counted && answer === 'drank') {
      this.#store.sips = addSip(this.#store.sips, Date.now(), this.#store.settings.dailyGoal)
    }
    this.#refresh()
  }

  #setPaused(on: boolean): void {
    this.#store.pausedUntil = on ? Date.now() + PAUSE_MS : 0
    this.#scheduler.check()
  }

  #act(raw: unknown): void {
    const store = this.#store
    const action = parseSettingsAction(raw, store.settings)
    switch (action?.type) {
      case 'update':
        store.settings = action.settings
        store.sips = changeGoal(store.sips, Date.now(), action.settings.dailyGoal)
        this.#scheduler.setTiming(this.#timing())
        break
      case 'pause':
        this.#setPaused(action.on)
        break
      case 'startAtLogin':
        this.#platform.startAtLogin?.set(action.on)
        this.#refresh()
        break
      case 'resetPosition':
        store.place = undefined
        this.#companion.moveToPlace()
        this.#refresh()
        break
      case 'openCharacterFolder':
        this.#openCharacterFolder().catch((error: unknown) => {
          console.error('Could not open the character folder:', error)
        })
        break
      case 'installUpdate':
        this.#installUpdate()
        break
    }
  }

  #installUpdate(): void {
    // The updater closes all windows itself, which would look like a failed reminder.
    this.#companion.close()
    this.#updates?.installNow()
  }

  async #openCharacterFolder(): Promise<void> {
    const folder = userCharacterFolder()
    await prepareCharacterFolder(folder, bundledCharacterFolder())
    const problem = await shell.openPath(folder)
    if (problem) throw new Error(problem)
    this.#refresh()
  }

  async #state(): Promise<SettingsState> {
    // Wait first and read the rest at once, so a slow check cannot send old data.
    const characterProblem = await findCharacterProblem(characterFolders())
    const { settings, sips, pausedUntil, place } = this.#store
    const now = Date.now()
    return {
      settings,
      stats: summarise(sips, now, settings.dailyGoal),
      startAtLogin: this.#platform.startAtLogin?.get(),
      nextReminderAt: this.#scheduler.dueAt,
      isDue: this.#scheduler.dueAt <= now,
      hold: this.#hold(),
      pausedUntil: activePause(pausedUntil, now),
      moved: place !== undefined && (place.right !== 0 || place.bottom !== 0),
      characterProblem,
      version: app.getVersion(),
      updateVersion: this.#updates?.readyVersion
    }
  }

  #refresh(): void {
    this.#tray.update({
      paused: activePause(this.#store.pausedUntil, Date.now()) !== undefined,
      updateVersion: this.#updates?.readyVersion
    })
    this.#settingsWindow.refresh().catch((error: unknown) => {
      console.error('Could not update the settings page:', error)
    })
  }
}
