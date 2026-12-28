import { _electron, expect, test, type ElectronApplication } from '@playwright/test'
import electronPath from 'electron'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { APP_NAME } from '../../src/shared/app-config'

const appRoot = resolve(import.meta.dirname, '../..')
// Ubuntu blocks Chromium's sandbox for unpackaged apps. Windows is unaffected.
const args = process.platform === 'linux' ? ['--no-sandbox', appRoot] : [appRoot]

let userData: string
let env: Record<string, string>
let companion: ElectronApplication

test.beforeEach(async () => {
  userData = await mkdtemp(join(tmpdir(), 'companion-e2e-'))
  const inherited = Object.entries(process.env).filter(
    (entry): entry is [string, string] => entry[1] !== undefined
  )
  env = { ...Object.fromEntries(inherited), COMPANION_USER_DATA: userData }
  companion = await _electron.launch({ args, env })
  await expect
    .poll(() => companion.evaluate(({ app }) => app.isReady()), { message: 'app is ready' })
    .toBe(true)
})

test.afterEach(async () => {
  await companion.close()
  await rm(userData, { recursive: true, force: true })
})

test('starts without opening a window', async () => {
  const state = await companion.evaluate(({ app, BrowserWindow }) => ({
    name: app.getName(),
    windows: BrowserWindow.getAllWindows().length
  }))
  expect(state).toEqual({ name: APP_NAME, windows: 0 })
})

test('a second launch exits and leaves the first running', async () => {
  const second = spawn(electronPath as unknown as string, args, { env, stdio: 'ignore' })
  const [exitCode] = (await once(second, 'exit')) as [number | null]
  expect(exitCode).toBe(0)
  expect(await companion.evaluate(({ app }) => app.isReady())).toBe(true)
})

test('the companion page loads through the sandboxed preload, and closing it keeps the app alive', async () => {
  const opened = companion.waitForEvent('window')
  await companion.evaluate(async ({ BrowserWindow }, root) => {
    const window = new BrowserWindow({
      show: false,
      webPreferences: {
        preload: `${root}/out/preload/index.cjs`,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true
      }
    })
    await window.loadFile(`${root}/out/renderer/companion/index.html`)
  }, appRoot)
  const page = await opened
  await expect(page.getByRole('heading', { name: APP_NAME })).toBeAttached()
  expect(await page.evaluate(() => 'require' in globalThis)).toBe(false)

  await page.close()
  await expect
    .poll(() => companion.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length))
    .toBe(0)
  expect(await companion.evaluate(({ app }) => app.isReady())).toBe(true)
})
