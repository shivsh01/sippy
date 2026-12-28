import type { Platform } from './types'

/** Lets the app run on Linux during development. Windows-only features do nothing here. */
export const fallbackPlatform: Platform = {
  id: 'fallback',
  trayIconFile: 'icon.png',
  showTrayMessage(_tray, { title, body }) {
    console.info(`[tray message] ${title}: ${body}`)
  }
}
