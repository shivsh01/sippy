/**
 * Starts a drag. The main process moves the window until the button is released.
 * Any sign of a release ends it, so the character can never stick to the cursor.
 */
export function startDrag(element: Element, pointerId: number): void {
  const listening = new AbortController()
  const end = () => {
    if (listening.signal.aborted) return
    listening.abort()
    window.companion.send({ type: 'drag', active: false })
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, end, { signal: listening.signal })
  }
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.buttons === 0) end()
    },
    { signal: listening.signal }
  )
  // Keeps events coming when the cursor gets ahead of the window.
  element.setPointerCapture(pointerId)
  window.companion.send({ type: 'drag', active: true })
}
