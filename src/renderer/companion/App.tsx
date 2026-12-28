import { useEffect, useReducer } from 'react'
import { nextPhase } from './phase'
import { PlaceholderCharacter } from './PlaceholderCharacter'
import { SpeechBubble } from './SpeechBubble'
import { useSolidAreas } from './use-solid-areas'

export function App() {
  const [phase, dispatch] = useReducer(nextPhase, 'offstage')
  useSolidAreas()

  useEffect(() => {
    const stopListening = window.companion.onCue(dispatch)
    window.companion.send({ type: 'ready' })
    return stopListening
  }, [])

  useEffect(() => {
    if (phase === 'gone') window.companion.send({ type: 'finished' })
  }, [phase])

  if (phase === 'offstage' || phase === 'gone') return null

  return (
    <main className="flex h-screen flex-col items-end justify-end overflow-hidden pr-4 select-none">
      {phase === 'talk' && (
        <SpeechBubble
          onAnswer={(answer) => {
            window.companion.send({ type: 'answer', answer })
          }}
        />
      )}
      <div
        className={`walker walker-${phase}`}
        onAnimationEnd={(event) => {
          // Ignore animations inside the character.
          if (event.target === event.currentTarget) dispatch('walkEnded')
        }}
      >
        <PlaceholderCharacter walking={phase !== 'talk'} />
      </div>
    </main>
  )
}
