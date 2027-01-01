/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import { configDefaults } from 'vitest/config'

// Stamp the service worker with a build id so each deploy gets fresh caches.
const swVersion = (): Plugin => ({
  name: 'sw-version',
  apply: 'build',
  closeBundle() {
    const f = 'dist/sw.js'
    if (fs.existsSync(f)) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('__BUILD__', Date.now().toString(36)))
  },
})

// https://vite.dev/config/
export default defineConfig({
  base: './',
  // sent with problem reports so a report can be matched to the code it came from (APP_BUILD from scripts/deploy.sh,
  // GITHUB_SHA in CI)
  define: { __APP_BUILD__: JSON.stringify(process.env.APP_BUILD || (process.env.GITHUB_SHA || '').slice(0, 7) || 'local') },
  plugins: [react(), swVersion()],
  // the reminders (push/) and reports (reports/) Workers have their own packages and tests
  test: { exclude: [...configDefaults.exclude, 'push/**', 'reports/**', 'sync/**'] },
})
