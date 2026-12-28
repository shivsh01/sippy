import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'electron-vite'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/** The dev server needs an inline script for live reload, which our page policy blocks. */
const relaxContentPolicyInDev: Plugin = {
  name: 'relax-content-policy-in-dev',
  apply: 'serve',
  transformIndexHtml: (html) =>
    html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/, '')
}

export default defineConfig({
  main: {},
  preload: {
    build: {
      // Sandboxed preload scripts must each be a single CommonJS file.
      isolatedEntries: true,
      externalizeDeps: false,
      rolldownOptions: {
        input: {
          companion: resolve(import.meta.dirname, 'src/preload/companion.ts'),
          settings: resolve(import.meta.dirname, 'src/preload/settings.ts')
        },
        output: { format: 'cjs', entryFileNames: '[name].cjs' }
      }
    }
  },
  renderer: {
    build: {
      rolldownOptions: {
        input: {
          companion: resolve(import.meta.dirname, 'src/renderer/companion/index.html'),
          settings: resolve(import.meta.dirname, 'src/renderer/settings/index.html')
        }
      }
    },
    plugins: [react(), tailwindcss(), relaxContentPolicyInDev]
  }
})
