// Deterministic identity metadata shared by prerendering, manifests and runtime.
export type ApplicationIdentity = {
  id: string
  name: string
  shortName: string
  startUrl: string
  scope: string
  manifest: string
  themeColor: string
  backgroundColor: string
  icons: { favicon: string; faviconIco?: string; favicon16?: string; favicon32?: string; favicon48?: string; apple: string; pwa192: string; pwa512: string; maskable192: string; maskable512: string; artwork?: string }
}

export const rootIdentity: ApplicationIdentity = {
  id: '/', name: 'ZenPlay', shortName: 'ZenPlay', startUrl: '/', scope: '/', manifest: '/manifest.webmanifest',
  themeColor: '#1e4e37', backgroundColor: '#f1ede2',
  icons: { favicon: '/icons/favicon.svg', faviconIco: '/icons/favicon.ico', favicon16: '/icons/favicon-16.png', favicon32: '/icons/favicon-32.png', favicon48: '/icons/favicon-48.png', apple: '/icons/apple-touch-icon.png', pwa192: '/icons/icon-192.png', pwa512: '/icons/icon-512.png', maskable192: '/icons/icon-512-maskable.png', maskable512: '/icons/icon-512-maskable.png' },
}

export const createGameIdentity = (id: string, name: string, shortName = name): ApplicationIdentity => {
  const base = `/icons/games/${id}`
  const route = `/games/${id}/`
  return {
    // Persist these IDs even if a display name or launch route changes later.
    id: route, name, shortName, startUrl: route, scope: route, manifest: `${route}manifest.webmanifest`,
    themeColor: rootIdentity.themeColor, backgroundColor: rootIdentity.backgroundColor,
    icons: { favicon: `${base}/favicon.ico`, favicon16: `${base}/favicon-16.png`, favicon32: `${base}/favicon-32.png`, favicon48: `${base}/favicon-48.png`, apple: `${base}/apple-touch-icon.png`,
      pwa192: `${base}/icon-192.png`, pwa512: `${base}/icon-512.png`, maskable192: `${base}/icon-192-maskable.png`, maskable512: `${base}/icon-512-maskable.png`, artwork: `${base}/artwork-128.png` },
  }
}

export const manifestForGame = (game: { identity: ApplicationIdentity; description: string }) => {
  const app = game.identity
  return {
    id: app.id, name: app.name, short_name: app.shortName, description: game.description,
    start_url: app.startUrl, scope: app.scope, display: 'standalone', orientation: 'any',
    theme_color: app.themeColor, background_color: app.backgroundColor,
    icons: [
      { src: app.icons.pwa192, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: app.icons.pwa512, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: app.icons.maskable192, sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: app.icons.maskable512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}

export const identityLinks = (app: ApplicationIdentity) => [
  { rel: 'manifest', href: app.manifest },
  ...(app.icons.faviconIco ? [{ rel: 'icon', href: app.icons.faviconIco, type: 'image/x-icon' }] : []),
  ...(!app.icons.favicon.endsWith('.svg') ? [{ rel: 'icon', href: app.icons.favicon, type: 'image/x-icon' }] : []),
  ...(app.icons.favicon16 ? [{ rel: 'icon', href: app.icons.favicon16, sizes: '16x16', type: 'image/png' }] : []),
  ...(app.icons.favicon32 ? [{ rel: 'icon', href: app.icons.favicon32, sizes: '32x32', type: 'image/png' }] : []),
  ...(app.icons.favicon48 ? [{ rel: 'icon', href: app.icons.favicon48, sizes: '48x48', type: 'image/png' }] : []),
  ...(app.icons.favicon.endsWith('.svg') ? [{ rel: 'icon', href: app.icons.favicon, sizes: 'any', type: 'image/svg+xml' }] : []),
  { rel: 'apple-touch-icon', href: app.icons.apple, sizes: '180x180' },
]

export const identityMeta = (app: ApplicationIdentity) => [
  { name: 'theme-color', content: app.themeColor },
  { name: 'application-name', content: app.name },
  { name: 'apple-mobile-web-app-title', content: app.shortName },
]
