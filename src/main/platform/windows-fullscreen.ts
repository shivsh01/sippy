import type * as Koffi from 'koffi'
import { createRequire } from 'node:module'

/**
 * Values of QUERY_USER_NOTIFICATION_STATE that mean "do not disturb":
 * 1 screen saver or locked, 2 fullscreen app, 3 fullscreen Direct3D game,
 * 4 presentation mode.
 * Left out on purpose: 5 accepts notifications, 6 the first hour of a new
 * Windows account, and 7 a Store app, which need not be fullscreen.
 */
const BUSY_STATES = new Set([1, 2, 3, 4])

export function isBusyState(state: number): boolean {
  return BUSY_STATES.has(state)
}

type Query = (state: [number]) => number

let query: Query | undefined

function loadQuery(): Query {
  // Loaded on first use, so a problem here cannot stop the app from starting.
  const koffi = createRequire(import.meta.url)('koffi') as typeof Koffi
  const shell = koffi.load('shell32.dll')
  return shell.func('int __stdcall SHQueryUserNotificationState(_Out_ int *state)')
}

export function isFullscreenActive(): boolean {
  try {
    query ??= loadQuery()
    const state: [number] = [0]
    const result = query(state)
    return result === 0 && isBusyState(state[0])
  } catch (error) {
    // Better to show a reminder at a bad moment than never to show one again.
    console.error('Could not check for fullscreen apps:', error)
    return false
  }
}
