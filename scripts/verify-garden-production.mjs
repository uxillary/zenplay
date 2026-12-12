import assert from 'node:assert/strict'
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { preview } from 'vite'
const output = new URL(process.env.ZENPLAY_GARDEN_EVIDENCE || '../planning/zenplay-2/evidence/english-garden-bundle-20261212/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
try {
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  for (const path of ['/dev/english-garden/', '/dev/english-garden-purchase/']) assert.equal((await fetch(origin + path)).status, 404, path)
  const assets = await readdir(new URL('../dist/assets/', import.meta.url))
  for (const file of assets.filter(file => /\.(js|css)$/.test(file))) {
    const contents = await readFile(new URL(`../dist/assets/${file}`, import.meta.url), 'utf8')
    assert.ok(!/garden-purchase-offer|garden-purchased-back|collection_english_garden_gbp|data-garden-message/.test(contents), `${file} must exclude the bundle pilot`)
  }
  const result = { developmentRoutes: '404', productionAssets: 'Pilot UI, styles, artwork and offer absent', hostedOrLiveChanges: 'None' }
  await writeFile(new URL('production-guards.json', output), JSON.stringify(result, null, 2) + '\n')
  console.log('PASS English Garden production guards: both DEV routes 404; pilot absent from production assets')
} finally { await new Promise(resolve => server.httpServer.close(resolve)) }
