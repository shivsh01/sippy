import { _electron, type ElectronApplication } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const appRoot = resolve(import.meta.dirname, '../..')
// Ubuntu blocks Chromium's sandbox for unpackaged apps. Windows is unaffected.
export const baseArgs = process.platform === 'linux' ? ['--no-sandbox', appRoot] : [appRoot]

export function testEnv(userData: string): Record<string, string> {
  const inherited = Object.entries(process.env).filter(
    (entry): entry is [string, string] => entry[1] !== undefined
  )
  return { ...Object.fromEntries(inherited), COMPANION_USER_DATA: userData }
}

/** Runs `use` with a private data folder that is deleted afterwards. */
export async function withUserData(use: (userData: string) => Promise<void>): Promise<void> {
  const userData = await mkdtemp(join(tmpdir(), 'companion-e2e-'))
  try {
    await use(userData)
  } finally {
    // Windows can hold on to files for a moment after the app has closed.
    await rm(userData, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  }
}

export async function withCompanion(
  args: string[],
  use: (companion: ElectronApplication, userData: string) => Promise<void>,
  extraEnv: Record<string, string> = {}
): Promise<void> {
  await withUserData(async (userData) => {
    const companion = await _electron.launch({
      args: [...baseArgs, ...args],
      env: { ...testEnv(userData), ...extraEnv }
    })
    try {
      await use(companion, userData)
    } finally {
      await companion.close()
    }
  })
}
