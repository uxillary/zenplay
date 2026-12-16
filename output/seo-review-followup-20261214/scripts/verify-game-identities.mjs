// Production-only checks complement the source unit tests and SEO verifier.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { gameCatalogue } from '../src/app/gameCatalogue.ts'
import { identityLinks, identityMeta, manifestForGame, rootIdentity } from '../src/app/applicationIdentity.ts'
import { pageRoutes } from '../src/app/navigation.ts'
import { identityForNavigation } from '../src/app/routeIdentity.ts'

const read = path => readFile(new URL(`../dist/${path}`, import.meta.url))
const sw = (await read('sw.js')).toString()
const entries = [...sw.matchAll(/\{url:"([^"]+)",revision:(?:"([^"]+)"|null)\}/g)]
for (const { path, navigation } of pageRoutes) {
  const app = identityForNavigation(navigation)
  const html = (await read(`${path.slice(1)}index.html`)).toString()
  for (const { rel, href } of identityLinks(app)) assert.ok(html.includes(`rel="${rel}" href="${href}"`), `${path}: ${rel}`)
  for (const { name, content } of identityMeta(app)) assert.ok(html.includes(`name="${name}" content="${content.replaceAll('&', '&amp;')}"`), `${path}: ${name}`)
  assert.equal([...html.matchAll(/rel="manifest"/g)].length, 1)
  assert.equal([...html.matchAll(/rel="apple-touch-icon"/g)].length, 1)
  if (navigation.screen === 'game') assert.ok(!html.includes('href="/manifest.webmanifest"'))
}
for (const game of gameCatalogue) {
  const manifestFile = game.identity.manifest.slice(1)
  const bytes = await read(manifestFile)
  assert.deepEqual(JSON.parse(bytes), manifestForGame(game))
  const entry = entries.find(([,url]) => url === manifestFile)
  assert.ok(entry, `Offline manifest: ${manifestFile}`)
  assert.equal(entry[2], createHash('md5').update(bytes).digest('hex'))
  for (const { src } of manifestForGame(game).icons) {
    assert.ok((await read(src.slice(1))).length > 0)
    assert.equal(entries.some(([,url]) => url === src.slice(1)), !src.includes('512'), `Only smaller icons precached: ${src}`)
  }
  const html = (await read(`${game.target.slice(1)}index.html`)).toString()
  assert.ok(html.includes('Add to home screen') || html.includes('to home screen'))
  assert.ok(html.includes('home-screen apps can have separate saves'))
  assert.doesNotMatch(html, /<img[^>]*src="[^"]*icon-512/, 'Gameplay must not load large icon images')
}
const root = JSON.parse(await read(rootIdentity.manifest.slice(1)))
assert.match(sw, /zenplay-game-install-icons/)
assert.match(sw, /NetworkFirst\(\{cacheName:"zenplay-game-install-icons"/, 'Requested installation artwork must refresh online after updates')
assert.deepEqual([root.id,root.name,root.short_name,root.scope,root.start_url,root.theme_color,root.background_color], ['/', 'ZenPlay', 'ZenPlay', '/', '/', '#1e4e37', '#f1ede2'])
assert.equal(root.icons.length,3)
assert.equal(root.icons[0].src,'icons/icon-192.png')
console.log('PASS eight production manifests, all route identity metadata, unchanged root identity, offline manifests/icons and final Workbox revisions')
