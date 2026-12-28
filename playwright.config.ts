import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  // Each test runs its own copy of the app with its own data folder.
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  reporter: 'list'
})
