import { expect, test } from 'vitest'
import {
  boundsFor,
  boundsWhileDragging,
  COMPANION_SIZE,
  parsePlace,
  placeOf
} from '../../src/main/companion-place'
import { pixelAt } from '../../src/renderer/companion/pixel-at'

const main = { id: 1, workArea: { x: 0, y: 0, width: 1920, height: 1040 } }
// To the left of the main monitor, so it has negative coordinates.
const side = { id: 2, workArea: { x: -1280, y: 200, width: 1280, height: 680 } }
const both = [main, side]
const { width, height } = COMPANION_SIZE

test('starts in the bottom-right corner of the primary display', () => {
  expect(boundsFor(undefined, both, main)).toEqual({
    x: 1920 - width,
    y: 1040 - height,
    width,
    height
  })
})

test('returns to the saved spot on the second monitor', () => {
  const bounds = { x: -1000, y: 300, width, height }
  expect(boundsFor(placeOf(bounds, side), both, main)).toEqual(bounds)
})

test('uses the primary display when the saved monitor is gone', () => {
  const place = placeOf({ x: -1000, y: 300, width, height }, side)
  const bounds = boundsFor(place, [main], main)
  expect(bounds.x).toBeGreaterThanOrEqual(0)
  expect(bounds.x + width).toBeLessThanOrEqual(1920)
})

test('stays on screen after the resolution drops', () => {
  const place = placeOf({ x: 10, y: 10, width, height }, main)
  const small = { id: 1, workArea: { x: 0, y: 0, width: 1280, height: 680 } }
  expect(boundsFor(place, [small], small)).toMatchObject({ x: 0, y: 0 })
})

test('dragging follows the cursor but stops at the edges', () => {
  const grabbedAt = { x: 100, y: 200 }
  const drag = (x: number, y: number) => boundsWhileDragging({ x, y }, grabbedAt, main.workArea)
  expect(drag(700, 500)).toMatchObject({ x: 600, y: 300 })
  expect(drag(0, 0)).toMatchObject({ x: 0, y: 0 })
  expect(drag(1919, 1039)).toMatchObject({ x: 1920 - width, y: 1040 - height })
})

test('ignores a damaged saved place', () => {
  expect(parsePlace({ displayId: 1, right: 2, bottom: 3 })).toEqual({
    displayId: 1,
    right: 2,
    bottom: 3
  })
  for (const bad of [null, 'x', {}, { displayId: 1, right: '2', bottom: 3 }]) {
    expect(parsePlace(bad)).toBeUndefined()
  }
})

test('finds the clip pixel under the cursor', () => {
  const box = { width: 360, height: 320 }
  expect(pixelAt(box, { width: 720, height: 640 }, 10, 20)).toEqual({ x: 20, y: 40 })
  // A square clip sits in the bottom-right corner, with empty space on its left.
  const square = { width: 320, height: 320 }
  expect(pixelAt(box, square, 20, 100)).toBeUndefined()
  expect(pixelAt(box, square, 40, 0)).toEqual({ x: 0, y: 0 })
  expect(pixelAt(box, square, 360, 100)).toBeUndefined()
})
