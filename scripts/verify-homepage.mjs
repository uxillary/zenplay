// Targeted ZP02 acceptance. Reuses the isolated Edge driver; at most six captures.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { preview } from 'vite'

const server = process.env.ZENPLAY_TEST_ORIGIN ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = process.env.ZENPLAY_TEST_ORIGIN ?? `http://127.0.0.1:${server.httpServer.address().port}`
const output = new URL('../planning/zenplay-2/evidence/zp02/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await openBrowser()
const { evaluate, navigate, viewport, waitFor, click, send } = browser
const results = []
const checkLayout = async (width, scale = 1) => {
  await viewport(width, 1000)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale', ${scale})`)
  const layout = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,cards:document.querySelectorAll('.zen-game-card').length,overflow:[...document.querySelectorAll('.zp-home-header a,.zp-game-caption,.zp-primary-link')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)})`)
  assert.ok(layout.scroll <= layout.width + 1, JSON.stringify(layout))
  assert.equal(layout.cards, 8)
  assert.deepEqual(layout.overflow, [])
  results.push({ width, scale, ...layout })
}
const capture = name => browser.screenshot(new URL(name + '.png', output), true)
try {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] })
  await navigate(origin)
  await waitFor(`!!document.querySelector('.zp-home-options a[href="/profile/"]')`)
  assert.equal(await evaluate(`document.querySelectorAll('.zen-game-card').length`), 8)
  assert.equal(await evaluate(`document.querySelectorAll('a.zen-game-button--primary').length`), 0, 'No invented Continue')
  assert.equal(await evaluate(`document.querySelector('.zp-primary-link').textContent.trim()`), 'Play Solitaire →')
  assert.equal(await evaluate(`/Daily Table|Keepsakes|achievement/i.test(document.querySelector('.zen-home').textContent)`), false)
  for (const width of [1440, 1024, 768, 390, 360, 320]) {
    await checkLayout(width)
  }
  for (const width of [1280, 390, 320]) await checkLayout(width, 1.25)
  await checkLayout(320, 2)
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  await evaluate(`[...document.querySelectorAll('.zen-pwa-notice button')].find(e=>e.textContent==='Dismiss')?.click()`)
  for (const width of [1440, 768, 390]) { await checkLayout(width); await capture(`home-${width}`) }
  // Keyboard skip and focus visibility, native discovery anchor.
  await navigate(origin)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  assert.equal(await evaluate(`document.activeElement.textContent`), 'Skip to content')
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  assert.equal(await evaluate(`document.activeElement.id`), 'main-content')
  await click('.zp-browse-link')
  await waitFor(`location.hash==='#games'`)
  await click('.zp-home-options a[href="/settings/"]')
  await waitFor(`location.pathname==='/settings/' && !!document.querySelector('h1')`)
  await evaluate('history.back()')
  await waitFor(`!!document.querySelector('#home-title')`)
  assert.equal(await evaluate(`document.activeElement.id`), 'home-title')
  await checkLayout(390)
  await click('.zp-primary-link', true)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const db=r.result;const q=db.transaction('gameSaves').objectStore('gameSaves').get('solitaire');q.onsuccess=()=>{db.close();done(!!q.result)}}})`)
  await click('a[aria-label="Back to Games"]')
  await waitFor(`document.querySelector('.zp-primary-link')?.textContent.includes('Continue Solitaire')`)
  await capture('continue-390')
  await click('.zp-primary-link', true)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await click('a[aria-label="Back to Games"]')
  await waitFor(`!!document.querySelector('#home-title')`)
  await evaluate(`document.documentElement.classList.add('dark')`)
  await capture('dark-390')
  await evaluate(`document.documentElement.classList.remove('dark'); document.documentElement.classList.add('high-contrast','reduced-motion')`)
  await checkLayout(320)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zen-game-card')).transitionDuration`), '0s')
  await capture('contrast-320')
  await evaluate(`document.documentElement.classList.remove('high-contrast','reduced-motion'); document.documentElement.classList.add('simple-mode')`)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-hero-art')).display`), 'none')
  const errors = browser.events.filter(e => e.method === 'Runtime.exceptionThrown' || e.method === 'Log.entryAdded' && e.params.entry.level === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('checks.json', output), JSON.stringify({ results, captures: 6, errors }, null, 2))
  console.log('PASS ZP02: responsive/reflow, honest discovery, touch launch and Continue, navigation/Back/focus, keyboard skip, dark/high contrast, Simple Mode and reduced motion. Six captures.')
} finally { browser.close(); await server?.close() }
