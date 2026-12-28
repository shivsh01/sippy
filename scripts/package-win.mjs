// Turns out/ into a Windows x64 installer in dist/. Windows runs electron-builder
// directly. On Linux the installer needs Wine, so it runs in electron-builder's
// own Docker image. Extra arguments go to electron-builder.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import './add-windows-koffi.mjs'

const IMAGE = 'ghcr.io/electron-userland/builder:24-wine'
const extra = process.argv.slice(2)
const builder = [
  'node_modules/electron-builder/cli.js',
  '--config',
  'electron-builder.config.ts',
  '--win',
  '--x64',
  ...(extra.includes('--publish') ? extra : ['--publish', 'never', ...extra])
]
const run = (command, args) => execFileSync(command, args, { stdio: 'inherit' })

if (process.platform === 'win32') {
  run(process.execPath, builder)
} else {
  const cache = join(homedir(), '.cache/desktop-companion-builder')
  mkdirSync(cache, { recursive: true })
  run('docker', [
    'run',
    '--rm',
    // As the current user, so that dist/ does not end up owned by root.
    ...['--user', `${process.getuid()}:${process.getgid()}`],
    ...['--env', 'HOME=/builder-home', '--env', 'GITHUB_REPOSITORY'],
    ...['--volume', `${cache}:/builder-home`],
    ...['--volume', `${process.cwd()}:/project`],
    ...['--workdir', '/project'],
    ...[IMAGE, 'node', ...builder]
  ])
}
