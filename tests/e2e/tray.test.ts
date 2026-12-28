import { expect, test } from '@playwright/test'
import electronPath from 'electron'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const appRoot = resolve(import.meta.dirname, '../..')
const args = process.platform === 'linux' ? ['--no-sandbox', appRoot] : [appRoot]

// Playwright attaches too late to see startup logs, so this reads the process output directly.
test('creates the tray icon on startup', async () => {
  const userData = await mkdtemp(join(tmpdir(), 'companion-e2e-'))
  const companion = spawn(electronPath as unknown as string, args, {
    env: { ...process.env, COMPANION_USER_DATA: userData },
    stdio: ['ignore', 'pipe', 'ignore']
  })
  let output = ''
  companion.stdout.on('data', (chunk: Buffer) => (output += chunk.toString()))
  const exited = new Promise((done) => companion.once('exit', done))
  try {
    // Logged only after the Tray object was created with its icon.
    await expect.poll(() => output, { timeout: 10_000 }).toContain('tray ready')
  } finally {
    // SIGKILL, because the startup error dialog ignores a polite request.
    companion.kill('SIGKILL')
    await exited
    await rm(userData, { recursive: true, force: true })
  }
})
