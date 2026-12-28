import { cp, mkdtemp, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { loadCharacter } from '../../src/main/character-loader'
import { CLIP_NAMES, parseManifest } from '../../src/shared/character'

const demo = resolve('tests/fixtures/characters/default')
const files = {
  walkIn: 'walk-in.webm',
  idle: 'idle.webm',
  talk: 'talk.webm',
  walkOut: 'walk-out.webm'
}
const manifest = (clips: unknown) => JSON.stringify({ clips })

test('reads the clip file names', () => {
  expect(parseManifest(manifest(files))).toEqual(files)
})

test('accepts a byte-order mark and clips it does not know yet', () => {
  const json = `\uFEFF${manifest({ ...files, celebrate: 'celebrate.webm' })}`
  expect(parseManifest(json)).toEqual(files)
})

test.each([
  '../secret.webm',
  '/etc/passwd',
  'C:\\clips\\a.webm',
  'sub/a.webm',
  '..webm',
  'a.mp4',
  '',
  7
])('rejects the file name %o', (file) => {
  expect(() => parseManifest(manifest({ ...files, idle: file }))).toThrow('"idle"')
})

test.each(['', 'nonsense', 'null', '{}', '{"clips":null}', '{"clips":{}}'])(
  'rejects the manifest %o',
  (json) => {
    expect(() => parseManifest(json)).toThrow()
  }
)

let folder: string
beforeEach(async () => {
  vi.spyOn(console, 'info').mockImplementation(() => undefined)
  folder = await mkdtemp(join(tmpdir(), 'companion-character-'))
  await cp(demo, folder, { recursive: true })
})
afterEach(async () => {
  vi.restoreAllMocks()
  await rm(folder, { recursive: true, force: true })
})

test('loads every clip', async () => {
  const clips = await loadCharacter(folder)
  for (const name of CLIP_NAMES) expect(clips?.[name].byteLength).toBeGreaterThan(1000)
})

test('one missing clip means no video character', async () => {
  await unlink(join(folder, 'talk.webm'))
  expect(await loadCharacter(folder)).toBeUndefined()
})

test('a broken or missing manifest means no video character', async () => {
  await writeFile(join(folder, 'manifest.json'), '{ oops')
  expect(await loadCharacter(folder)).toBeUndefined()
  expect(await loadCharacter(join(folder, 'nowhere'))).toBeUndefined()
})

test('the manifest that ships with the app is valid', async () => {
  const { readFile } = await import('node:fs/promises')
  const json = await readFile(resolve('assets/characters/default/manifest.json'), 'utf8')
  expect(parseManifest(json)).toEqual(files)
})
