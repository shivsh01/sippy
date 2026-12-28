import { expect, test, type Page } from '@playwright/test'
import { cp, mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { withCompanion, withUserData } from './helpers'

const fixtures = resolve(import.meta.dirname, '../fixtures/characters')
const video = (page: Page) => page.getByRole('img', { name: 'Video character' })
const placeholder = (page: Page) => page.getByRole('img', { name: 'Water drop character' })

test('plays the clips in order, with transparency and no blank frame', async () => {
  await withCompanion(
    // Long enough that the next reminder does not cut the goodbye short.
    ['--interval-seconds=6'],
    async (companion) => {
      const page = await companion.waitForEvent('window')
      // Checks every painted frame from the first visible clip onwards.
      await page.evaluate(() => {
        const seen: string[] = []
        const problems: string[] = []
        Object.assign(globalThis, { seen, problems })
        const check = () => {
          const shown = [...document.querySelectorAll<HTMLVideoElement>('video')].filter(
            (element) => getComputedStyle(element).opacity === '1'
          )
          for (const clip of shown) {
            const name = String(clip.dataset['clip'])
            // A replaying clip holds its last picture for the moment it is seeking.
            if (clip.readyState < 2 && !clip.seeking) problems.push(`${name} has no frame`)
            if (seen.includes(name)) continue
            // Without an overlap the screen goes blank for a frame at each change.
            if (seen.length > 0 && shown.length < 2) problems.push(`no overlap before ${name}`)
            seen.push(name)
          }
          if (seen.length > 0 && shown.length === 0) problems.push('no clip shown')
          requestAnimationFrame(check)
        }
        requestAnimationFrame(check)
      })
      await expect(page.getByRole('button', { name: 'Drank it' })).toBeVisible()
      await expect(page.locator('video[data-clip=idle][data-visible=true]')).toBeAttached({
        timeout: 10_000
      })

      const alpha = await page.locator('video[data-clip=idle]').evaluate((element) => {
        const clip = element as HTMLVideoElement
        const canvas = new OffscreenCanvas(clip.videoWidth, clip.videoHeight)
        const context = canvas.getContext('2d')
        if (!context) throw new Error('No canvas')
        context.drawImage(clip, 0, 0)
        const at = (x: number, y: number) => context.getImageData(x, y, 1, 1).data[3]
        return { size: [clip.videoWidth, clip.videoHeight], corner: at(5, 5), body: at(560, 450) }
      })
      expect(alpha).toEqual({ size: [720, 640], corner: 0, body: 255 })

      await page.getByRole('button', { name: 'Drank it' }).click()
      await expect(page.locator('video[data-clip=walkOut][data-visible=true]')).toBeAttached()
      const report = () =>
        page.evaluate(() => {
          const { seen, problems } = globalThis as unknown as Record<string, string[]>
          return { seen, problems }
        })
      await expect
        .poll(report)
        .toEqual({ seen: ['walkIn', 'wave', 'talk', 'idle', 'celebrate', 'walkOut'], problems: [] })
      await page.waitForEvent('close')
    },
    { COMPANION_CHARACTERS: fixtures }
  )
})

test('clips dropped in while the app runs appear at the next reminder', async () => {
  await withUserData(async (characters) => {
    await withCompanion(
      ['--interval-seconds=1', '--snooze-seconds=1'],
      async (companion, userData) => {
        const first = await companion.waitForEvent('window')
        await expect(placeholder(first)).toBeVisible()
        // The user's own folder, which updates leave alone.
        await cp(join(fixtures, 'default'), join(userData, 'characters/default'), {
          recursive: true
        })
        const next = companion.waitForEvent('window')
        await first.getByRole('button', { name: 'Later' }).click()
        await expect(video(await next)).toBeVisible()
      },
      { COMPANION_CHARACTERS: characters }
    )
  })
})

test('a damaged clip falls back to the placeholder', async () => {
  await withUserData(async (characters) => {
    const folder = join(characters, 'default')
    await mkdir(folder)
    await cp(join(fixtures, 'default'), folder, { recursive: true })
    await writeFile(join(folder, 'talk.webm'), 'not a video')
    await withCompanion(
      ['--interval-seconds=1'],
      async (companion) => {
        const page = await companion.waitForEvent('window')
        await expect(placeholder(page)).toBeVisible()
        await expect(page.getByRole('button', { name: 'Later' })).toBeVisible()
      },
      { COMPANION_CHARACTERS: characters }
    )
  })
})
