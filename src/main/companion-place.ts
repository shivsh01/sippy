import type { Point, Rectangle } from 'electron'

export const COMPANION_SIZE = { width: 360, height: 480 }

/** Where the user left the character, measured from the bottom-right of a display's work area. */
export interface Place {
  displayId: number
  right: number
  bottom: number
}

export interface DisplayArea {
  id: number
  workArea: Rectangle
}

export function parsePlace(raw: unknown): Place | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  const { displayId, right, bottom } = raw as Record<string, unknown>
  const isNumber = (value: unknown): value is number => Number.isFinite(value)
  if (!isNumber(displayId) || !isNumber(right) || !isNumber(bottom)) return undefined
  return { displayId, right, bottom }
}

function keepInside(position: Point, area: Rectangle): Rectangle {
  const { width, height } = COMPANION_SIZE
  const maxX = area.x + area.width - width
  const maxY = area.y + area.height - height
  // If the area is smaller than the window, the bottom-right corner wins.
  return {
    width,
    height,
    x: Math.round(Math.min(Math.max(position.x, area.x), maxX)),
    y: Math.round(Math.min(Math.max(position.y, area.y), maxY))
  }
}

/** Falls back to the primary display when the saved one is no longer connected. */
export function boundsFor(
  place: Place | undefined,
  displays: readonly DisplayArea[],
  primary: DisplayArea
): Rectangle {
  const { workArea } = displays.find((display) => display.id === place?.displayId) ?? primary
  return keepInside(
    {
      x: workArea.x + workArea.width - COMPANION_SIZE.width - (place?.right ?? 0),
      y: workArea.y + workArea.height - COMPANION_SIZE.height - (place?.bottom ?? 0)
    },
    workArea
  )
}

/** Moves the window with the cursor, but never off the display the cursor is on. */
export function boundsWhileDragging(cursor: Point, grabbedAt: Point, area: Rectangle): Rectangle {
  return keepInside({ x: cursor.x - grabbedAt.x, y: cursor.y - grabbedAt.y }, area)
}

export function placeOf(bounds: Rectangle, { id, workArea }: DisplayArea): Place {
  return {
    displayId: id,
    right: workArea.x + workArea.width - bounds.x - bounds.width,
    bottom: workArea.y + workArea.height - bounds.y - bounds.height
  }
}
