import type { BrowserWindow, BrowserWindowConstructorOptions } from 'electron'

/** Everything that differs between operating systems goes through this interface. */
export interface Platform {
  readonly id: 'windows' | 'fallback'
  /** File name inside `resources/tray`. */
  readonly trayIconFile: string
  readonly companionWindowOptions: BrowserWindowConstructorOptions
  /**
   * While on, clicks go to whatever is behind the window, but the page still
   * sees the pointer move so it can ask for clicks over the speech bubble.
   */
  setClickThrough(window: BrowserWindow, on: boolean): void
}
