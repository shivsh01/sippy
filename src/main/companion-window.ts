import { BrowserWindow, screen, type Point } from 'electron'
import type { CompanionSetup } from '../shared/bridge'
import {
  CUE_CHANNEL,
  MESSAGE_CHANNEL,
  parseCompanionMessage,
  SETUP_CHANNEL,
  type Answer,
  type CompanionMessage,
  type Cue
} from '../shared/companion-messages'
import { DEFAULT_MESSAGE, type Settings } from '../shared/settings'
import { loadCharacter } from './character-loader'
import { boundsFor, boundsWhileDragging, placeOf, type Place } from './companion-place'
import { isFromPage, loadPage, pagePreferences } from './page'
import type { Platform } from './platform'
import { characterFolders } from './resource-path'

/** Long enough to celebrate and walk out. Then the window closes, even if the page is stuck. */
const LEAVE_TIMEOUT_MS = 10_000
const DRAG_FRAME_MS = 16

export interface CompanionWindowDeps {
  platform: Platform
  onAnswer: (answer: Answer) => void
  getSettings: () => Settings
  getPlace: () => Place | undefined
  savePlace: (place: Place) => void
}

/** The character's window. It exists only while a reminder is on screen, to save memory. */
export class CompanionWindow {
  readonly #deps: CompanionWindowDeps
  #window: BrowserWindow | undefined
  #ready = false
  #overSolid = false
  #leaveTimer: NodeJS.Timeout | undefined
  #dragTimer: NodeJS.Timeout | undefined

  constructor(deps: CompanionWindowDeps) {
    this.#deps = deps
    // Monitors can be unplugged or rescaled while the character is visible.
    screen.on('display-removed', () => {
      this.moveToPlace()
    })
    screen.on('display-metrics-changed', () => {
      this.moveToPlace()
    })
  }

  show(): void {
    this.close()
    const { platform, getSettings, getPlace, onAnswer } = this.#deps
    const window = new BrowserWindow({
      ...this.#savedBounds(),
      ...platform.companionWindowOptions,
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
      webPreferences: pagePreferences('companion')
    })
    this.#window = window
    platform.setClickThrough(window, true)

    const { webContents } = window
    webContents.ipc.on(MESSAGE_CHANNEL, (event, raw: unknown) => {
      if (!isFromPage(event, webContents) || this.#window !== window) return
      const message = parseCompanionMessage(raw)
      if (message) this.#receive(window, message)
    })
    webContents.ipc.handle(SETUP_CHANNEL, async (event): Promise<CompanionSetup | undefined> => {
      if (!isFromPage(event, webContents)) return undefined
      const { message, sound, reducedAnimation } = getSettings()
      return {
        // Read again for every reminder, so new clips show up without a restart.
        clips: await loadCharacter(characterFolders()),
        message: message || DEFAULT_MESSAGE,
        sound,
        reducedAnimation,
        fadeEdge: (getPlace()?.right ?? 0) > 0
      }
    })

    const giveUp = (reason: string) => {
      if (this.#window !== window) return
      console.error(`Companion window failed: ${reason}`)
      this.close()
      onAnswer('later')
    }
    webContents.on('render-process-gone', (_event, details) => {
      giveUp(details.reason)
    })
    window.on('closed', () => {
      giveUp('closed unexpectedly')
    })
    loadPage(window, 'companion').catch((error: unknown) => {
      giveUp(String(error))
    })
  }

  /** Lets the character react to the answer and walk out, then closes the window. */
  leave(answer: Answer): void {
    if (!this.#window) return
    if (!this.#ready) {
      this.close()
      return
    }
    this.#stopDragging(this.#window)
    this.#deps.platform.setClickThrough(this.#window, true)
    this.#cue(this.#window, answer === 'drank' ? 'celebrate' : 'leave')
    this.#leaveTimer = setTimeout(() => {
      this.close()
    }, LEAVE_TIMEOUT_MS)
  }

  /** Closes at once, without an answer. */
  close(): void {
    clearTimeout(this.#leaveTimer)
    clearInterval(this.#dragTimer)
    this.#dragTimer = undefined
    // Forget the window first, so its "closed" event is not taken for a failure.
    const window = this.#window
    this.#window = undefined
    this.#ready = false
    this.#overSolid = false
    if (window && !window.isDestroyed()) window.destroy()
  }

  /** Puts a visible character back where it was saved, or in the default corner. */
  moveToPlace(): void {
    if (this.#dragTimer === undefined) this.#window?.setBounds(this.#savedBounds())
  }

  #savedBounds() {
    return boundsFor(this.#deps.getPlace(), screen.getAllDisplays(), screen.getPrimaryDisplay())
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
        this.#overSolid = message.overSolid
        // The window trails the cursor a little while dragging, so do not let go of it.
        if (this.#dragTimer === undefined) this.#updateClickThrough(window)
        break
      case 'drag':
        if (message.active) this.#startDragging(window)
        else this.#stopDragging(window)
        break
      case 'answer':
        this.#deps.onAnswer(message.answer)
        break
      case 'finished':
        this.close()
        break
    }
  }

  #updateClickThrough(window: BrowserWindow): void {
    this.#deps.platform.setClickThrough(window, !this.#overSolid)
  }

  /**
   * Follows the cursor from here, because the window cannot take focus and so
   * cannot use the system's own window dragging.
   */
  #startDragging(window: BrowserWindow): void {
    if (this.#dragTimer !== undefined) return
    const start = screen.getCursorScreenPoint()
    const { x, y } = window.getBounds()
    const grabbedAt: Point = { x: start.x - x, y: start.y - y }
    this.#dragTimer = setInterval(() => {
      const cursor = screen.getCursorScreenPoint()
      const { workArea } = screen.getDisplayNearestPoint(cursor)
      window.setBounds(boundsWhileDragging(cursor, grabbedAt, workArea))
    }, DRAG_FRAME_MS)
  }

  #stopDragging(window: BrowserWindow): void {
    if (this.#dragTimer === undefined) return
    clearInterval(this.#dragTimer)
    this.#dragTimer = undefined
    const bounds = window.getBounds()
    this.#deps.savePlace(placeOf(bounds, screen.getDisplayMatching(bounds)))
    this.#updateClickThrough(window)
  }

  #cue(window: BrowserWindow, cue: Cue): void {
    window.webContents.send(CUE_CHANNEL, cue)
  }
}
