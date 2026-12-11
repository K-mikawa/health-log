import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/health-log/',
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'prompt',
    injectRegister: false,
    includeAssets: ['favicon.png', 'apple-touch-icon.png'],
    manifest: {
      id: './', name: 'まいにち健康記録', short_name: 'まいにち健康記録',
      description: '血圧・お通じの毎日の記録', lang: 'ja',
      theme_color: '#268b80', background_color: '#ffffff',
      display: 'standalone', orientation: 'portrait', start_url: './', scope: './',
      icons: [
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'], cleanupOutdatedCaches: true },
  })],
  server: { host: '0.0.0.0', port: 5173 },
})
