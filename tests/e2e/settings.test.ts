import { _electron, expect, test, type ElectronApplication, type Page } from '@playwright/test'
import { spawn } from 'node:child_process'
import electronPath from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { dayKey } from '../../src/main/sip-log'
import { baseArgs, testEnv, withCompanion, withUserData } from './helpers'

const fixtures = resolve(import.meta.dirname, '../fixtures/characters')

/** Starting the app a second time opens the settings of the first one. */
async function openSettings(companion: ElectronApplication, userData: string): Promise<Page> {
  await expect.poll(() => companion.evaluate(({ app }) => app.isReady())).toBe(true)
  const opened = companion.waitForEvent('window', (page) => page.url().includes('settings'))
  spawn(electronPath as unknown as string, baseArgs, { env: testEnv(userData), stdio: 'ignore' })
  return opened
}

const saved = async (userData: string) =>
  JSON.parse(await readFile(join(userData, 'config.json'), 'utf8')) as Record<string, unknown>

test('all settings survive a restart', async () => {
  await withUserData(async (userData) => {
    const launch = () => _electron.launch({ args: baseArgs, env: testEnv(userData) })

    const first = await launch()
    let page = await openSettings(first, userData)
    await page.getByText('90 min').click()
    await page.getByRole('switch', { name: /working hours/ }).click()
    await page.getByLabel('From').fill('22:00')
    await page.getByLabel('To', { exact: true }).fill('06:00')
    await page.getByRole('button', { name: 'Raise the goal' }).click()
    await page.getByRole('button', { name: 'Raise the goal' }).click()
    await page.getByLabel('Message').fill('Time to hydrate')
    await page.getByRole('switch', { name: /Sound/ }).click()
    await page.getByRole('switch', { name: /Reduced animation/ }).click()
    await page.getByRole('button', { name: 'Pause for 1 hour' }).click()
    await expect(page.getByRole('status')).toContainText('Paused until')
    await first.close()

    const second = await launch()
    page = await openSettings(second, userData)
    await expect(page.getByRole('radio', { name: '90 min' })).toBeChecked()
    await expect(page.getByRole('switch', { name: /working hours/ })).toBeChecked()
    await expect(page.getByLabel('From')).toHaveValue('22:00')
    await expect(page.getByLabel('To', { exact: true })).toHaveValue('06:00')
    await expect(page.getByText('10 sips', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Message')).toHaveValue('Time to hydrate')
    await expect(page.getByRole('switch', { name: /Sound/ })).toBeChecked()
    await expect(page.getByRole('switch', { name: /Reduced animation/ })).toBeChecked()
    await expect(page.getByRole('status')).toContainText('Paused until')
    await second.close()
  })
})

test('"Drank it" shows up in today’s count, the chart and the streak', async () => {
  await withUserData(async (userData) => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    await writeFile(
      join(userData, 'config.json'),
      JSON.stringify({
        settings: { dailyGoal: 1 },
        sips: { [dayKey(yesterday.getTime())]: { count: 1, goal: 1 } }
      })
    )
    const companion = await _electron.launch({
      args: [...baseArgs, '--interval-seconds=3'],
      env: testEnv(userData)
    })
    const character = companion.waitForEvent('window', (page) => page.url().includes('companion'))
    const settings = await openSettings(companion, userData)
    await expect(settings.getByText('Streak: 1 day', { exact: false })).toBeVisible()
    await expect(settings.getByRole('listitem', { name: 'Today: 0 of 1' })).toBeVisible()
    await (await character).getByRole('button', { name: 'Drank it' }).click()
    await expect(settings.getByRole('listitem', { name: 'Today: 1 of 1' })).toBeVisible()
    await expect(settings.getByText('Streak: 2 days · Best: 2 days')).toBeVisible()
    await companion.close()
  })
})

test('the character says the user’s own message, or the usual one', async () => {
  await withCompanion(
    ['--interval-seconds=4', '--snooze-seconds=1'],
    async (companion, userData) => {
      const settings = await openSettings(companion, userData)
      const field = settings.getByLabel('Message')
      const nextReminder = () =>
        companion.waitForEvent('window', (page) => page.url().includes('companion'))

      let reminder = nextReminder()
      await field.pressSequentially('Water break, champ! 💧')
      await expect(field).toHaveValue('Water break, champ! 💧')
      let character = await reminder
      await expect(character.getByText('Water break, champ! 💧')).toBeVisible()

      reminder = nextReminder()
      await field.fill('')
      await character.getByRole('button', { name: 'Later' }).click()
      character = await reminder
      await expect(character.getByText('Psst… time for a sip of water!')).toBeVisible()
    }
  )
})

test('a pause holds reminders until it is lifted', async () => {
  await withCompanion(['--interval-seconds=4'], async (companion, userData) => {
    const settings = await openSettings(companion, userData)
    await settings.getByRole('button', { name: 'Pause for 1 hour' }).click()
    await expect(settings.getByRole('status')).toContainText('Paused until')
    await settings.waitForTimeout(5000)
    expect(companion.windows()).toHaveLength(1)
    const character = companion.waitForEvent('window')
    await settings.getByRole('button', { name: 'Resume' }).click()
    expect((await character).url()).toContain('companion')
  })
})

test('the character can be dragged, remembers its spot, and can be reset', async () => {
  await withCompanion(
    ['--interval-seconds=1'],
    async (companion, userData) => {
      const page = await companion.waitForEvent('window')
      await expect(page.getByRole('button', { name: 'Later' })).toBeVisible()
      const bounds = () =>
        companion.evaluate(({ BrowserWindow }) => {
          const window = BrowserWindow.getAllWindows().find((w) => !w.isFocusable())
          if (!window) throw new Error('No companion window')
          return window.getBounds()
        })
      const start = await bounds()
      // The test mouse is not the system cursor, so give the app a cursor it can follow.
      const moveCursor = (x: number, y: number) =>
        companion.evaluate(
          ({ screen }, point) => {
            screen.getCursorScreenPoint = () => point
          },
          { x, y }
        )

      // Empty space beside the character does not start a drag.
      await moveCursor(1000, 700)
      await page.mouse.move(20, 300)
      await page.mouse.down()
      await moveCursor(700, 500)
      await page.waitForTimeout(150)
      await page.mouse.up()
      expect(await bounds()).toEqual(start)

      await moveCursor(1000, 700)
      await page.mouse.move(270, 380)
      await page.mouse.down()
      await expect
        .poll(async () => {
          // Not further left: there the window would cover the idle system cursor.
          await moveCursor(800, 500)
          return bounds()
        })
        .toEqual({ ...start, x: start.x - 200, y: start.y - 200 })
      await page.mouse.up()
      await expect.poll(() => saved(userData)).toMatchObject({ place: { right: 200, bottom: 200 } })

      // Once let go, it stays put.
      const dropped = await bounds()
      await moveCursor(1000, 700)
      await page.waitForTimeout(150)
      expect(await bounds()).toEqual(dropped)

      const settings = await openSettings(companion, userData)
      await settings.getByRole('button', { name: 'Reset' }).click()
      await expect.poll(bounds).toEqual(start)
      await expect(settings.getByRole('button', { name: 'Reset' })).toBeDisabled()
    },
    { COMPANION_CHARACTERS: fixtures }
  )
})

test('reduced animation shows a still character and still leaves', async () => {
  await withUserData(async (userData) => {
    await writeFile(
      join(userData, 'config.json'),
      JSON.stringify({ settings: { reducedAnimation: true } })
    )
    const companion = await _electron.launch({
      args: [...baseArgs, '--interval-seconds=1'],
      env: { ...testEnv(userData), COMPANION_CHARACTERS: fixtures }
    })
    const page = await companion.waitForEvent('window')
    await expect(page.getByRole('button', { name: 'Later' })).toBeVisible()
    const playing = await page
      .locator('video')
      .evaluateAll((all) => all.filter((video) => !(video as HTMLVideoElement).paused).length)
    expect(playing).toBe(0)
    await expect(page.locator('video[data-visible=true]')).toHaveAttribute('data-clip', 'idle')
    const closed = page.waitForEvent('close')
    await page.getByRole('button', { name: 'Later' }).click()
    await closed
    await companion.close()
  })
})

test('says why the clips are not used', async () => {
  await withCompanion([], async (companion, userData) => {
    const settings = await openSettings(companion, userData)
    await expect(settings.getByText('walk-in.webm was not found')).toBeVisible()
  })
})
