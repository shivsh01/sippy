import { app } from 'electron'
import { join } from 'node:path'
import { CHARACTER_ID } from '../shared/app-config'

/** Packaged builds keep these as real files next to the app, outside app.asar. */
export function trayIconPath(fileName: string): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'tray', fileName)
    : join(app.getAppPath(), 'resources/tray', fileName)
}

/** The character that comes with the app. Every update replaces this folder. */
export function bundledCharacterFolder(): string {
  if (app.isPackaged) return join(process.resourcesPath, 'characters', CHARACTER_ID)
  const root = process.env['COMPANION_CHARACTERS'] ?? join(app.getAppPath(), 'assets/characters')
  return join(root, CHARACTER_ID)
}

/** The user's own clips. Updates never touch this folder. */
export function userCharacterFolder(): string {
  return join(app.getPath('userData'), 'characters', CHARACTER_ID)
}

/** Where to look for a character, best first. */
export function characterFolders(): string[] {
  return [userCharacterFolder(), bundledCharacterFolder()]
}
