import { access, copyFile, mkdir, readFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { basename, join } from 'node:path'
import {
  OPTIONAL_CLIPS,
  parseManifest,
  REQUIRED_CLIPS,
  type ClipData,
  type ClipFiles
} from '../shared/character'

const MANIFEST = 'manifest.json'

async function exists(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false
  )
}

/** Reads the manifest and checks its files. Optional clips that are not there are left out. */
async function findClips(folder: string): Promise<ClipFiles> {
  const files = parseManifest(await readFile(join(folder, MANIFEST), 'utf8'))
  for (const name of REQUIRED_CLIPS) await access(join(folder, files[name]))
  for (const name of OPTIONAL_CLIPS) {
    const file = files[name]
    if (file && !(await exists(join(folder, file)))) files[name] = undefined
  }
  return files
}

/**
 * Reads the clips from the first folder that has a complete character. Returns
 * undefined when none has, and the page then draws the placeholder.
 */
export async function loadCharacter(folders: readonly string[]): Promise<ClipData | undefined> {
  for (const folder of folders) {
    try {
      const files = await findClips(folder)
      const read = async (file: string) => new Uint8Array(await readFile(join(folder, file)))
      const clips: ClipData = {
        walkIn: await read(files.walkIn),
        idle: await read(files.idle),
        talk: await read(files.talk),
        walkOut: await read(files.walkOut)
      }
      for (const name of OPTIONAL_CLIPS) {
        const file = files[name]
        if (file) clips[name] = await read(file)
      }
      return clips
    } catch (error) {
      console.info(`No video character in ${folder}: ${describe(error)}`)
    }
  }
  return undefined
}

/** Says in plain words why no clips can be used, or undefined if some can. */
export async function findCharacterProblem(
  folders: readonly string[]
): Promise<string | undefined> {
  let problem: string | undefined
  for (const folder of folders) {
    try {
      await findClips(folder)
      return undefined
    } catch (error) {
      // The first folder with a manifest is the one the user is working on.
      if (problem === undefined && (await exists(join(folder, MANIFEST)))) problem = describe(error)
    }
  }
  return problem ?? `${MANIFEST} was not found`
}

/** Creates the folder for the user's own clips, with a manifest to start from. */
export async function prepareCharacterFolder(folder: string, example: string): Promise<void> {
  await mkdir(folder, { recursive: true })
  await copyFile(
    join(example, MANIFEST),
    join(folder, MANIFEST),
    // Never replaces a manifest the user has edited.
    constants.COPYFILE_EXCL
  ).catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
  })
}

function describe(error: unknown): string {
  if (error instanceof SyntaxError) return 'manifest.json is not valid JSON'
  if (!(error instanceof Error)) return String(error)
  const { code, path } = error as NodeJS.ErrnoException
  return code === 'ENOENT' && path ? `${basename(path)} was not found` : error.message
}
