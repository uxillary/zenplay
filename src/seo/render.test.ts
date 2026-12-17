import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer, type ViteDevServer } from 'vite'
import react from '@vitejs/plugin-react'
import { pageRoutes } from '../app/navigation.ts'
import { identityForNavigation } from '../app/routeIdentity.ts'

let server: ViteDevServer
let renderDocument: typeof import('./render.tsx').renderDocument
const template = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')

before(async () => {
  server = await createServer({ configFile: false, plugins: [react()], optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom' })
  renderDocument = (await server.ssrLoadModule('/src/seo/render.tsx')).renderDocument
})
after(async () => { await server?.close() })

test('each prerendered route exposes exactly its own application identity before JavaScript', () => {
  for (const { path, navigation } of pageRoutes) {
    const identity = identityForNavigation(navigation)
    const html = renderDocument(template, path)
    assert.equal((html.match(/rel="manifest"/g) ?? []).length, 1)
    assert.ok(html.includes(`rel="manifest" href="${identity.manifest}"`), path)
    assert.ok(html.includes(`rel="apple-touch-icon" href="${identity.icons.apple}"`), path)
    assert.ok(html.includes(`rel="icon" href="${identity.icons.favicon}"`), path)
    assert.ok(html.includes(`name="apple-mobile-web-app-title" content="${identity.shortName.replaceAll('&', '&amp;')}"`))
    if (navigation.screen === 'game') {
      assert.ok(!html.includes('href="/manifest.webmanifest"'))
      assert.match(html, /home-screen apps can have separate saves/)
    }
  }
})

test('public HTML is deterministic, distinct and contains useful content without a board or private state', () => {
  const home = renderDocument(template, '/')
  const solitaire = renderDocument(template, '/games/solitaire/')
  assert.equal(renderDocument(template, '/games/solitaire/'), solitaire)
  assert.notEqual(home, solitaire)
  assert.match(home, /href="\/games\/solitaire\/"/)
  assert.match(solitaire, /Klondike Solitaire/)
  assert.match(solitaire, /Only a King may start an empty column/)
  assert.match(solitaire, /aria-label="Solitaire game"/)
  assert.match(solitaire, /role="status" aria-live="polite">Loading game/)
  assert.match(solitaire, /href="\/"/)
  for (const html of pageRoutes.filter(route => route.navigation.screen === 'home' || route.navigation.screen === 'game').map(route => renderDocument(template, route.path))) {
    assert.equal((html.match(/<main\b/g) ?? []).length, 1)
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1)
    assert.equal((html.match(/<title>/g) ?? []).length, 1)
    assert.equal((html.match(/name="description"/g) ?? []).length, 1)
    assert.equal((html.match(/rel="canonical"/g) ?? []).length, 1)
    assert.match(html, /<noscript>.*Playing games needs JavaScript/)
    assert.doesNotMatch(html, /zen-solitaire-table|zen-playing-card|sessionId|zenplay-settings|publishableKey|<!--seo-head-->/)
  }
  assert.match(solitaire, /<title>Free Solitaire, No Adverts — ZenPlay<\/title>/)
  assert.match(solitaire, /rel="canonical" href="https:\/\/playadfree.games\/games\/solitaire\/"/)
  assert.match(home, /rel="canonical" href="https:\/\/playadfree.games\/"/)
})

test('the client boundary produces exactly the same first-render markup as the static shell', async () => {
  const { PublicShell } = await server.ssrLoadModule('/src/seo/PublicShell.tsx')
  const { Bootstrap } = await server.ssrLoadModule('/src/seo/Bootstrap.tsx')
  for (const { navigation } of pageRoutes) {
    const client = renderToString(createElement(Bootstrap, { navigation }))
    assert.equal(client, renderToString(createElement(PublicShell, { navigation })))
    if (navigation.screen === 'game') assert.match(client, /zen-game-stage/)
    else if (navigation.screen === 'home') assert.match(client, /Your games room/)
    else assert.doesNotMatch(client, /Page not found/)
  }
})

test('all eight game pages put real teaching and related links inside a closed native disclosure', () => {
  for (const { path, navigation } of pageRoutes.filter(route => route.navigation.screen === 'game')) {
    const html = renderDocument(template, path)
    // Install help can contain its own disclosure; match the entire outer panel.
    const opening = /<details\b[^>]*>/.exec(html)
    let help: [string, string] | null = null
    if (opening) {
      const tags = /<\/?details\b[^>]*>/g
      tags.lastIndex = opening.index + opening[0].length
      let depth = 1
      for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
        depth += tag[0].startsWith('</') ? -1 : 1
        if (depth === 0) {
          help = [html.slice(opening.index, tags.lastIndex), html.slice(opening.index + opening[0].length, tag.index)]
          break
        }
      }
    }
    assert.ok(help, path)
    assert.doesNotMatch(help[0].slice(0, help[0].indexOf('>')), /\bopen\b/)
    assert.match(help[1], /<summary[^>]*aria-label="Help &amp; rules"/)
    assert.match(help[1], /How to play|Controls|All rules &amp; keyboard controls/)
    assert.match(help[1], /Tips/)
    assert.match(help[1], /aria-label="Related games"/)
    assert.match(html, /aria-label="Display and accessibility preferences"/)
    const outsideHelp = html.replace(help[0], '')
    assert.doesNotMatch(outsideHelp, /game-rules-title|Related games|how-to-play/)
    assert.match(outsideHelp, /zen-game-stage/)
    assert.equal(navigation.screen, 'game')
  }
})

test('missing pages are noindex and cannot claim a game or homepage canonical', () => {
  const html = renderDocument(template, '/404.html')
  assert.match(html, /Page not found/)
  assert.match(html, /name="robots" content="noindex,follow"/)
  assert.doesNotMatch(html, /rel="canonical"|Solitaire game|zen-solitaire-table/)
})

test('the renderer rejects an already-rendered template', () => {
  assert.throws(() => renderDocument(renderDocument(template, '/'), '/'), /unrendered Vite HTML template/)
})

test('every catalogue/utility shell has unique metadata, correct indexing and parseable structured data', () => {
  const titles = new Set<string>(), descriptions = new Set<string>()
  for (const { path, navigation } of pageRoutes) {
    const html = renderDocument(template, path)
    const title = html.match(/<title>(.*?)<\/title>/)![1]
    const description = html.match(/name="description" content="([^"]+)"/)![1]
    assert.ok(!titles.has(title), path); titles.add(title)
    assert.ok(!descriptions.has(description), path); descriptions.add(description)
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1)
    assert.equal((html.match(/<main\b/g) ?? []).length, 1)
    assert.ok(html.includes(`href="https://playadfree.games${path}"`), path)
    assert.match(html, /property="og:title"/)
    assert.match(html, /name="twitter:card" content="summary"/)
    const publicPage = ['home', 'game', 'discover', 'guide', 'article'].includes(navigation.screen)
    assert.ok(html.includes(`name="robots" content="${publicPage ? 'index' : 'noindex'},follow"`), path)
    const json = html.match(/<script id="zenplay-structured-data" type="application\/ld\+json">(.*?)<\/script>/)?.[1]
    if (publicPage) { assert.ok(json, path); assert.equal(JSON.parse(json)['@context'], 'https://schema.org') }
    else assert.equal(json, undefined)
    assert.match(renderDocument(template, path, { noindex: true }), /name="robots" content="noindex,follow"/)
  }
})
