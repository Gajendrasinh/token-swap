/**
 * @file main.tsx
 * @description Application entry point. Mounts the React tree into `#root`.
 * StrictMode is enabled to surface potential issues during development.
 */

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import App from '@/App'

const rootEl = document.getElementById('root')

if (!rootEl) {
  throw new Error(
    '[main] Root element #root not found. Ensure index.html contains <div id="root">.',
  )
}

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
