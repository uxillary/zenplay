// Read-only public probe. Never logs provider tokens or complete HTML.
import { mkdir, writeFile } from 'node:fs/promises'
const output = new URL('../planning/zenplay-2/evidence/zp10/', import.meta.url)
await mkdir(output, { recursive: true })
const results = []
for (const path of ['/', '/robots.txt', '/sitemap.xml', '/games/sudoku/', '/profile/', '/daily/']) {
  try {
    const response = await fetch(`https://playadfree.games${path}`, { signal: AbortSignal.timeout(15000) })
    const html = await response.text()
    results.push({ path, status: response.status, robotsHeader: response.headers.get('x-robots-tag'),
      robotsMeta: html.match(/<meta[^>]*name="robots"[^>]*>/)?.[0] ?? null,
      indexing: html.match(/data-indexing="([^"]+)"/)?.[1] ?? null,
      canonical: html.match(/rel="canonical" href="([^"]+)"/)?.[1] ?? null,
      cloudflareBeacon: html.includes('static.cloudflareinsights.com/beacon.min.js'),
      ...(path === '/robots.txt' ? { body: html } : {}),
      ...(path === '/sitemap.xml' ? { urls: [...html.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]) } : {}),
    })
  } catch (error) { results.push({ path, error: String(error), cause: String(error.cause ?? '') }) }
}
await writeFile(new URL('production-readonly.json', output), JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2))
console.log(JSON.stringify(results, null, 2))
if (results.some(result => result.error)) process.exitCode = 1
