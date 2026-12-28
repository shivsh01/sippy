import type { CompanionMessage, Cue } from './companion-messages'

/** Everything the preload script exposes to a renderer, as `window.companion`. */
export interface CompanionBridge {
  readonly appName: string
  send: (message: CompanionMessage) => void
  /** Returns a function that stops listening. */
  onCue: (listener: (cue: Cue) => void) => () => void
}
