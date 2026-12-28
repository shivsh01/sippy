import type { Cue } from '../../shared/companion-messages'

export type Phase = 'offstage' | 'walkIn' | 'talk' | 'walkOut' | 'gone'

/** Cues come from the main process. `walkEnded` comes from the walking animation. */
export type PhaseEvent = Cue | 'walkEnded'

export function nextPhase(phase: Phase, event: PhaseEvent): Phase {
  switch (event) {
    case 'enter':
      return phase === 'offstage' ? 'walkIn' : phase
    case 'leave':
      return phase === 'gone' ? phase : 'walkOut'
    case 'walkEnded':
      if (phase === 'walkIn') return 'talk'
      return phase === 'walkOut' ? 'gone' : phase
  }
}
