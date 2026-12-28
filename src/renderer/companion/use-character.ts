import { useCallback, useEffect, useState } from 'react'
import type { ClipName } from '../../shared/character'

export type ClipUrls = Record<ClipName, string>

export type Character =
  { kind: 'loading' } | { kind: 'placeholder' } | { kind: 'video'; urls: ClipUrls }

/** Loads the video character, or settles on the placeholder if that is not possible. */
export function useCharacter(): [character: Character, showPlaceholder: () => void] {
  const [character, setCharacter] = useState<Character>({ kind: 'loading' })

  const showPlaceholder = useCallback(() => {
    setCharacter({ kind: 'placeholder' })
  }, [])

  useEffect(() => {
    let active = true
    let urls: ClipUrls | undefined
    window.companion
      .loadCharacter()
      .then((clips) => {
        if (!active) return
        if (!clips) {
          showPlaceholder()
          return
        }
        const url = (name: ClipName) =>
          URL.createObjectURL(new Blob([clips[name]], { type: 'video/webm' }))
        urls = {
          walkIn: url('walkIn'),
          idle: url('idle'),
          talk: url('talk'),
          walkOut: url('walkOut')
        }
        setCharacter({ kind: 'video', urls })
      })
      .catch(showPlaceholder)
    return () => {
      active = false
      for (const url of Object.values(urls ?? {})) URL.revokeObjectURL(url)
    }
  }, [showPlaceholder])

  return [character, showPlaceholder]
}
