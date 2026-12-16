// Loopback-only Supabase protocol fixture. Volatile data; NEVER a real account service.
// Exercises the existing Supabase SDK/transport without remote credentials.
import { createServer as httpServer } from 'node:http'
import { createServer, build, preview } from 'vite'
import { mkdir, rm } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
export async function startAccountPreview({ port = 0, commerce, publicCommerce, commercePage, define = {}, hotReload = true, cacheDir, accountPreview = true, reviewBuild = false } = {}) {
  const users = new Map(), tokens = new Map(), rows = new Map(), profiles = new Map()
  const controls = { expired: false, writes: 0, rows, users, profiles }
  const api = httpServer(async (request, response) => {
    response.setHeader('Access-Control-Allow-Origin', '*')
    response.setHeader('Access-Control-Allow-Headers', request.headers['access-control-request-headers'] ?? 'authorization, apikey, content-type, x-client-info, prefer, accept, x-supabase-api-version')
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS')
    if (request.method === 'OPTIONS') { response.writeHead(204); response.end(); return }
    const url = new URL(request.url, 'http://localhost'), path = url.pathname
    let body = ''; for await (const part of request) body += part
    let input = {}; try { input = JSON.parse(body || '{}') } catch { /* Fixture errors below. */ }
    const send = (status, value) => { response.writeHead(status, { 'Content-Type': 'application/json' }); response.end(JSON.stringify(value)) }
    const email = input.email?.toLowerCase(), token = request.headers.authorization?.replace(/^Bearer /i, '')
    const user = !controls.expired && tokens.get(token)
    if (path === '/auth/v1/otp') { send(200, {}); return }
    if (path === '/auth/v1/verify' && input.token === '123456' && email?.endsWith('@example.test')) {
      let account = users.get(email)
      if (!account) { account = { id: crypto.randomUUID(), email, aud: 'authenticated', role: 'authenticated', created_at: new Date().toISOString(), app_metadata: { provider: 'email' }, user_metadata: {} }; users.set(email, account) }
      const jwt = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: account.id, exp: Math.floor(Date.now()/1000)+3600, aud: 'authenticated', role: 'authenticated' })).toString('base64url')}.local-fixture`
      tokens.set(jwt, account)
      send(200, { access_token: jwt, token_type: 'bearer', expires_in: 3600, refresh_token: `fixture-${account.id}`, user: account }); return
    }
    if (publicCommerce && path.startsWith('/functions/v1/') && await publicCommerce({ path, input, send })) return
    if (!user) { send(401, { message: 'Sign in again', error_code: 'bad_jwt' }); return }
    if (path === '/auth/v1/user') { send(200, user); return }
    if (commerce && path.startsWith('/functions/v1/')) {
      const handled = await commerce({ path, input, user, send })
      if (handled) return
    }
    if (path === '/auth/v1/logout') { tokens.delete(token); send(200, {}); return }
    if (path === '/rest/v1/private_profiles') {
      if (request.method === 'GET') { send(200, profiles.has(user.id) ? [profiles.get(user.id)] : []); return }
      const profile = { ...profiles.get(user.id), ...input, id: user.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
      profiles.set(user.id, profile); send(200, profile); return
    }
    if (path === '/rest/v1/player_continuity') { send(200, rows.has(user.id) ? [rows.get(user.id)] : []); return }
    if (path === '/rest/v1/rpc/sync_player_continuity') {
      const current = rows.get(user.id)
      if ((current?.revision ?? 0) !== input.expected_revision) { send(200, false); return }
      controls.writes++; rows.set(user.id, { revision: input.expected_revision+1, document: input.next_document }); send(200, true); return
    }
    if (path === '/functions/v1/delete-account') {
      rows.delete(user.id); profiles.delete(user.id); users.delete(user.email)
      for (const [key, account] of tokens) if (account.id === user.id) tokens.delete(key)
      send(200, { deleted: true }); return
    }
    send(404, { message: 'Unknown fixture endpoint' })
  })
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve))
  const apiOrigin = `http://127.0.0.1:${api.address().port}`
  const plugins = commercePage ? [{ name: 'loopback-commerce-page', enforce: 'pre', configureServer(vite) { vite.middlewares.use(commercePage) }, configurePreviewServer(vite) { vite.middlewares.use(commercePage) } }] : []
  const defines = { ...define, ...(commerce ? { 'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE': define['import.meta.env.VITE_SUPPORT_CHECKOUT_MODE'] ?? JSON.stringify('test'), 'import.meta.env.VITE_COMMERCE_SIMULATION': JSON.stringify('loopback') } : {}), 'import.meta.env.VITE_ACCOUNT_PREVIEW': JSON.stringify(accountPreview), 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(apiOrigin), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify('sb_publishable_zp09_loopback_fixture') }
  const reviewDirectory = reviewBuild ? resolve('node_modules/.tmp/garden-review-' + crypto.randomUUID()) : null
  let server
  if (reviewBuild) {
    await mkdir(reviewDirectory, {recursive:true})
    await build({mode:'garden-review',cacheDir,define:defines,build:{outDir:reviewDirectory,emptyOutDir:true}})
    server = await preview({mode:'garden-review',plugins,build:{outDir:reviewDirectory},preview:{host:'127.0.0.1',port,strictPort:!!port}})
  } else {
    server = await createServer({ cacheDir, plugins, define: defines, server: { host: '127.0.0.1', port, strictPort: !!port, hmr: hotReload, watch: { ignored: ['**/output/**', '**/planning/zenplay-2/evidence/**'] } } })
    await server.listen()
  }
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  return { origin, controls, server, api, async close() {
    if (reviewBuild) { server.httpServer.closeAllConnections(); await new Promise(resolve => server.httpServer.close(resolve)) } else await server.close()
    api.closeAllConnections(); await new Promise(resolve => api.close(resolve))
    if (reviewDirectory) { if(!reviewDirectory.startsWith(resolve('node_modules/.tmp')+sep))throw Error('Invalid review cleanup path'); await rm(reviewDirectory,{recursive:true,force:true,maxRetries:10,retryDelay:100}) }
  } }
}
