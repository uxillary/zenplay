import { publicCollection, showcaseConsentVersion, validShowcaseSlug, validateShowcaseSettings, type ShowcaseSettings } from '../../../src/profile/collection.ts'

export type ShowcaseRecord = ShowcaseSettings & { slug: string; published: boolean; suspended: boolean; accountId: string }
type Dependencies = {
  enabled: boolean
  authenticate(request: Request): Promise<string | null>
  own(accountId: string): Promise<ShowcaseRecord | null>
  save(accountId: string, settings: ShowcaseSettings): Promise<ShowcaseRecord>
  unpublish(accountId: string): Promise<void>
  read(slug: string): Promise<ShowcaseRecord | null>
  liveInventory(accountId: string): Promise<{ starCount: number; productIds: string[] }>
}
export const createShowcaseHandler = (deps: Dependencies) => async (request: Request): Promise<Response> => {
  const origin = request.headers.get('Origin')
  const allowed = !origin || ['https://playadfree.games', 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://127.0.0.1:5192'].includes(origin)
  const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow', Vary: 'Origin', ...(origin && allowed ? { 'Access-Control-Allow-Origin': origin } : {}) }
  const json = (body: object, status = 200) => Response.json(body, { status, headers })
  if (!allowed) return json({ error: 'Request not allowed' }, 403)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  if (!deps.enabled) return json({ error: 'Public showcases are not available yet.' }, 503)
  try {
    const text = await request.text()
    if (text.length > 2048) return json({ error: 'Request too large' }, 400)
    const body = JSON.parse(text)
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request' }, 400)
    const keys = Object.keys(body).sort().join(',')
    if (body.action === 'read' && keys === 'action,slug' && validShowcaseSlug(body.slug)) {
      const record = await deps.read(body.slug)
      if (!record?.published || record.suspended) return json({ error: 'Showcase not found' }, 404)
      // Recheck live ownership at every visitor read; refunds never leave an old badge for display.
      const inventory = await deps.liveInventory(record.accountId)
      return json({ showcase: publicCollection(record.slug, record, inventory.starCount, inventory.productIds) })
    }
    const accountId = await deps.authenticate(request)
    if (!accountId) return json({ error: 'Sign in to manage your showcase.' }, 401)
    if (body.action === 'own' && keys === 'action') {
      const record = await deps.own(accountId)
      return json({ profile: record ? { slug: record.slug, displayName: record.displayName, showStars: record.showStars, showCollections: record.showCollections, wornStar: record.wornStar, published: record.published && !record.suspended } : null })
    }
    if (body.action === 'unpublish' && keys === 'action') { await deps.unpublish(accountId); return json({ published: false }) }
    if (body.action === 'publish' && keys === 'action,consentVersion,settings' && body.consentVersion === showcaseConsentVersion) {
      const settings = validateShowcaseSettings(body.settings)
      if (!settings) return json({ error: 'Choose a display name of 2–32 characters and what to share.' }, 400)
      const record = await deps.save(accountId, settings)
      if (record.suspended) return json({ error: 'This showcase is unavailable. Contact support.' }, 403)
      return json({ profile: { slug: record.slug, ...settings, published: record.published } })
    }
    return json({ error: 'Invalid request' }, 400)
  } catch { return json({ error: 'Showcase unavailable. Please try again online.' }, 503) }
}
