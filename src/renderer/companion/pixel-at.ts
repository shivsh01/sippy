interface Size {
  width: number
  height: number
}

/**
 * Finds the video pixel under a point in its box. Clips keep their shape and
 * sit in the bottom-right corner. Returns undefined outside the picture.
 */
export function pixelAt(box: Size, clip: Size, x: number, y: number) {
  const scale = Math.min(box.width / clip.width, box.height / clip.height)
  const pixel = {
    x: Math.floor((x - (box.width - clip.width * scale)) / scale),
    y: Math.floor((y - (box.height - clip.height * scale)) / scale)
  }
  const inside = pixel.x >= 0 && pixel.y >= 0 && pixel.x < clip.width && pixel.y < clip.height
  return inside ? pixel : undefined
}
