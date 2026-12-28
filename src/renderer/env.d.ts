/// <reference types="vite/client" />
import type { CompanionBridge } from '../shared/bridge'

declare global {
  interface Window {
    readonly companion: CompanionBridge
  }
}
