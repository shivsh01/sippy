import { useEffect, useRef, useState } from 'react'
import { CLIP_NAMES, type ClipName } from '../../shared/character'
import type { Phase } from './phase'
import type { ClipUrls } from './use-character'

/** How often the talk clip plays before the character settles into idle. */
const TALK_PLAYS = 2
const LOAD_TIMEOUT_MS = 8000
/** How many screen refreshes the old and new clip are both shown for. */
const OVERLAP_PAINTS = 3

interface Props {
  urls: ClipUrls
  phase: Phase
  /** Shows one still picture instead of playing. */
  still: boolean
  /** All clips can play. */
  onReady: () => void
  /** A clip is damaged or cannot be decoded. */
  onFail: () => void
  onActEnded: () => void
}

/**
 * Every clip is loaded up front in its own stacked <video>. On a change, the old
 * clip holds its last frame until the new one is on screen. A video that turns
 * visible is only painted a frame or two later, so for that moment both are shown.
 * Without the overlap the character flickers at every change.
 */
export function VideoCharacter({ urls, phase, still, onReady, onFail, onActEnded }: Props) {
  const names = CLIP_NAMES.filter((name) => urls[name] !== undefined)
  const clipCount = names.length
  const videos = useRef(new Map<ClipName, HTMLVideoElement>())
  const loaded = useRef(new Set<ClipName>())
  const talkPlays = useRef(0)
  const [visible, setVisible] = useState<readonly ClipName[]>([])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (loaded.current.size < clipCount) onFail()
    }, LOAD_TIMEOUT_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [onFail, clipCount])

  useEffect(() => {
    if (still || phase === 'offstage' || phase === 'gone') return
    const video = videos.current.get(phase)
    if (!video) return
    talkPlays.current = 0
    let paint = 0
    const frame = video.requestVideoFrameCallback(() => {
      setVisible((before) => [...before.filter((name) => name !== phase), phase])
      let paintsLeft = OVERLAP_PAINTS
      const onPaint = () => {
        paintsLeft -= 1
        if (paintsLeft > 0) {
          paint = requestAnimationFrame(onPaint)
          return
        }
        setVisible([phase])
        for (const other of videos.current.values()) if (other !== video) other.pause()
      }
      paint = requestAnimationFrame(onPaint)
    })
    play(video)
    return () => {
      video.cancelVideoFrameCallback(frame)
      cancelAnimationFrame(paint)
    }
  }, [phase, still])

  return (
    <div
      data-clips
      className="relative h-[320px] w-[360px] cursor-grab"
      role="img"
      aria-label="Video character"
    >
      {names.map((name) => (
        <video
          key={name}
          ref={(element) => {
            if (element) videos.current.set(name, element)
            else videos.current.delete(name)
          }}
          src={urls[name]}
          data-clip={name}
          data-visible={still ? name === 'idle' && phase !== 'offstage' : visible.includes(name)}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain object-bottom-right opacity-0 data-[visible=true]:opacity-100"
          preload="auto"
          muted
          playsInline
          disablePictureInPicture
          loop={name === 'idle'}
          onCanPlayThrough={() => {
            if (loaded.current.has(name)) return
            loaded.current.add(name)
            if (loaded.current.size === clipCount) onReady()
          }}
          onError={onFail}
          onEnded={(event) => {
            if (name !== phase) return
            talkPlays.current += 1
            if (name === 'talk' && talkPlays.current < TALK_PLAYS) play(event.currentTarget)
            else onActEnded()
          }}
        />
      ))}
    </div>
  )
}

function play(video: HTMLVideoElement): void {
  video.currentTime = 0
  // Pausing a clip that is just starting rejects this promise. That is expected
  // when the character is told to leave early.
  video.play().catch(() => undefined)
}
