import { app, type BrowserWindow, type WebContents, type WebPreferences } from 'electron'
import { join } from 'node:path'

type Page = 'companion' | 'settings'

export function pagePreferences(page: Page): WebPreferences {
  return {
    preload: join(app.getAppPath(), `out/preload/${page}.cjs`),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true
  }
}

/** Loads one of our own pages, and never lets it go anywhere else. */
export function loadPage(window: BrowserWindow, page: Page): Promise<void> {
  const { webContents } = window
  webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  webContents.on('will-navigate', (event) => {
    event.preventDefault()
  })
  const devServer = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL']
  return devServer
    ? window.loadURL(`${devServer}/${page}/index.html`)
    : window.loadFile(join(app.getAppPath(), `out/renderer/${page}/index.html`))
}

export function isFromPage(event: { senderFrame: unknown }, webContents: WebContents): boolean {
  return event.senderFrame === webContents.mainFrame
}
