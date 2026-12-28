import type { Cue } from '../../shared/companion-messages'

export type Phase =
  'offstage' | 'walkIn' | 'wave' | 'talk' | 'idle' | 'celebrate' | 'walkOut' | 'gone'

/** Cues come from the main process. `actEnded` means the current animation has finished. */
export type PhaseEvent = Cue | 'actEnded'

const AFTER: Record<Phase, Phase> = {
  offstage: 'offstage',
  walkIn: 'wave',
  wave: 'talk',
  talk: 'idle',
  idle: 'idle',
  celebrate: 'walkOut',
  walkOut: 'gone',
  gone: 'gone'
}

export function nextPhase(phase: Phase, event: PhaseEvent): Phase {
  switch (event) {
    case 'enter':
      return phase === 'offstage' ? 'walkIn' : phase
    case 'celebrate':
      return phase === 'gone' ? phase : 'celebrate'
    case 'leave':
      return phase === 'gone' ? phase : 'walkOut'
    case 'actEnded':
      return AFTER[phase]
  }
}
