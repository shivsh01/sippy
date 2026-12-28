import { useCallback, useEffect, useReducer, useRef } from 'react'
import { nextPhase } from './phase'
import { PlaceholderCharacter } from './PlaceholderCharacter'
import { SpeechBubble } from './SpeechBubble'
import { useCharacter } from './use-character'
import { useSolidAreas } from './use-solid-areas'
import { VideoCharacter } from './VideoCharacter'

export function App() {
  const [phase, dispatch] = useReducer(nextPhase, 'offstage')
  const [character, showPlaceholder] = useCharacter()
  const isReady = useRef(false)
  useSolidAreas()

  useEffect(() => window.companion.onCue(dispatch), [])

  // The main process shows the window and starts the walk once we are ready.
  const reportReady = useCallback(() => {
    if (isReady.current) return
    isReady.current = true
    window.companion.send({ type: 'ready' })
  }, [])
  const actEnded = useCallback(() => {
    dispatch('actEnded')
  }, [])

  useEffect(() => {
    if (character.kind === 'placeholder') reportReady()
  }, [character, reportReady])

  useEffect(() => {
    if (phase === 'gone') window.companion.send({ type: 'finished' })
  }, [phase])

  if (phase === 'gone') return null

  return (
    <main className="flex h-screen flex-col items-end justify-end overflow-hidden select-none">
      {(phase === 'talk' || phase === 'idle') && (
        <SpeechBubble
          onAnswer={(answer) => {
            window.companion.send({ type: 'answer', answer })
          }}
        />
      )}
      {character.kind === 'video' && (
        <VideoCharacter
          urls={character.urls}
          phase={phase}
          onReady={reportReady}
          onFail={showPlaceholder}
          onActEnded={actEnded}
        />
      )}
      {character.kind === 'placeholder' && phase !== 'offstage' && (
        <PlaceholderCharacter phase={phase} onActEnded={actEnded} />
      )}
    </main>
  )
}
