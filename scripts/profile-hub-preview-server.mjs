// Volatile visual/integration fixture. Simulated inventory; no provider or hosted writes.
import { startAccountPreview } from './account-preview-server.mjs'
import { createShowcaseHandler } from '../supabase/functions/profile-showcase/handler.ts'

export const startProfileHubPreview = async ({ port = 0 } = {}) => {
  const profiles = new Map(), inventories = new Map()
  const inventory = id => inventories.get(id) ?? { starCount: 18, productIds: ['collection-english-garden', 'profile-meadow'] }
  const handler = user => createShowcaseHandler({
    enabled: true, authenticate: async () => user?.id ?? null,
    own: async id => profiles.get(id) ?? null,
    read: async slug => [...profiles.values()].find(item => item.slug === slug) ?? null,
    save: async (id, settings) => { const row = { ...settings, accountId: id, slug: profiles.get(id)?.slug ?? crypto.randomUUID().replaceAll('-', '').slice(0,24), published: true, suspended: false }; profiles.set(id, row); return row },
    unpublish: async id => { const row = profiles.get(id); if (row) profiles.set(id, { ...row, published: false }) },
    liveInventory: async id => inventory(id),
  })
  const showcase = async ({ path, input, user, send }) => {
    if (path !== '/functions/v1/profile-showcase') return false
    const response = await handler(user)(new Request('http://127.0.0.1/profile-showcase', { method: 'POST', body: JSON.stringify(input) }))
    send(response.status, await response.json()); return true
  }
  const fixture = await startAccountPreview({ port, hotReload: false, cacheDir: 'node_modules/.tmp/profile-hub-preview-vite', accountPreview: false,
    define: { 'import.meta.env.VITE_PUBLIC_SHOWCASES_ENABLED': JSON.stringify('true'), 'import.meta.env.VITE_PROFILE_HUB_PREVIEW': JSON.stringify('true'), 'import.meta.env.VITE_PROFILE_STARS_MODE': JSON.stringify('off'), 'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE': JSON.stringify('off') },
    publicCommerce: async args => args.input.action === 'read' ? showcase(args) : false,
    commerce: async args => {
      if (await showcase(args)) return true
      if (args.path === '/functions/v1/read-profile-commerce') { const value = inventory(args.user.id); args.send(200, { mode: 'live', starCount: value.starCount, entitlements: value.productIds.map(productId => ({ productId, paymentId: 'local-simulation-only' })), payments: [], starOrders: [], starCheckoutAvailable: false }); return true }
      return false
    },
  })
  return { ...fixture, profiles, inventories }
}
