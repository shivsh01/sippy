import { useCallback, useEffect, useState } from 'react'
import type { CompanionSetup } from '../../shared/bridge'
import type { ClipData, ClipName } from '../../shared/character'

export type ClipUrls = Record<ClipName, string>
export type Options = Omit<CompanionSetup, 'clips'>

export type Character =
  { kind: 'loading' } | { kind: 'placeholder' } | { kind: 'video'; urls: ClipUrls }

function createUrls(clips: ClipData): ClipUrls {
  const url = (name: ClipName) =>
    URL.createObjectURL(new Blob([clips[name]], { type: 'video/webm' }))
  return { walkIn: url('walkIn'), idle: url('idle'), talk: url('talk'), walkOut: url('walkOut') }
}

/** Loads the video character, or settles on the placeholder if that is not possible. */
export function useCharacter() {
  const [character, setCharacter] = useState<Character>({ kind: 'loading' })
  const [options, setOptions] = useState<Options>({
    sound: false,
    reducedAnimation: false,
    fadeEdge: false
  })

  const showPlaceholder = useCallback(() => {
    setCharacter({ kind: 'placeholder' })
  }, [])

  useEffect(() => {
    let active = true
    let urls: ClipUrls | undefined
    window.companion
      .getSetup()
      .then(({ clips, ...rest }) => {
        if (!active) return
        setOptions(rest)
        if (clips) {
          urls = createUrls(clips)
          setCharacter({ kind: 'video', urls })
        } else {
          showPlaceholder()
        }
      })
      .catch(showPlaceholder)
    return () => {
      active = false
      for (const url of Object.values(urls ?? {})) URL.revokeObjectURL(url)
    }
  }, [showPlaceholder])

  return { character, options, showPlaceholder }
}
