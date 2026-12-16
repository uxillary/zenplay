// Bounded visual review and isolation checks for the first collection proposal.
import assert from 'node:assert/strict'
import { mkdir, writeFile, readdir, readFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL('../planning/zenplay-2/evidence/english-garden-20261212/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, waitFor, evaluate, viewport, clickText } = browser
const checks = [], layouts = []
let production
try {
  await viewport(1440, 1050)
  await navigate(`${origin}/dev/english-garden/`)
  await waitFor(`!!document.querySelector('.garden-board')`)
  await waitFor(`getComputedStyle(document.querySelector('.garden-table')).display==='block'`)
  assert.equal(await evaluate(`document.querySelector('meta[name="robots"]').content`), 'noindex,nofollow')
  const baseline = await evaluate(`JSON.stringify({...localStorage})`)
  const initial = await evaluate(`getComputedStyle(document.querySelector('.garden-table .zen-card-back')).backgroundImage`)
  assert.match(initial, /data:image\/svg/)
  assert.equal(await evaluate(`document.querySelectorAll('.garden-table .zen-card-face--simplified-court').length`), 3)
  const faces = await evaluate(`document.querySelector('.garden-table').innerHTML`)
  await clickText('Standard')
  assert.doesNotMatch(await evaluate(`getComputedStyle(document.querySelector('.garden-table .zen-card-back')).backgroundImage`), /data:image\/svg/)
  assert.equal(await evaluate(`document.querySelector('.garden-table').innerHTML`), faces, 'Comparison only changes materials')
  await clickText('English Garden')
  await browser.screenshot(new URL('collection-desktop-final.png', output), true)
  await clickText('On your profile')
  assert.ok(await evaluate(`!!document.querySelector('.garden-profile-scene .garden-avatar--botanical')`))
  await clickText('Standard')
  assert.equal(await evaluate(`!!document.querySelector('.garden-profile-scene .garden-avatar--botanical')`), false)
  await clickText('English Garden')
  await clickText('At the table')
  await clickText('Check readability in this preview')
  await browser.click('.garden-accessibility input')
  assert.match(await evaluate(`getComputedStyle(document.querySelector('.garden-table .zen-card-back')).backgroundImage`), /back-high-contrast/)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.garden-board')).backgroundColor`), 'rgb(0, 0, 0)')
  await browser.click('.garden-accessibility label:nth-of-type(2) input')
  assert.equal(await evaluate(`document.querySelector('.garden-table').dataset.cardStyle`), 'large-print')
  await browser.click('.garden-accessibility input')
  await browser.click('.garden-accessibility label:nth-of-type(2) input')
  await clickText('Check readability in this preview')
  for (const width of [320, 390, 768, 1440]) {
    await viewport(width, 1000)
    const layout = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth})`)
    assert.ok(layout.scroll <= layout.width + 1, JSON.stringify(layout))
    assert.ok(await evaluate(`(()=>{const board=document.querySelector('.garden-board').getBoundingClientRect();return [...document.querySelectorAll('.garden-table .zen-playing-card')].every(e=>{const r=e.getBoundingClientRect();return r.left>=board.left&&r.right<=board.right&&r.bottom<=board.bottom})})()`), `All sample cards visible at ${width}`)
    layouts.push(layout)
    if (width === 390) {
      await browser.screenshot(new URL('collection-phone-final.png', output), true)
      await clickText('On your profile')
      await browser.screenshot(new URL('profile-phone-final.png', output))
      await clickText('At the table')
    }
  }
  await viewport(390, 1000)
  await evaluate(`document.documentElement.style.fontSize='200%'`)
  assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), '200% text stays in the viewport')
  await evaluate(`document.documentElement.style.fontSize=''`)
  assert.equal(await evaluate(`JSON.stringify({...localStorage})`), baseline, 'Preview never writes preferences or ownership')
  assert.deepEqual(await evaluate(`indexedDB.databases().then(x=>x.map(d=>d.name))`), [], 'Preview never opens player databases')
  assert.equal(await evaluate(`document.querySelectorAll('.garden-review button:not(:disabled)').length`), 4)
  assert.equal(await evaluate(`document.querySelector('.garden-unavailable').disabled`), true)
  assert.equal(await evaluate(`performance.getEntriesByType('resource').some(r=>/supabase|stripe/.test(r.name))`), false)
  checks.push('Real Classic Simplified faces retained; material comparison, profile view, High Contrast and Large Print work')
  checks.push('320/390/768/1440 layouts and 200% text reflow; three new screenshots')
  checks.push('No storage/database writes, provider requests, ownership grants or enabled purchase control')

  production = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  const productionOrigin = `http://127.0.0.1:${production.httpServer.address().port}`
  const response = await fetch(`${productionOrigin}/dev/english-garden/`)
  assert.equal(response.status, 404, 'Development review has no production route')
  const names = await readdir(new URL('../dist/assets/', import.meta.url))
  for (const name of names.filter(name=>/\.(js|css)$/.test(name))) {
    const text = await readFile(new URL(`../dist/assets/${name}`, import.meta.url), 'utf8')
    assert.ok(!/garden-review-note|garden-avatar--botanical|botanical Solitaire card back/.test(text), `${name} must exclude collection review`)
  }
  checks.push('Production returns 404 for review URL; prototype code, CSS and inline artwork absent from built assets')
  await writeFile(new URL('checks.json', output), JSON.stringify({ checks, layouts, browser: browser.version }, null, 2) + '\n')
  console.log(`PASS English Garden: ${checks.length} groups. Evidence: ${output.pathname}`)
} finally {
  await browser.close()
  await server.close()
  await production?.httpServer.close()
}
