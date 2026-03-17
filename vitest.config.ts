/**
 * @file vitest.config.ts
 * @description Vitest test runner configuration.
 *
 * Kept separate from vite.config.ts because vitest bundles its own copy
 * of Vite internally, which causes Plugin<any> type conflicts when both
 * configs share the same file.
 *
 * Vitest merges this config with vite.config.ts automatically at runtime,
 * so plugins (react, tailwindcss) and resolve aliases are still applied
 * during test runs.
 */

import { defineConfig } from 'vitest/config'
import react            from '@vitejs/plugin-react'
import path             from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals:     true,
    environment: 'jsdom',
    setupFiles:  './src/test/setup.ts',
    css:         true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include:  ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/test/**',
        'src/types/**',
        'src/**/*.d.ts',
      ],
      thresholds: {
        lines:      90,
        functions:  90,
        branches:   85,
        statements: 90,
      },
    },
  },
})
