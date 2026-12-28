import { useCallback, useEffect, useReducer, useRef } from 'react'
import { playChime } from './chime'
import { startDrag } from './drag'
import { nextPhase } from './phase'
import { PlaceholderCharacter } from './PlaceholderCharacter'
import { isSolidAt } from './solid'
import { SpeechBubble } from './SpeechBubble'
import { useCharacter } from './use-character'
import { useSolidAreas } from './use-solid-areas'
import { VideoCharacter } from './VideoCharacter'

export function App() {
  const [phase, dispatch] = useReducer(nextPhase, 'offstage')
  const { character, options, showPlaceholder } = useCharacter()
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
    if (phase === 'talk' && options.sound) playChime()
    if (phase === 'gone') window.companion.send({ type: 'finished' })
  }, [phase, options.sound])

  // Waving and celebrating are extras: skip them without a clip, or when animation is reduced.
  const isExtra = phase === 'wave' || phase === 'celebrate'
  const skipsExtra =
    isExtra &&
    (options.reducedAnimation ||
      (character.kind === 'video' && character.urls[phase] === undefined))
  useEffect(() => {
    if (skipsExtra) actEnded()
  }, [skipsExtra, phase, actEnded])

  if (phase === 'gone') return null

  const settled = phase === 'talk' || phase === 'idle'
  const still = options.reducedAnimation

  return (
    <main className="flex h-screen flex-col items-end justify-end overflow-hidden select-none">
      {settled && (
        <SpeechBubble
          message={options.message}
          still={still}
          onAnswer={(answer) => {
            window.companion.send({ type: 'answer', answer })
          }}
        />
      )}
      <div
        className={`${options.fadeEdge && !settled ? 'fade-edge' : ''} ${still ? `still-${phase}` : ''}`}
        onPointerDown={(event) => {
          if (event.button !== 0 || !settled || !isSolidAt(event.nativeEvent)) return
          startDrag(event.currentTarget, event.pointerId)
        }}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) actEnded()
        }}
      >
        {character.kind === 'video' && (
          <VideoCharacter
            urls={character.urls}
            phase={phase}
            still={still}
            onReady={reportReady}
            onFail={showPlaceholder}
            onActEnded={actEnded}
          />
        )}
        {character.kind === 'placeholder' && phase !== 'offstage' && (
          <PlaceholderCharacter phase={phase} still={still} onActEnded={actEnded} />
        )}
      </div>
    </main>
  )
}
