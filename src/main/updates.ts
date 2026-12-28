import electronUpdater from 'electron-updater'

const FIRST_CHECK_MS = 60 * 1000
const CHECK_EVERY_MS = 6 * 60 * 60 * 1000

export interface UpdateSource {
  checkForUpdates: () => Promise<unknown>
  quitAndInstall: (isSilent: boolean, isForceRunAfter: boolean) => void
  on: ((event: 'update-downloaded', listener: (info: { version: string }) => void) => unknown) &
    ((event: 'error', listener: (error: Error) => void) => unknown)
}

/**
 * Downloads new versions in the background. They are installed when the app
 * quits, or straight away when the user asks for it.
 */
export class Updates {
  readonly #source: UpdateSource
  readonly #onReady: () => void
  #readyVersion: string | undefined

  constructor(source: UpdateSource, onReady: () => void) {
    this.#source = source
    this.#onReady = onReady
  }

  start(): void {
    this.#source.on('update-downloaded', ({ version }) => {
      this.#readyVersion = version
      this.#onReady()
    })
    // Being offline is normal, so a failed check is only logged. The next one may work.
    this.#source.on('error', (error) => {
      console.warn('Update failed:', error.message)
    })
    setTimeout(() => {
      this.#check()
    }, FIRST_CHECK_MS)
    setInterval(() => {
      this.#check()
    }, CHECK_EVERY_MS)
  }

  /** The version that is downloaded and waiting, if there is one. */
  get readyVersion(): string | undefined {
    return this.#readyVersion
  }

  installNow(): void {
    if (this.#readyVersion !== undefined) this.#source.quitAndInstall(true, true)
  }

  #check(): void {
    if (this.#readyVersion !== undefined) return
    // The "error" event reports failures, so they need no second message here.
    this.#source.checkForUpdates().catch(() => undefined)
  }
}

export function createUpdateSource(): UpdateSource {
  const { autoUpdater } = electronUpdater
  autoUpdater.logger = null
  return autoUpdater
}
