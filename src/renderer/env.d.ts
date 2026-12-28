/// <reference types="vite/client" />
import type { CompanionBridge } from '../shared/bridge'
import type { SettingsBridge } from '../shared/settings-bridge'

declare global {
  interface Window {
    /** Only on the companion page. */
    readonly companion: CompanionBridge
    /** Only on the settings page. */
    readonly settingsApi: SettingsBridge
  }
}
