import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { devAircraftProxyPlugin } from './vite.devAircraftProxy.ts'

const base = process.env.VITE_BASE ?? '/overhead/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), devAircraftProxyPlugin()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
})