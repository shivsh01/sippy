import type { Platform } from './types'

export const windowsPlatform: Platform = {
  id: 'windows',
  trayIconFile: 'icon.ico',
  showTrayMessage(tray, { title, body }) {
    tray.displayBalloon({ iconType: 'info', title, content: body })
  }
}
