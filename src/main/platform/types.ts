import type { Tray } from 'electron'

export interface TrayMessage {
  title: string
  body: string
}

/** Everything that differs between operating systems goes through this interface. */
export interface Platform {
  readonly id: 'windows' | 'fallback'
  /** File name inside `resources/tray`. */
  readonly trayIconFile: string
  showTrayMessage(tray: Tray, message: TrayMessage): void
}
