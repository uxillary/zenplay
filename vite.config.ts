import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { pageRoutes } from './src/app/navigation'
import { gameCatalogue } from './src/app/gameCatalogue'
import { seoPrerender } from './scripts/seoPrerender'
import { gardenReviewPage } from './scripts/garden-review-page'

export default defineConfig(({ isSsrBuild, mode }) => ({
  appType: 'mpa',
  build: isSsrBuild ? { copyPublicDir: false } : undefined,
  plugins: [
    {
      name: 'development-previews',
      configureServer(server) {
        server.middlewares.use(async (request, response, next) => {
          const path = request.url?.split('?')[0]
          if (path !== '/dev/solitaire-artwork/' && path !== '/dev/rewards/' && path !== '/dev/audio/' && path !== '/dev/english-garden/' && path !== '/dev/english-garden-purchase/') return next()
          response.setHeader('X-Robots-Tag', 'noindex, nofollow')
          response.setHeader('Content-Type', 'text/html')
          response.end(await server.transformIndexHtml(path, '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>'))
        })
      },
    },
    react(),
    tailwindcss(),
    ...(isSsrBuild ? [] : [seoPrerender()]),
    ...(mode === 'garden-review' && !isSsrBuild ? [gardenReviewPage()] : []),
    VitePWA({
      disable: isSsrBuild,
      registerType: 'prompt',
      includeAssets: [
        'favicon.ico',
        'icons/brand-mark.svg',
        'icons/favicon.svg',
        'icons/favicon.ico',
        'icons/favicon-16.png',
        'icons/favicon-32.png',
        'icons/favicon-48.png',
        'icons/icon-192.svg',
        'icons/icon-512.svg',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-512-maskable.png',
        'icons/apple-touch-icon.png',
      ],
      manifest: {
        name: 'ZenPlay',
        short_name: 'ZenPlay',
        description: 'Familiar games. No adverts. Accounts are optional.',
        id: '/',
        scope: '/',
        start_url: '/',
        orientation: 'any',
        theme_color: '#1e4e37',
        background_color: '#f1ede2',
        display: 'standalone',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,webmanifest}', 'cards/heritage/manifest.json'],
        // Installation-size artwork is fetched only when a browser needs it.
        // Smaller icons, manifests and all existing game assets stay precached.
        // Search ownership verification is an online-only document. The local
        // preview rejects unknown HTML routes; it must never block game caching.
        globIgnores: ['icons/games/**/icon-512*.png', 'google*.html'],
        navigateFallback: null,
        // These precached files are public static resources and never vary by
        // query. This does not cache unrelated API/account requests.
        ignoreURLParametersMatching: [/.*/],
        // Only exact static-page aliases use a network fallback. No API URL or
        // wildcard navigation rule is cached; canonical pages use precache routing.
        runtimeCaching: [{
          // Only a selected atmosphere is requested; never install-time ambience.
          urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/audio\/ambient\/[a-z0-9/-]+\.(?:opus|mp3)$/.test(url.pathname),
          handler: 'CacheFirst' as const,
          options: { cacheName: 'zenplay-audio-ambient-v1', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 4, maxAgeSeconds: 31536000 } },
        }, {
          // Opt-in playback is the only requester. Never precache sound collections.
          urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/audio\/effects\/[a-z0-9/-]+\.(?:opus|mp3)$/.test(url.pathname),
          handler: 'CacheFirst' as const,
          options: { cacheName: 'zenplay-audio-effects-v1', cacheableResponse: { statuses: [200] }, expiration: { maxEntries: 24, maxAgeSeconds: 31536000 } },
        }, {
          urlPattern: new RegExp(`^https?://[^/]+/icons/games/(?:${gameCatalogue.map(game => game.id).join('|')})/icon-512(?:-maskable)?\\.png$`),
          // Prefer refreshed artwork after updates; retain the last copy offline.
          handler: 'NetworkFirst' as const,
          options: { cacheName: 'zenplay-game-install-icons', cacheableResponse: { statuses: [200] } },
        }, ...pageRoutes.filter(route => route.path !== '/').map(({ path }) => ({
          urlPattern: new RegExp(`^https?://[^/]+${path.slice(0, -1)}(?:/index\\.html)?(?:\\?.*)?$`),
          handler: 'NetworkOnly' as const,
          options: { precacheFallback: { fallbackURL: `${path.slice(1)}index.html` } },
        }))],
        skipWaiting: false,
        clientsClaim: false,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
}))
