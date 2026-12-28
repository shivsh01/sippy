import { BrowserWindow } from 'electron'
import { APP_NAME } from '../shared/app-config'
import {
  SETTINGS_ACTION_CHANNEL,
  SETTINGS_GET_CHANNEL,
  SETTINGS_STATE_CHANNEL,
  type SettingsState
} from '../shared/settings-bridge'
import { isFromPage, loadPage, pagePreferences } from './page'

export interface SettingsWindowDeps {
  getState: () => Promise<SettingsState>
  onAction: (raw: unknown) => void
}

export class SettingsWindow {
  readonly #deps: SettingsWindowDeps
  #window: BrowserWindow | undefined

  constructor(deps: SettingsWindowDeps) {
    this.#deps = deps
  }

  open(): void {
    if (this.#window) {
      if (this.#window.isMinimized()) this.#window.restore()
      this.#window.show()
      this.#window.focus()
      return
    }
    const window = new BrowserWindow({
      width: 500,
      height: 780,
      minWidth: 440,
      minHeight: 480,
      show: false,
      title: `${APP_NAME} settings`,
      backgroundColor: '#f8fafc',
      webPreferences: pagePreferences('settings')
    })
    this.#window = window
    window.once('ready-to-show', () => {
      window.show()
    })
    window.on('closed', () => {
      this.#window = undefined
    })

    const { webContents } = window
    webContents.ipc.handle(SETTINGS_GET_CHANNEL, (event) =>
      isFromPage(event, webContents) ? this.#deps.getState() : undefined
    )
    webContents.ipc.on(SETTINGS_ACTION_CHANNEL, (event, raw: unknown) => {
      if (isFromPage(event, webContents)) this.#deps.onAction(raw)
    })
    loadPage(window, 'settings').catch((error: unknown) => {
      console.error('Could not open the settings page:', error)
    })
  }

  /** Sends the latest state to the page, if it is open. */
  async refresh(): Promise<void> {
    const window = this.#window
    if (!window) return
    const state = await this.#deps.getState()
    // The window can close while the state is being collected.
    if (!window.isDestroyed()) window.webContents.send(SETTINGS_STATE_CHANNEL, state)
  }
}
