import type { Configuration } from 'electron-builder'
import { APP_ID, APP_NAME } from './src/shared/app-config'

// GitHub Actions sets this to "owner/name". Builds made elsewhere have no
// address to update from, so they never look for updates.
const [owner, repo] = process.env['GITHUB_REPOSITORY']?.split('/') ?? []

const config: Configuration = {
  appId: APP_ID,
  productName: APP_NAME,
  directories: { output: 'dist', buildResources: 'build' },
  files: [
    'out/**',
    'package.json',
    // Only the Windows part of koffi is needed, not its C++ code or other systems.
    // Keep the JavaScript in koffi/src, because koffi loads from there.
    '!node_modules/koffi/{vendor,doc,lib}/**',
    '!node_modules/koffi/src/**/*.{cc,hh,inc,S,asm,txt}',
    '!node_modules/@koromix/koffi-!(win32-x64)/**'
  ],
  // koffi comes ready-made, so there is nothing to compile.
  npmRebuild: false,
  extraResources: [
    { from: 'resources/tray', to: 'tray' },
    { from: 'assets/characters', to: 'characters' }
  ],
  electronLanguages: ['en-US'],
  win: {
    target: [{ target: 'nsis', arch: ['x64'] }],
    icon: 'build/icon.ico'
  },
  nsis: {
    // Installs for the current user, without administrator rights or questions.
    oneClick: true,
    perMachine: false,
    artifactName: '${productName}-Setup-${version}.${ext}'
  },
  // A draft, so that nobody is updated until you have looked at it and published it.
  publish: owner && repo ? { provider: 'github', owner, repo, releaseType: 'draft' } : null
}

export default config
