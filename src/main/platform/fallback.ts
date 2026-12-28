import type { Platform } from './types'

/** Lets the app run on Linux during development. */
export const fallbackPlatform: Platform = {
  id: 'fallback',
  trayIconFile: 'icon.png',
  companionWindowOptions: {},
  canUpdate: false,
  startAtLogin: undefined,
  setClickThrough() {
    // Linux cannot forward pointer moves. A click-through window would never
    // notice the pointer reaching a button, so here the window takes all clicks.
  },
  isFullscreenActive: () => false
}
