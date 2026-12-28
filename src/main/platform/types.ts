import type { BrowserWindow, BrowserWindowConstructorOptions } from 'electron'

export interface StartAtLogin {
  get: () => boolean
  set: (on: boolean) => void
}

/** Everything that differs between operating systems goes through this interface. */
export interface Platform {
  readonly id: 'windows' | 'fallback'
  /** File name inside `resources/tray`. */
  readonly trayIconFile: string
  readonly companionWindowOptions: BrowserWindowConstructorOptions
  /** Where installed copies can update themselves. */
  readonly canUpdate: boolean
  /** Undefined where it is not supported. */
  readonly startAtLogin: StartAtLogin | undefined
  /**
   * While on, clicks go to whatever is behind the window, but the page still
   * sees the pointer move so it can ask for clicks over the speech bubble.
   */
  setClickThrough(window: BrowserWindow, on: boolean): void
  /** True during a fullscreen app, game, video or presentation. */
  isFullscreenActive(): boolean
}
