export type Answer = 'drank' | 'later'

/** Sent by the companion page to the main process. */
export type CompanionMessage =
  | { type: 'ready' }
  | { type: 'answer'; answer: Answer }
  | { type: 'finished' }
  /** Whether the pointer is over something clickable, such as the speech bubble. */
  | { type: 'pointer'; overSolid: boolean }
  /** The user picked the character up, or let go of it. */
  | { type: 'drag'; active: boolean }

/** Sent by the main process to the companion page. After `celebrate` it also leaves. */
export type Cue = 'enter' | 'celebrate' | 'leave'

export const MESSAGE_CHANNEL = 'companion:message'
export const CUE_CHANNEL = 'companion:cue'
export const SETUP_CHANNEL = 'companion:setup'

/** Rebuilds a message from untrusted input. Returns undefined if it is not valid. */
export function parseCompanionMessage(raw: unknown): CompanionMessage | undefined {
  if (typeof raw !== 'object' || raw === null || !('type' in raw)) return undefined
  switch (raw.type) {
    case 'ready':
    case 'finished':
      return { type: raw.type }
    case 'answer':
      if ('answer' in raw && (raw.answer === 'drank' || raw.answer === 'later')) {
        return { type: 'answer', answer: raw.answer }
      }
      return undefined
    case 'pointer':
      if ('overSolid' in raw && typeof raw.overSolid === 'boolean') {
        return { type: 'pointer', overSolid: raw.overSolid }
      }
      return undefined
    case 'drag':
      if ('active' in raw && typeof raw.active === 'boolean') {
        return { type: 'drag', active: raw.active }
      }
      return undefined
    default:
      return undefined
  }
}
