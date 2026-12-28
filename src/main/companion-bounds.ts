import type { Rectangle } from 'electron'

const SIZE = { width: 340, height: 400 }

/** Bottom-right corner of the work area, which leaves out the taskbar. */
export function companionBounds(workArea: Rectangle): Rectangle {
  return {
    ...SIZE,
    x: workArea.x + workArea.width - SIZE.width,
    y: workArea.y + workArea.height - SIZE.height
  }
}
