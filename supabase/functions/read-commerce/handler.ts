export type CommerceReadDependencies = {
  mode?: 'test' | 'live'
  authenticate(request: Request): Promise<string | null>
  readPayments(accountId: string): Promise<unknown[]>
  readEntitlements(accountId: string): Promise<unknown[]>
  readStarCount?(accountId: string): Promise<number>
}
const origins = new Set(['https://playadfree.games', 'http://localhost:5173', 'http://127.0.0.1:5173'])
export const createCommerceReadHandler = (deps: CommerceReadDependencies) => async (request: Request) => {
  const origin = request.headers.get('Origin')
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin', ...(origin && origins.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}) }
  const json = (body: object, status = 200) => Response.json(body, { status, headers })
  if (origin && !origins.has(origin)) return json({ error: 'Request not allowed' }, 403)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' } })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const accountId = await deps.authenticate(request)
    if (!accountId) return json({ error: 'Authentication required' }, 401)
    const body = await request.json()
    // Identity and session selectors must never be supplied by the browser.
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) return json({ error: 'Invalid request' }, 400)
    const payments = await deps.readPayments(accountId)
    const entitlements = await deps.readEntitlements(accountId)
    if (deps.readStarCount) {
      const starCount = await deps.readStarCount(accountId)
      if (!Number.isSafeInteger(starCount) || starCount < 0) throw Error('Invalid star count')
      return json({ payments, entitlements, starCount })
    }
    return json({ payments, entitlements, ...(deps.mode ? { mode: deps.mode } : {}) })
  } catch { return json({ error: 'Account records unavailable' }, 503) }
}
