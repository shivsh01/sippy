import type { Platform } from './types'

export const windowsPlatform: Platform = {
  id: 'windows',
  trayIconFile: 'icon.ico',
  // Tool windows stay out of Alt+Tab.
  companionWindowOptions: { type: 'toolbar', thickFrame: false, roundedCorners: false },
  setClickThrough(window, on) {
    if (on) window.setIgnoreMouseEvents(true, { forward: true })
    else window.setIgnoreMouseEvents(false)
  }
}
