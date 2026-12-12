// Two real hashed builds on one disposable loopback origin, never a deployment.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { build } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const evidence = new URL('../planning/zenplay-2/evidence/release-readiness-20261212/pwa-two-builds/', import.meta.url)
await mkdir(evidence, { recursive: true })
const first = resolve('dist'), second = resolve('node_modules/.tmp/zenplay-release-update-b')
process.env.ZENPLAY_NOINDEX = '1'
await build({ build: { outDir: second }, plugins: [{
  name: 'isolated-release-b-marker',
  transform(code, id) {
    if (id.replaceAll('\\', '/').endsWith('/src/main.tsx')) return `globalThis.__zenplayReleaseCheck = 'B';\n${code}`
  },
}] })
const entry = html => html.match(/<script[^>]+src="([^"]+)"/)?.[1]
const entries = { a: entry(await readFile(resolve(first, 'index.html'), 'utf8')), b: entry(await readFile(resolve(second, 'index.html'), 'utf8')) }
assert.ok(entries.a && entries.b && entries.a !== entries.b, 'Real entry asset hashes must differ')
let active = first
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.opus': 'audio/ogg' }
const server = createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
  let file = resolve(active, '.' + path)
  if (file !== active && !file.startsWith(active + sep)) { response.writeHead(403).end(); return }
  try {
    if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html')
    const bytes = await readFile(file)
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(bytes)
  } catch { response.writeHead(404).end('Not found') }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const origin = `http://127.0.0.1:${server.address().port}`, browser = await openBrowser(), checks = []
const save = () => browser.evaluate(`new Promise((done,fail)=>{const opening=indexedDB.open('zenplay-local');opening.onerror=()=>fail(opening.error);opening.onsuccess=()=>{const db=opening.result,tx=db.transaction('gameSaves'),req=tx.objectStore('gameSaves').get('solitaire');let value;req.onsuccess=()=>value=req.result;tx.oncomplete=()=>{db.close();done(value)}}})`)
const ready = () => browser.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
try {
  await browser.viewport(390, 844)
  await browser.navigate(origin + '/')
  await browser.waitFor(`!!document.querySelector('#home-title')`)
  await browser.waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`)
  await browser.navigate(origin + '/')
  await browser.waitFor(`!!navigator.serviceWorker.controller`)
  await browser.navigate(origin + '/games/solitaire/'); await ready()
  await browser.waitFor(async () => !!await save())
  const before = await save()
  await browser.evaluate(`localStorage.setItem('zenplay-release-check','retain me');window.__activeHandCheck=true`)
  active = second
  await browser.evaluate(`navigator.serviceWorker.getRegistration().then(r=>r.update())`)
  await browser.waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.waiting)`)
  assert.equal(await browser.evaluate('window.__activeHandCheck'), true)
  assert.equal(await browser.evaluate(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='Update now')`), false)
  assert.equal(await browser.evaluate('globalThis.__zenplayReleaseCheck'), undefined)
  assert.equal((await save()).sessionId, before.sessionId)
  checks.push('Different hashed entry and HTML precache revisions install; active hand stays on A without reload')
  await browser.click('a[aria-label="Back to Games"]')
  await browser.waitFor(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='Update now')`)
  await browser.clickText('Later')
  assert.equal(await browser.evaluate(`navigator.serviceWorker.getRegistration().then(r=>!!r?.waiting)`), true)
  assert.equal(await browser.evaluate('globalThis.__zenplayReleaseCheck'), undefined)
  checks.push('Later keeps build A active while build B waits')
  await browser.navigate(origin + '/')
  await browser.waitFor(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='Update now')`)
  await browser.clickText('Update now')
  await browser.waitFor(`globalThis.__zenplayReleaseCheck==='B' && !!document.querySelector('#home-title')`)
  assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-release-check')`), 'retain me')
  await browser.navigate(origin + '/games/solitaire/'); await ready()
  const after = await save()
  assert.equal(after.sessionId, before.sessionId)
  assert.deepEqual(after.state.gameState, before.state.gameState)
  checks.push('Explicit update loads the new hashed app entry and retains the exact saved hand/local storage')
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate(origin + '/'); await browser.waitFor(`globalThis.__zenplayReleaseCheck==='B' && !!document.querySelector('#home-title')`)
  await browser.navigate(origin + '/games/solitaire/'); await ready()
  assert.equal((await save()).sessionId, before.sessionId)
  assert.equal(await browser.evaluate('globalThis.__zenplayReleaseCheck'), 'B')
  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  checks.push('Updated B Home and Solitaire reopen offline with the retained hand and no runtime exceptions')
  await writeFile(new URL('checks.json', evidence), JSON.stringify({ at: new Date().toISOString(), infrastructure: 'Two actual local Vite builds on a single loopback origin; isolated desktop Edge, not physical installed PWA or hosted CDN', entries, checks, passed: true, deployment: false, screenshots: 0 }, null, 2) + '\n')
  console.log(`PASS two-build PWA update: ${checks.length} checks; changed hashed assets; save retained; offline B`)
} finally { browser.close(); await new Promise(done => server.close(done)) }
