/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // MapLibre 6 loads its worker relative to its own module URL, which pre-bundling breaks.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  test: { environment: 'jsdom', setupFiles: ['fake-indexeddb/auto'] },
})
