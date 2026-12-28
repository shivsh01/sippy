import { cp, mkdtemp, readFile, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  findCharacterProblem,
  loadCharacter,
  prepareCharacterFolder
} from '../../src/main/character-loader'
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
  const json = `\uFEFF${manifest({ ...files, dance: 'dance.webm' })}`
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

const nowhere = join(tmpdir(), 'no-such-character')

test('loads every clip', async () => {
  const clips = await loadCharacter([folder])
  for (const name of CLIP_NAMES) expect(clips?.[name]?.byteLength).toBeGreaterThan(1000)
  expect(await findCharacterProblem([folder])).toBeUndefined()
})

test('works without the optional clips', async () => {
  await unlink(join(folder, 'wave.webm'))
  await unlink(join(folder, 'celebrate.webm'))
  const clips = await loadCharacter([folder])
  expect(clips?.walkIn.byteLength).toBeGreaterThan(1000)
  expect(clips?.wave).toBeUndefined()
  expect(clips?.celebrate).toBeUndefined()
  expect(await findCharacterProblem([folder])).toBeUndefined()
})

test('one missing required clip means no video character, and says which', async () => {
  await unlink(join(folder, 'talk.webm'))
  expect(await loadCharacter([folder])).toBeUndefined()
  expect(await findCharacterProblem([folder])).toBe('talk.webm was not found')
})

test('a broken or missing manifest means no video character', async () => {
  await writeFile(join(folder, 'manifest.json'), '{ oops')
  expect(await loadCharacter([folder])).toBeUndefined()
  expect(await findCharacterProblem([folder])).toBe('manifest.json is not valid JSON')
  expect(await loadCharacter([nowhere])).toBeUndefined()
  expect(await findCharacterProblem([nowhere])).toBe('manifest.json was not found')
})

test('an unfinished user folder falls back to the character that came with the app', async () => {
  const user = join(folder, 'user')
  await prepareCharacterFolder(user, folder)
  expect(await loadCharacter([user, folder])).toBeDefined()
  expect(await findCharacterProblem([user, folder])).toBeUndefined()
  // With neither complete, the message is about the user's own folder.
  await unlink(join(folder, 'talk.webm'))
  expect(await findCharacterProblem([user, folder])).toBe('walk-in.webm was not found')
})

test('preparing the user folder never replaces an edited manifest', async () => {
  const user = join(folder, 'user')
  await prepareCharacterFolder(user, folder)
  await writeFile(join(user, 'manifest.json'), 'mine')
  await prepareCharacterFolder(user, folder)
  expect(await readFile(join(user, 'manifest.json'), 'utf8')).toBe('mine')
})

test('the manifest that ships with the app is valid', async () => {
  const json = await readFile(resolve('assets/characters/default/manifest.json'), 'utf8')
  expect(Object.keys(parseManifest(json)).sort()).toEqual([...CLIP_NAMES].sort())
})
