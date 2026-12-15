import assert from 'node:assert/strict'
import test from 'node:test'
import { allowIndexing, headersTxt, indexableRoutes, redirectsTxt, robotsTxt, sitemapXml } from './discovery.ts'
import { serializeStructuredData } from './publicContent.ts'

test('sitemap includes Home, nine games and thirty-three public editorial routes only', () => {
  assert.equal(indexableRoutes.length, 43)
  assert.equal((sitemapXml().match(/<loc>/g) ?? []).length, 43)
  assert.doesNotMatch(sitemapXml(), /lastmod/)
  for (const path of ['/collections/', '/achievements/', '/journal/', '/daily/', '/journeys/', '/settings/', '/profile/', '/support/', '/install/', '/404.html']) assert.ok(!sitemapXml().includes(`<loc>https://playadfree.games${path}</loc>`))
  assert.match(robotsTxt(true), /Sitemap: https:\/\/playadfree.games\/sitemap.xml/)
  const redirects = redirectsTxt().trim().split('\n')
  assert.equal(redirects.length, 53)
  assert(redirects.includes('/profile-stars/terms /profile-stars/terms/ 301'))
  assert.match(headersTxt(true), /\/daily\/\n {2}X-Robots-Tag: noindex/)
  assert.ok(redirects.every(line => line.endsWith('/ 301') && !line.includes('*')))
})

test('preview indexing fails closed on unconfirmed Cloudflare branches', () => {
  assert.equal(allowIndexing({ mode: 'production' }), true)
  assert.equal(allowIndexing({ mode: 'development' }), false)
  assert.equal(allowIndexing({ mode: 'production', forceNoindex: '1' }), false)
  assert.equal(allowIndexing({ mode: 'production', cloudflare: '1', branch: 'main' }), false)
  assert.equal(allowIndexing({ mode: 'production', cloudflare: '1', branch: 'preview', productionBranch: 'main' }), false)
  assert.equal(allowIndexing({ mode: 'production', cloudflare: '1', branch: 'main', productionBranch: 'main' }), true)
  assert.match(headersTxt(false), /^\/\*\n {2}X-Robots-Tag: noindex/)
  assert.doesNotMatch(headersTxt(true), /^\/\*/)
  assert.match(robotsTxt(false), /Disallow: \//)
})

test('JSON-LD escapes script delimiters and retains exact data after JSON parsing', () => {
  const data = { text: '</script><script>alert(1)</script>' }
  const serialized = serializeStructuredData(data)
  assert.doesNotMatch(serialized, /</)
  assert.deepEqual(JSON.parse(serialized), data)
})

test('privacy contact HTML prevents CDN email rewriting on both production and preview policies', () => {
  for (const indexing of [false, true]) {
    const headers = headersTxt(indexing)
    assert.match(headers, /\/privacy\n {2}Cache-Control: no-transform\n/)
    assert.match(headers, /\/privacy\/\*\n {2}Cache-Control: no-transform\n/)
    assert.match(headers, /\/profile-stars\/terms\/\*\n {2}Cache-Control: no-transform\n/)
  }
})

test('Pages aliases and deployment hosts stay noindex when the custom domain is public', () => {
  for (const indexing of [false, true]) {
    const headers = headersTxt(indexing)
    assert.match(headers, /https:\/\/:project\.pages\.dev\/\*\n {2}X-Robots-Tag: noindex/)
    assert.match(headers, /https:\/\/:version\.:project\.pages\.dev\/\*\n {2}X-Robots-Tag: noindex/)
  }
})
