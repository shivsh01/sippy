import { app, BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { CHARACTER_ID } from '../shared/app-config'
import {
  CHARACTER_CHANNEL,
  CUE_CHANNEL,
  MESSAGE_CHANNEL,
  parseCompanionMessage,
  type Answer,
  type CompanionMessage,
  type Cue
} from '../shared/companion-messages'
import { loadCharacter } from './character-loader'
import { companionBounds } from './companion-bounds'
import type { Platform } from './platform'
import { characterFolder } from './resource-path'

/** Closes the window even if the page never reports that it walked out. */
const LEAVE_TIMEOUT_MS = 5000

/** The character's window. It exists only while a reminder is on screen, to save memory. */
export class CompanionWindow {
  readonly #platform: Platform
  readonly #onAnswer: (answer: Answer) => void
  #window: BrowserWindow | undefined
  #ready = false
  #leaveTimer: NodeJS.Timeout | undefined

  constructor(platform: Platform, onAnswer: (answer: Answer) => void) {
    this.#platform = platform
    this.#onAnswer = onAnswer
  }

  show(): void {
    this.close()
    const window = new BrowserWindow({
      ...companionBounds(screen.getPrimaryDisplay().workArea),
      ...this.#platform.companionWindowOptions,
      show: false,
      transparent: true,
      frame: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      hasShadow: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      focusable: false,
      webPreferences: {
        preload: join(app.getAppPath(), 'out/preload/index.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    })
    this.#window = window
    this.#platform.setClickThrough(window, true)

    const { webContents } = window
    webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    webContents.on('will-navigate', (event) => {
      event.preventDefault()
    })
    webContents.ipc.on(MESSAGE_CHANNEL, (event, raw: unknown) => {
      if (event.senderFrame !== webContents.mainFrame || this.#window !== window) return
      const message = parseCompanionMessage(raw)
      if (message) this.#receive(window, message)
    })

    // Read again for every reminder, so new clips show up without a restart.
    webContents.ipc.handle(CHARACTER_CHANNEL, (event) =>
      event.senderFrame === webContents.mainFrame
        ? loadCharacter(characterFolder(CHARACTER_ID))
        : undefined
    )

    const giveUp = (reason: string) => {
      if (this.#window !== window) return
      console.error(`Companion window failed: ${reason}`)
      this.close()
      this.#onAnswer('later')
    }
    webContents.on('render-process-gone', (_event, details) => {
      giveUp(details.reason)
    })
    window.on('closed', () => {
      giveUp('closed unexpectedly')
    })

    const devServer = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL']
    const loaded = devServer
      ? window.loadURL(`${devServer}/companion/index.html`)
      : window.loadFile(join(app.getAppPath(), 'out/renderer/companion/index.html'))
    loaded.catch((error: unknown) => {
      giveUp(String(error))
    })
  }

  /** Lets the character walk out, then closes the window. */
  leave(): void {
    if (!this.#window) return
    if (!this.#ready) {
      this.close()
      return
    }
    this.#platform.setClickThrough(this.#window, true)
    this.#cue(this.#window, 'leave')
    this.#leaveTimer = setTimeout(() => {
      this.close()
    }, LEAVE_TIMEOUT_MS)
  }

  /** Closes at once, without an answer. */
  close(): void {
    clearTimeout(this.#leaveTimer)
    // Forget the window first, so its "closed" event is not taken for a failure.
    const window = this.#window
    this.#window = undefined
    this.#ready = false
    if (window && !window.isDestroyed()) window.destroy()
  }

  #receive(window: BrowserWindow, message: CompanionMessage): void {
    switch (message.type) {
      case 'ready':
        if (this.#ready) return
        this.#ready = true
        window.showInactive()
        this.#cue(window, 'enter')
        break
      case 'pointer':
        this.#platform.setClickThrough(window, !message.overSolid)
        break
      case 'answer':
        this.#onAnswer(message.answer)
        break
      case 'finished':
        this.close()
        break
    }
  }

  #cue(window: BrowserWindow, cue: Cue): void {
    window.webContents.send(CUE_CHANNEL, cue)
  }
}
