import { fallbackPlatform } from './fallback'
import type { Platform } from './types'
import { windowsPlatform } from './windows'

export type { Platform } from './types'

export function selectPlatform(os: NodeJS.Platform): Platform {
  return os === 'win32' ? windowsPlatform : fallbackPlatform
}
