// koffi keeps its compiled code in one package per system, and npm installs only
// the one for this computer. This adds the Windows one, so that a Windows build
// made on Linux contains it. On Windows it is already there.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import process from 'node:process'

const name = '@koromix/koffi-win32-x64'
const { version } = JSON.parse(readFileSync('node_modules/koffi/package.json', 'utf8'))
const manifest = `node_modules/${name}/package.json`

if (!existsSync(manifest) || JSON.parse(readFileSync(manifest, 'utf8')).version !== version) {
  // --force allows a package that is meant for another system.
  execFileSync('npm', ['install', '--no-save', '--force', '--no-audit', `${name}@${version}`], {
    stdio: 'inherit',
    shell: process.platform === 'win32'
  })
}
