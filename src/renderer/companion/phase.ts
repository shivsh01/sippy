import type { Cue } from '../../shared/companion-messages'

export type Phase = 'offstage' | 'walkIn' | 'talk' | 'idle' | 'walkOut' | 'gone'

/** Cues come from the main process. `actEnded` means the current animation has finished. */
export type PhaseEvent = Cue | 'actEnded'

export function nextPhase(phase: Phase, event: PhaseEvent): Phase {
  switch (event) {
    case 'enter':
      return phase === 'offstage' ? 'walkIn' : phase
    case 'leave':
      return phase === 'gone' ? phase : 'walkOut'
    case 'actEnded':
      if (phase === 'walkIn') return 'talk'
      if (phase === 'talk') return 'idle'
      return phase === 'walkOut' ? 'gone' : phase
  }
}
