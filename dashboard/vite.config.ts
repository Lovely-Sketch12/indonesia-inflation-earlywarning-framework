import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves the app under /<repository>/
export default defineConfig({
  base: '/indonesia-inflation-earlywarning-framework/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
})
