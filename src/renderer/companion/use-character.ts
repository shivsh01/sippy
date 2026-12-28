import { useCallback, useEffect, useState } from 'react'
import type { CompanionSetup } from '../../shared/bridge'
import { OPTIONAL_CLIPS, type ClipData, type PerClip } from '../../shared/character'
import { DEFAULT_MESSAGE } from '../../shared/settings'

export type ClipUrls = PerClip<string>
export type Options = Omit<CompanionSetup, 'clips'>

export type Character =
  { kind: 'loading' } | { kind: 'placeholder' } | { kind: 'video'; urls: ClipUrls }

function createUrls(clips: ClipData): ClipUrls {
  const url = (clip: Uint8Array<ArrayBuffer>) =>
    URL.createObjectURL(new Blob([clip], { type: 'video/webm' }))
  const urls: ClipUrls = {
    walkIn: url(clips.walkIn),
    idle: url(clips.idle),
    talk: url(clips.talk),
    walkOut: url(clips.walkOut)
  }
  for (const name of OPTIONAL_CLIPS) {
    const clip = clips[name]
    if (clip) urls[name] = url(clip)
  }
  return urls
}

/** Loads the video character, or settles on the placeholder if that is not possible. */
export function useCharacter() {
  const [character, setCharacter] = useState<Character>({ kind: 'loading' })
  const [options, setOptions] = useState<Options>({
    message: DEFAULT_MESSAGE,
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
