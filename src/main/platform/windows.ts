import { app } from 'electron'
import { APP_ID } from '../../shared/app-config'
import type { Platform } from './types'
import { isFullscreenActive } from './windows-fullscreen'

export const windowsPlatform: Platform = {
  id: 'windows',
  trayIconFile: 'icon.ico',
  // Tool windows stay out of Alt+Tab.
  companionWindowOptions: { type: 'toolbar', thickFrame: false, roundedCorners: false },
  canUpdate: true,
  startAtLogin: {
    // This one also notices when the user turned it off in Task Manager.
    get: () => app.getLoginItemSettings().executableWillLaunchAtLogin,
    set: (on) => {
      app.setLoginItemSettings({ openAtLogin: on, name: APP_ID })
    }
  },
  setClickThrough(window, on) {
    if (on) window.setIgnoreMouseEvents(true, { forward: true })
    else window.setIgnoreMouseEvents(false)
  },
  isFullscreenActive
}
