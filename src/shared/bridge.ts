import type { ClipData } from './character'
import type { CompanionMessage, Cue } from './companion-messages'

/** What the companion page needs to know before the character walks in. */
export interface CompanionSetup {
  /** Undefined when there are no usable clips. */
  clips: ClipData | undefined
  /** What the character says. */
  message: string
  sound: boolean
  reducedAnimation: boolean
  /** Away from the screen edge, the character fades in instead of appearing from nowhere. */
  fadeEdge: boolean
}

/** Exposed to the companion page as `window.companion`. */
export interface CompanionBridge {
  readonly appName: string
  getSetup: () => Promise<CompanionSetup>
  send: (message: CompanionMessage) => void
  /** Returns a function that stops listening. */
  onCue: (listener: (cue: Cue) => void) => () => void
}
