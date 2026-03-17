/**
 * @file vite.config.ts
 * @description Vite build and dev server configuration.
 *
 * Intentionally kept separate from vitest.config.ts to avoid the
 * Plugin type mismatch caused by vitest bundling its own copy of Vite.
 */

import { defineConfig } from 'vite'
import react            from '@vitejs/plugin-react'
import tailwindcss      from '@tailwindcss/vite'
import path             from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
