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
  plugins: [react(), swVersion()],
  // the reminders Worker (push/) has its own package and tests
  test: { exclude: [...configDefaults.exclude, 'push/**'] },
})
