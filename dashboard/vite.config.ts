import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the app under /<repository>/
const BASE = '/indonesia-inflation-earlywarning-framework/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    // Offline use: the app, the dashboard data and the in-browser AI library are stored at the first visit.
    VitePWA({
      registerType: 'prompt',
      manifest: {
        name: 'Indonesia Inflation Early Warning Dashboard', short_name: 'Inflation EWS',
        description: 'Monthly inflation forecasts, risk warnings, drivers, news and rule-based policy recommendations for Indonesia.',
        lang: 'id', start_url: BASE, scope: BASE, display: 'standalone', background_color: '#070e1c', theme_color: '#070e1c',
        icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff,woff2,png,jpg,svg,json,webmanifest}'],
        maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: BASE + 'index.html',
      },
    }),
  ],
  build: { chunkSizeWarningLimit: 1200 },
})
