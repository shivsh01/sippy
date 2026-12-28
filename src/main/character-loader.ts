import { access, readFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { parseManifest, type ClipData, type ClipFiles } from '../shared/character'

async function readManifest(folder: string): Promise<ClipFiles> {
  return parseManifest(await readFile(join(folder, 'manifest.json'), 'utf8'))
}

/**
 * Reads a character's clips from disk. Returns undefined when any clip is
 * missing or the manifest is wrong, and the page then draws the placeholder.
 */
export async function loadCharacter(folder: string): Promise<ClipData | undefined> {
  try {
    const files = await readManifest(folder)
    const read = async (file: string) => new Uint8Array(await readFile(join(folder, file)))
    const [walkIn, idle, talk, walkOut] = await Promise.all([
      read(files.walkIn),
      read(files.idle),
      read(files.talk),
      read(files.walkOut)
    ])
    return { walkIn, idle, talk, walkOut }
  } catch (error) {
    console.info(`Using the placeholder character: ${describe(error)}`)
    return undefined
  }
}

/** Says in plain words why the clips cannot be used, or undefined if they can. */
export async function findCharacterProblem(folder: string): Promise<string | undefined> {
  try {
    for (const file of Object.values(await readManifest(folder))) await access(join(folder, file))
    return undefined
  } catch (error) {
    return describe(error)
  }
}

function describe(error: unknown): string {
  if (error instanceof SyntaxError) return 'manifest.json is not valid JSON'
  if (!(error instanceof Error)) return String(error)
  const { code, path } = error as NodeJS.ErrnoException
  return code === 'ENOENT' && path ? `${basename(path)} was not found` : error.message
}
