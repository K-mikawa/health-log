import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',

  plugins: [
    react(),

    tailwindcss(),

    VitePWA({
      registerType: 'prompt',

      includeAssets: [
        'favicon.svg',
        'apple-touch-icon.png',
      ],

      manifest: {
        id: './',
        name: '健康記録',
        short_name: '健康記録',
        description: '血圧・脈拍・お通じの記録と分析',

        lang: 'ja',

        theme_color: '#ffffff',
        background_color: '#ffffff',

        display: 'standalone',
        orientation: 'portrait',

        start_url: './',
        scope: './',

        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,woff2}',
        ],

        cleanupOutdatedCaches: true,
      },
    }),
  ],

  server: {
    host: '0.0.0.0',
    port: 5173,
  },
})