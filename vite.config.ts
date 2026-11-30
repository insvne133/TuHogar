import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      // Anche le illustrazioni devono funzionare senza internet.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,webp}'] },
      manifest: {
        name: 'TuHogar · gestione della casa',
        short_name: 'TuHogar',
        description: 'Compiti, spesa, menu, soldi, note e chat per coinquilini e coppie.',
        lang: 'it',
        start_url: '/',
        display: 'standalone',
        background_color: '#110e15',
        theme_color: '#110e15',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node' },
});
