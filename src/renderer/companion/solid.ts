import { pixelAt } from './pixel-at'

/** Fainter than this counts as empty, so soft edges and shadows do not block clicks. */
const MIN_ALPHA = 64

let probe: CanvasRenderingContext2D | null = null

function isVideoSolidAt(video: HTMLVideoElement, clientX: number, clientY: number): boolean {
  const box = video.getBoundingClientRect()
  const clip = { width: video.videoWidth, height: video.videoHeight }
  if (clip.width === 0 || clip.height === 0) return false
  const pixel = pixelAt(box, clip, clientX - box.left, clientY - box.top)
  if (!pixel) return false
  if (!probe) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    probe = canvas.getContext('2d', { willReadFrequently: true })
  }
  if (!probe) return false
  probe.clearRect(0, 0, 1, 1)
  probe.drawImage(video, pixel.x, pixel.y, 1, 1, 0, 0, 1, 1)
  return (probe.getImageData(0, 0, 1, 1).data[3] ?? 0) >= MIN_ALPHA
}

/** True over the speech bubble or a visible part of the character, not the space around it. */
export function isSolidAt(event: MouseEvent): boolean {
  if (!(event.target instanceof Element)) return false
  if (event.target.closest('[data-solid]')) return true
  const video = event.target
    .closest('[data-clips]')
    ?.querySelector<HTMLVideoElement>('video[data-visible=true]')
  return video ? isVideoSolidAt(video, event.clientX, event.clientY) : false
}
