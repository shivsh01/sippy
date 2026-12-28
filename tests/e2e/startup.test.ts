import { expect, test } from '@playwright/test'
import electronPath from 'electron'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { APP_NAME } from '../../src/shared/app-config'
import { baseArgs, testEnv, withCompanion, withUserData } from './helpers'

const electron = electronPath as unknown as string

test('starts without opening a window', async () => {
  await withCompanion([], async (companion) => {
    await expect.poll(() => companion.evaluate(({ app }) => app.isReady())).toBe(true)
    const state = await companion.evaluate(({ app, BrowserWindow }) => ({
      name: app.getName(),
      windows: BrowserWindow.getAllWindows().length
    }))
    expect(state).toEqual({ name: APP_NAME, windows: 0 })
  })
})

test('a second launch exits and leaves the first running', async () => {
  await withCompanion([], async (companion, userData) => {
    await expect.poll(() => companion.evaluate(({ app }) => app.isReady())).toBe(true)
    const second = spawn(electron, baseArgs, { env: testEnv(userData), stdio: 'ignore' })
    const [exitCode] = (await once(second, 'exit')) as [number | null]
    expect(exitCode).toBe(0)
    expect(await companion.evaluate(({ app }) => app.isReady())).toBe(true)
  })
})

// Playwright attaches too late to see startup logs, so this reads the process output directly.
test('creates the tray icon on startup', async () => {
  await withUserData(async (userData) => {
    const companion = spawn(electron, baseArgs, {
      env: testEnv(userData),
      stdio: ['ignore', 'pipe', 'ignore']
    })
    let output = ''
    companion.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()))
    const exited = once(companion, 'exit')
    try {
      // Logged only after the Tray object was created with its icon.
      await expect.poll(() => output, { timeout: 10_000 }).toContain('tray ready')
    } finally {
      // SIGKILL, because the startup error dialog ignores a polite request.
      companion.kill('SIGKILL')
      await exited
    }
  })
})
