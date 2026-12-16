// Owner-only HTTPS review. Static preview assets + a narrow proxy to isolated Supabase.
import assert from 'node:assert/strict'
import { createServer, request as httpRequest } from 'node:http'
import { spawn } from 'node:child_process'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { readFile, writeFile, stat, mkdir } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import { build } from 'vite'
import { openPreviewStack, previewDirectory } from './account-sync-preview-runtime.mjs'

const controlFile = resolve(previewDirectory, 'control.json')
if (process.argv.includes('--stop')) {
  const control = JSON.parse(await readFile(controlFile, 'utf8'))
  const response = await fetch(`http://127.0.0.1:${control.port}/__review/stop`, { method: 'POST', headers: { 'x-review-admin': control.admin } })
  assert.equal(response.status, 200); console.log('Stopping the isolated review; test progress will be retained.'); process.exit(0)
}
assert.equal(process.argv.length, 2)
await mkdir(previewDirectory, { recursive: true })
const access = randomBytes(24).toString('base64url'), admin = randomBytes(24).toString('base64url')
const equal = (a, b) => { const left = Buffer.from(a ?? ''), right = Buffer.from(b); return left.length === right.length && timingSafeEqual(left, right) }
const testEmails = new Set(['player@example.test', 'other@example.test'])
const cookie = 'zenplay_review=' + access
const artifact = resolve(previewDirectory, 'site')
let backend, origin, tunnel, ready = false, closing = false
const send = (res, status, body, type = 'text/plain; charset=utf-8') => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow, noarchive' }); res.end(body) }
const bodyOf = async req => { let text = ''; for await (const part of req) { text += part; if (text.length > 9_000_000) throw Error('Request too large') } return text }
const unlockPage = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>ZenPlay private review</title><body style="font:18px system-ui;background:#f4f0e6;color:#183e31;max-width:32rem;margin:12vh auto;padding:24px"><h1>ZenPlay · ZP09 review</h1><p>Open the private review link supplied in your chat.</p><p id="state" role="status"></p><script>const token=new URLSearchParams(location.hash.slice(1)).get('review');if(token){history.replaceState(null,'',location.pathname);document.querySelector('#state').textContent='Opening your isolated preview…';fetch('/__review/unlock',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})}).then(r=>{if(!r.ok)throw Error();location.replace('/profile/')}).catch(()=>document.querySelector('#state').textContent='This review link could not be opened. Ask for the current link.');}</script></body></html>`
const guide = `(()=>{const accounts=['player@example.test','other@example.test'];const observer=new MutationObserver(()=>{const input=document.querySelector('#account-code');if(!input||document.querySelector('#review-code'))return;const box=document.createElement('div');box.id='review-code';box.style='margin:12px 0;padding:12px;border:1px solid currentColor;border-radius:12px';const button=document.createElement('button');button.type='button';button.className='zen-game-button';button.textContent='Get test sign-in code';const result=document.createElement('p');result.setAttribute('role','status');button.onclick=async()=>{button.disabled=true;result.textContent='Checking local test mail…';try{const email=document.querySelector('#account-email')?.value||sessionStorage.getItem('zp09-review-email')||accounts[0];const response=await fetch('/__review/code?email='+encodeURIComponent(email));if(!response.ok)throw Error();const value=await response.json();result.textContent=value.code?'Your test code: '+value.code:'No code yet. Wait a moment and try again.';}catch{result.textContent='Connect to the preview and try again.'}button.disabled=false;};box.append(button,result);input.parentElement.append(box);});observer.observe(document.body,{subtree:true,childList:true});document.addEventListener('input',event=>{if(event.target.id==='account-email')sessionStorage.setItem('zp09-review-email',event.target.value.trim().toLowerCase())});})();`
const proxy = (req, res, path) => {
  const target = new URL(path, backend.api), headers = { ...req.headers, host: target.host }
  delete headers.cookie; delete headers['x-review-admin']; delete headers['cf-connecting-ip']
  const upstream = httpRequest(target, { method: req.method, headers }, response => {
    res.writeHead(response.statusCode, { ...response.headers, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' }); response.pipe(res)
  })
  upstream.on('error', () => { if (!res.headersSent) send(res, 502, 'Isolated backend unavailable. Local progress stays on this device.'); else res.destroy() })
  req.pipe(upstream)
}
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    if (url.pathname === '/__review/stop') {
      if (req.method !== 'POST' || !equal(req.headers['x-review-admin'], admin)) return send(res, 403, 'Denied')
      send(res, 200, 'Stopping'); void shutdown(); return
    }
    if (url.pathname === '/__review/unlock') {
      if (req.method !== 'POST') return send(res, 405, 'POST required')
      let value; try { value = JSON.parse(await bodyOf(req)) } catch { return send(res, 400, 'Invalid request') }
      if (!equal(value.token, access)) return send(res, 403, 'Private review link required')
      res.setHeader('Set-Cookie', cookie + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800')
      return send(res, 200, 'Unlocked')
    }
    const authorised = (req.headers.cookie ?? '').split(';').map(part => part.trim()).some(part => equal(part, cookie))
    if (!authorised) return send(res, url.pathname === '/' || url.pathname === '/profile/' ? 200 : 401, unlockPage, 'text/html; charset=utf-8')
    if (!ready) return send(res, 503, 'Preparing the isolated preview. Please refresh shortly.')
    if (url.pathname === '/__review/code') {
      const email = url.searchParams.get('email')?.toLowerCase(); if (!testEmails.has(email)) return send(res, 403, 'Use a review test account')
      const messages = await (await fetch(backend.mail + '/api/v1/messages')).json()
      const mail = (messages.messages ?? []).find(message => message.To.some(to => to.Address === email))
      let code = null
      if (mail) { const message = await (await fetch(backend.mail + '/api/v1/message/' + mail.ID)).json(); code = (message.Text || message.HTML || '').match(/\b\d{6}\b/)?.[0] ?? null }
      return send(res, 200, JSON.stringify({ code }), 'application/json')
    }
    if (url.pathname === '/__review/guide.js') return send(res, 200, guide, 'text/javascript; charset=utf-8')
    if (url.pathname.startsWith('/__supabase/')) {
      const path = url.pathname.slice('/__supabase'.length)
      const allowed = /^\/auth\/v1\/(otp|verify|token|user|logout)$/.test(path) || /^\/rest\/v1\/(player_continuity|private_profiles|rpc\/sync_player_continuity)$/.test(path) || path === '/functions/v1/delete-account'
      if (!allowed) return send(res, 403, 'This endpoint is outside the account review')
      if (path === '/auth/v1/otp') {
        const text = await bodyOf(req); const value = JSON.parse(text)
        if (!testEmails.has(value.email?.toLowerCase())) return send(res, 400, JSON.stringify({ msg: 'Use player@example.test or other@example.test in this isolated review.' }), 'application/json')
        const response = await fetch(backend.api + path, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: backend.publicKey }, body: text })
        return send(res, response.status, await response.text(), 'application/json')
      }
      return proxy(req, res, path + url.search)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'GET required')
    if (url.pathname === '/robots.txt') return send(res, 200, 'User-agent: *\nDisallow: /\n')
    if (/\/(?:\.|@)|\.map$/.test(url.pathname)) return send(res, 404, 'Not found')
    let path = resolve(artifact, '.' + decodeURIComponent(url.pathname))
    if (!path.startsWith(artifact + sep) && path !== artifact) return send(res, 404, 'Not found')
    if ((await stat(path).catch(() => null))?.isDirectory()) path = resolve(path, 'index.html')
    if (!(await stat(path).catch(() => null))?.isFile()) return send(res, 404, 'Not found')
    const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.opus': 'audio/ogg', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' }
    let bytes = await readFile(path)
    if (extname(path) === '.html') bytes = Buffer.from(bytes.toString().replace('</body>', '<script defer src="/__review/guide.js"></script></body>'))
    res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream', 'X-Robots-Tag': 'noindex, nofollow, noarchive', 'Cache-Control': 'no-cache' }); res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch { if (!res.headersSent) send(res, 500, 'Preview request could not finish. Please retry.'); else res.destroy() }
})
async function shutdown() {
  if (closing) return; closing = true
  tunnel?.kill(); server.closeAllConnections(); server.close()
  try { backend?.stop() } finally { await writeFile(controlFile, JSON.stringify({ status: 'stopped', progressRetained: true }, null, 2)); process.exit(0) }
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => void shutdown())

try {
  console.log('Preparing isolated owner-review Supabase…')
  backend = await openPreviewStack()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const port = server.address().port
  const executable = resolve(previewDirectory, 'cloudflared.exe')
  const release = 'https://github.com/cloudflare/cloudflared/releases/download/2026.12.0/cloudflared-windows-amd64.exe'
  let binary = await readFile(executable).catch(() => null)
  if (!binary) { const response = await fetch(release); assert.ok(response.ok); binary = Buffer.from(await response.arrayBuffer()); await writeFile(executable, binary) }
  assert.equal(createHash('sha256').update(binary).digest('hex'), 'd0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba')
  const tunnelConfig = resolve(previewDirectory, 'cloudflared.yml')
  await writeFile(tunnelConfig, 'no-autoupdate: true\n')
  tunnel = spawn(executable, ['tunnel', '--config', tunnelConfig, '--no-autoupdate', '--protocol', 'http2', '--url', 'http://127.0.0.1:' + port], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  origin = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Temporary HTTPS tunnel did not become ready')), 60000)
    const found = bytes => { const match = bytes.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/); if (match) { clearTimeout(timer); resolve(match[0]) } }
    tunnel.stdout.on('data', found); tunnel.stderr.on('data', found); tunnel.once('error', reject); tunnel.once('exit', () => { clearTimeout(timer); reject(Error('Temporary tunnel exited')) })
  })
  await backend.allowOrigin(origin)
  console.log('Building private review assets…')
  await build({ build: { ssr: 'src/seo/render.tsx', outDir: 'dist-ssr' } })
  await build({ mode: 'account-review', define: { 'import.meta.env.DEV': 'true', 'import.meta.env.VITE_ACCOUNT_PREVIEW': 'true', 'import.meta.env.VITE_ACCOUNT_PREVIEW_LABEL': JSON.stringify('ZP09 review · isolated test accounts'), 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(origin + '/__supabase'), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(backend.publicKey) }, build: { outDir: artifact, emptyOutDir: true } })
  ready = true
  await writeFile(controlFile, JSON.stringify({ status: 'ready', pid: process.pid, port, origin, entry: origin + '/#review=' + access, access, admin, startedAt: new Date().toISOString() }, null, 2), { mode: 0o600 })
  console.log('Isolated HTTPS review ready. Private access details are in the ignored control file.')
} catch (error) {
  console.error('Owner preview startup failed:', error.message?.split('\n')[0]); await shutdown()
}
