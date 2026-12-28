import type { Configuration } from 'electron-builder'
import { APP_ID, APP_NAME } from './src/shared/app-config'

const config: Configuration = {
  appId: APP_ID,
  productName: APP_NAME,
  directories: { output: 'dist', buildResources: 'build' },
  files: ['out/**', 'package.json'],
  extraResources: [
    { from: 'resources/tray', to: 'tray' },
    { from: 'assets/characters', to: 'characters' }
  ],
  electronLanguages: ['en-US'],
  win: {
    // A plain zip for now. Milestone 5 adds the NSIS installer.
    target: [{ target: 'zip', arch: ['x64'] }],
    icon: 'build/icon.ico',
    artifactName: '${productName}-${version}-win-${arch}.${ext}'
  }
}

export default config
