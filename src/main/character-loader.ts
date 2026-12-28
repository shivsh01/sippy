import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseManifest, type ClipData } from '../shared/character'

/**
 * Reads a character's clips from disk. Returns undefined when any clip is
 * missing or the manifest is wrong, and the page then draws the placeholder.
 */
export async function loadCharacter(folder: string): Promise<ClipData | undefined> {
  try {
    const files = parseManifest(await readFile(join(folder, 'manifest.json'), 'utf8'))
    const read = async (file: string) => new Uint8Array(await readFile(join(folder, file)))
    const [walkIn, idle, talk, walkOut] = await Promise.all([
      read(files.walkIn),
      read(files.idle),
      read(files.talk),
      read(files.walkOut)
    ])
    return { walkIn, idle, talk, walkOut }
  } catch (error) {
    console.info(`Using the placeholder character: ${String(error)}`)
    return undefined
  }
}
