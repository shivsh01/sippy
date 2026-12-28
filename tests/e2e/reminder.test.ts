import { expect, test, type ElectronApplication } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { withCompanion } from './helpers'

const windowCount = (companion: ElectronApplication) =>
  companion.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)

async function savedSchedule(userData: string) {
  const file = await readFile(join(userData, 'config.json'), 'utf8')
  return (JSON.parse(file) as { schedule: { dueAt: number; kind: string } }).schedule
}

test('"Drank it" closes the window and plans the next interval', async () => {
  await withCompanion(['--interval-seconds=2'], async (companion, userData) => {
    const page = await companion.waitForEvent('window')
    await expect(page.getByRole('img', { name: 'Water drop character' })).toBeVisible()
    // The bubble waits until the character has walked in.
    await expect(page.getByRole('button', { name: 'Drank it' })).toBeHidden()

    const window = await companion.evaluate(({ BrowserWindow, screen }) => {
      const [win] = BrowserWindow.getAllWindows()
      if (!win) throw new Error('No companion window')
      const { x, y, width, height } = win.getBounds()
      const { workArea } = screen.getPrimaryDisplay()
      return {
        visible: win.isVisible(),
        focused: win.isFocused(),
        focusable: win.isFocusable(),
        onTop: win.isAlwaysOnTop(),
        gapRight: workArea.x + workArea.width - (x + width),
        gapBottom: workArea.y + workArea.height - (y + height)
      }
    })
    expect(window).toEqual({
      visible: true,
      focused: false,
      focusable: false,
      onTop: true,
      gapRight: 0,
      gapBottom: 0
    })
    expect(await page.evaluate(() => 'require' in globalThis)).toBe(false)

    await page.getByRole('button', { name: 'Drank it' }).click()
    expect((await savedSchedule(userData)).kind).toBe('interval')
    await page.waitForEvent('close')
    expect(await companion.evaluate(({ app }) => app.isReady())).toBe(true)
  })
})

test('"Later" brings the character back after the snooze', async () => {
  await withCompanion(
    ['--interval-seconds=1', '--snooze-seconds=4'],
    async (companion, userData) => {
      const first = await companion.waitForEvent('window')
      const closed = first.waitForEvent('close')
      await first.getByRole('button', { name: 'Later' }).click()
      expect((await savedSchedule(userData)).kind).toBe('snooze')
      const second = companion.waitForEvent('window')
      await closed
      expect(await windowCount(companion)).toBe(0)
      await expect((await second).getByRole('button', { name: 'Later' })).toBeVisible()
    }
  )
})

test('a crashed page is cleaned up and counts as "Later"', async () => {
  await withCompanion(['--interval-seconds=1'], async (companion, userData) => {
    const page = await companion.waitForEvent('window')
    await expect(page.getByRole('button', { name: 'Later' })).toBeVisible()
    await companion.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.webContents.forcefullyCrashRenderer()
    })
    await expect.poll(() => windowCount(companion)).toBe(0)
    expect((await savedSchedule(userData)).kind).toBe('snooze')
  })
})

test('quitting during a reminder leaves it due for the next start', async () => {
  await withCompanion(['--interval-seconds=1'], async (companion, userData) => {
    const page = await companion.waitForEvent('window')
    await expect(page.getByRole('button', { name: 'Later' })).toBeVisible()
    await companion.close()
    const schedule = await savedSchedule(userData)
    expect(schedule.kind).toBe('interval')
    expect(schedule.dueAt).toBeLessThan(Date.now())
  })
})
