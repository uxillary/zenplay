export const createGardenOwnershipHandler = (deps: {
  authenticate(request: Request): Promise<string | null>
  readEntitlements(accountId: string): Promise<{ productId: string; paymentId: string }[]>
  signReceipt(accountId: string, entitlements: unknown[]): Promise<string | null>
}) => async (request: Request): Promise<Response> => {
  const origin = request.headers.get('Origin'), allowed = new Set(['https://playadfree.games', 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://127.0.0.1:5194'])
  const headers = { 'Cache-Control': 'no-store', Vary: 'Origin', ...(origin && allowed.has(origin) ? { 'Access-Control-Allow-Origin': origin } : {}) }
  const json = (body: object, status = 200) => Response.json(body, { status, headers })
  if (origin && !allowed.has(origin)) return json({ error: 'Request not allowed' }, 403)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Headers': 'authorization,apikey,x-client-info,content-type', 'Access-Control-Allow-Methods': 'POST,OPTIONS' } })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  try {
    const accountId = await deps.authenticate(request)
    if (!accountId) return json({ error: 'Authentication required' }, 401)
    const body = await request.json()
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) return json({ error: 'Invalid request' }, 400)
    const entitlements = (await deps.readEntitlements(accountId)).filter(item => item.productId === 'collection-english-garden')
    const gardenReceipt = await deps.signReceipt(accountId, entitlements)
    if (!gardenReceipt) return json({ error: 'Offline ownership is not configured' }, 503)
    return json({ payments: [], entitlements, gardenReceipt, mode: 'test' })
  } catch { return json({ error: 'Ownership check unavailable' }, 503) }
}
