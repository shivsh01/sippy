import { app } from 'electron'
import { join } from 'node:path'

/** Packaged builds keep these as real files next to the app, outside app.asar. */
export function trayIconPath(fileName: string): string {
  return app.isPackaged
    ? join(process.resourcesPath, 'tray', fileName)
    : join(app.getAppPath(), 'resources/tray', fileName)
}

export function characterFolder(id: string): string {
  if (app.isPackaged) return join(process.resourcesPath, 'characters', id)
  const root = process.env['COMPANION_CHARACTERS'] ?? join(app.getAppPath(), 'assets/characters')
  return join(root, id)
}
