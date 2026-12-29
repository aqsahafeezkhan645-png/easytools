
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      registerType: 'autoUpdate',

      manifest: {
        name: 'EasyTools - Everyday Digital Tools',
        short_name: 'EasyTools',
        description: 'Free offline-first everyday utility tools.',
        theme_color: '#7552D9',
        background_color: '#FAF9FD',
        display: 'standalone',
        start_url: '/',
        scope: '/',

        icons: [
          {
            src: '/icons/pwa-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: '/icons/pwa-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      },

      workbox: {
        globPatterns: [
          '**/*.{js,css,html,svg,png,ico,woff2,wasm}'
        ],

        // Allow the large FFmpeg WebAssembly file.
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,

        // Keep previously cached application assets available
        // while the updated service worker installs.
        cleanupOutdatedCaches: true
      }
    })
  ]
})
