import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const native = mode === 'native'
  const appPackage = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  if (typeof appPackage.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(appPackage.version)) {
    throw new Error('package.json version must use X.Y.Z format')
  }
  return {
  define: { __APP_VERSION__: JSON.stringify(appPackage.version) },
  base: native ? './' : '/health-log/',
  resolve: {
    alias: native ? [{ find: /^\.\/PwaUpdateBanner$/, replacement: fileURLToPath(new URL('./src/components/layout/NativePwaUpdateBanner.tsx', import.meta.url)) }] : [],
  },
  plugins: [react(), tailwindcss(), ...(!native ? [VitePWA({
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
  })] : [])],
  server: { host: '0.0.0.0', port: 5173 },
  }
})
