/** The clips a video character needs. Without all of them, the placeholder is used. */
export const CLIP_NAMES = ['walkIn', 'idle', 'talk', 'walkOut'] as const

export type ClipName = (typeof CLIP_NAMES)[number]

/** File name of each clip, relative to the character's folder. */
export type ClipFiles = Record<ClipName, string>

/** The contents of each clip, as WebM bytes. */
export type ClipData = Record<ClipName, Uint8Array<ArrayBuffer>>

/** Plain file names only, so a manifest can never point outside its own folder. */
const FILE_NAME = /^[\w-][\w.-]*\.webm$/i

/** Throws an Error that says what is wrong with the manifest. */
export function parseManifest(json: string): ClipFiles {
  // Some Windows editors put an invisible byte-order mark at the start of a file.
  const manifest: unknown = JSON.parse(json.replace(/^\uFEFF/, ''))
  if (typeof manifest !== 'object' || manifest === null || !('clips' in manifest)) {
    throw new Error('manifest.json has no "clips"')
  }
  const { clips } = manifest
  if (typeof clips !== 'object' || clips === null) throw new Error('"clips" must be an object')

  const entries = new Map<string, unknown>(Object.entries(clips))
  const fileFor = (name: ClipName): string => {
    const file = entries.get(name)
    if (typeof file !== 'string' || !FILE_NAME.test(file)) {
      throw new Error(`"${name}" must be the name of a .webm file in the same folder`)
    }
    return file
  }
  return {
    walkIn: fileFor('walkIn'),
    idle: fileFor('idle'),
    talk: fileFor('talk'),
    walkOut: fileFor('walkOut')
  }
}
