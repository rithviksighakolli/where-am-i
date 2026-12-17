import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

/** Link previews need full addresses, which are only known when deploying. */
const siteUrl = process.env.SITE_URL?.replace(/\/*$/, '/')
const linkPreview: Plugin = {
  name: 'link-preview',
  transformIndexHtml: () =>
    siteUrl
      ? [
          { tag: 'meta', attrs: { property: 'og:url', content: siteUrl } },
          { tag: 'meta', attrs: { property: 'og:image', content: `${siteUrl}preview.png` } },
          { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        ]
      : [],
}

export default defineConfig({
  // Relative paths, so the build works at any address, including GitHub Pages' /repo-name/.
  base: './',
  plugins: [
    linkPreview,
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globIgnores: ['preview.png'], globPatterns: ['**/*.{js,css,html,woff2,png,svg}'] },
      manifest: {
        name: 'Where Am I',
        short_name: 'Where Am I',
        description: 'A daily puzzle: guess the Indian city, country or famous landmark.',
        theme_color: '#ffc91f',
        background_color: '#eef2f6',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
