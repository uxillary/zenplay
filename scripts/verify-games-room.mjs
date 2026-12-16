// ZP06: focused production acceptance; exactly three final captures.
import assert from 'node:assert/strict'
import { gameCatalogue } from '../src/app/gameCatalogue.ts'
import { mkdir, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const server = await preview({ build: { outDir: process.env.ZENPLAY_TEST_BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const output = new URL(process.env.ZENPLAY_ROOM_EVIDENCE || '../planning/zenplay-2/evidence/zp06/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await openBrowser()
const { evaluate, navigate, viewport, waitFor, send } = browser
const click = async (...args) => {
  for(let i=0;i<8&&await evaluate(`!!document.querySelector('button[aria-label="Dismiss achievement"]')`);i++)await browser.click('button[aria-label="Dismiss achievement"]')
  await browser.click(...args)
}
const results = []
const ready = () => waitFor(`document.querySelectorAll('.zp-favourite').length===${gameCatalogue.length}`)
const key = async key => {
  const windowsVirtualKeyCode = { Tab: 9, Enter: 13, ' ': 32 }[key]
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode })
}
const layout = async (width, scale = 1) => {
  await viewport(width, 1000)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale',${scale})`)
  const actual = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,cards:document.querySelectorAll('.zen-game-card').length,
    favourites:[...document.querySelectorAll('.zp-favourite')].map(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height,name:e.getAttribute('aria-label')}}),
    clipped:[...document.querySelectorAll('.zp-home-header a,.zp-game-caption,.zp-resume-game,.zp-record summary')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.textContent)})`)
  if (actual.scroll > width + 1) console.error('Overflow', await evaluate(`JSON.stringify([...document.querySelectorAll('.zen-home *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>${width}+1&&r.width>0}).map(e=>({tag:e.tagName,class:e.className,text:e.textContent.slice(0,80),right:e.getBoundingClientRect().right})).slice(-15))`))
  assert.ok(actual.scroll <= width + 1, JSON.stringify({ scale, ...actual }))
  assert.equal(actual.cards, gameCatalogue.length)
  assert.ok(actual.favourites.every(b => b.name && b.width >= 44 && b.height >= 44))
  assert.deepEqual(actual.clipped, [])
  results.push({ width, scale, ...actual })
}
const dbGet = (store, game) => evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('${store}').objectStore('${store}').get('${game}');q.onsuccess=()=>{d.close();done(q.result)}}})`)
const home = async () => { await click('a[aria-label="Back to Games"]', true); await ready() }
try {
  await navigate(origin); await ready()
  await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`)
  await navigate(origin); await ready()
  await evaluate(`[...document.querySelectorAll('.zen-pwa-notice button')].find(button=>button.textContent==='Dismiss')?.click()`)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-resume-game').length`), 0)
  assert.equal(await evaluate(`!!document.querySelector('.zp-resume-list')`), false)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-home-start-grid a').length`),3)
  assert.ok(await evaluate(`!!document.querySelector('a[href="/daily/"]') && !!document.querySelector('.zp-personal-entry')`))
  await viewport(1440, 1000)
  await evaluate(`document.querySelector('.zen-pwa-notice button')?.click()`)
  if (process.env.ZENPLAY_TEST_CAPTURES !== '0' && !existsSync(new URL('first-visit-1440.png', output))) await browser.screenshot(new URL('first-visit-1440.png', output), true)
  await key('Tab'); assert.equal(await evaluate(`document.activeElement.textContent`), 'Skip to content')
  await key('Enter'); assert.equal(await evaluate(`document.activeElement.id`), 'main-content')
  await evaluate(`document.querySelector('.zen-game-card--sudoku .zp-favourite').focus()`)
  await key(' ')
  assert.equal(await evaluate(`document.activeElement.getAttribute('aria-pressed')`), 'true')
  assert.equal(await evaluate(`!!document.querySelector('.zp-home-starting-choices')`),false)
  assert.notEqual(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`), 'none')
  await navigate(origin); await ready()
  assert.equal(await evaluate(`document.querySelector('.zen-game-card--sudoku .zp-favourite').getAttribute('aria-pressed')`), 'true')
  await viewport(390, 844)
  await click('.zen-game-card--solitaire .zen-game-card__open', true)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await waitFor(async () => !!await dbGet('gameSaves', 'solitaire'))
  const solitaireSave = await dbGet('gameSaves', 'solitaire')
  await home()
  await waitFor(`document.querySelector('.zp-resume-game')?.textContent.includes('Continue Solitaire')`)
  await click('.zen-game-card--fifteen .zen-game-card__open', true)
  await waitFor(`!!document.querySelector('.fifteen-board')`)
  await waitFor(async () => !!await dbGet('gameSaves', 'fifteen'))
  await home()
  await waitFor(`document.querySelectorAll('.zp-resume-game').length===2`)
  assert.match(await evaluate(`document.querySelector('.zp-resume-game').textContent`), /Continue Fifteen/)
  // A two-slide saved fixture is completed through real touch input.
  const nearWin = { schemaVersion: 1, gameId: 'fifteen', sessionId: 'zp06-finish', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), state: { tiles: [1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15], moves: 0 } }
  await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(nearWin)});t.oncomplete=()=>{d.close();done(true)}}})`)
  assert.equal(await evaluate(`document.querySelector('.zp-hero-actions .zp-primary-link').getAttribute('href')`), '/games/fifteen/')
  await click('.zp-hero-actions .zp-primary-link', true); await waitFor(`!!document.querySelector('.fifteen-board')`)
  await click('.fifteen-tile[aria-label*="14"]', true)
  await click('.fifteen-tile[aria-label*="15"]', true)
  await waitFor(async () => (await dbGet('statistics', 'fifteen'))?.gamesCompleted === 1)
  await evaluate(`[...document.querySelectorAll('dialog button')].find(button=>button.textContent==='Back to Games').click()`)
  await ready()
  await waitFor(`document.querySelectorAll('.zp-resume-game').length===1`)
  await waitFor(`document.querySelector('.zp-records')?.textContent.includes('1 completed')`)
  await evaluate(`document.querySelector('.zp-records .zp-record:last-child').open=true`)
  assert.match(await evaluate(`document.querySelector('.zp-records').textContent`), /Fewest moves in a completed game: 2/)
  assert.equal((await dbGet('gameSaves', 'solitaire')).sessionId, solitaireSave.sessionId)
  await evaluate(`[...document.querySelectorAll('.zen-pwa-notice button')].find(button=>button.textContent==='Dismiss')?.click()`)
  await evaluate(`document.querySelector('.zen-game-card--flags .zen-game-card__open').scrollIntoView({block:'center'});new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`)
  await click('.zen-game-card--flags .zen-game-card__open', true)
  if (await evaluate(`location.pathname`) !== '/games/flags/') console.log('Flags launch diagnostic', await evaluate(`({url:location.href,modal:!!document.querySelector('dialog:modal'),notice:document.querySelector('.zen-pwa-notice')?.textContent,active:document.activeElement.outerHTML.slice(0,300)})`))
  await waitFor(`!!document.querySelector('.flags-setup')`)
  await home()
  assert.equal(await evaluate(`document.querySelectorAll('.zen-game-card--flags .zen-game-button--primary,.zen-game-card--noughtscrosses .zen-game-button--primary').length`), 0)
  assert.match(await evaluate(`document.querySelector('[aria-labelledby="recent-heading"]').textContent`), /Flags/)
  assert.equal(await evaluate(`document.querySelector('.zp-records').textContent.includes('Flags')`), false)
  for (const theme of ['light', 'dark']) {
    await evaluate(`document.documentElement.classList.toggle('dark',${theme === 'dark'})`)
    for (const width of [1440, 1024, 768, 390, 360, 320]) await layout(width)
  }
  await evaluate(`document.documentElement.classList.remove('dark')`)
  for (const scale of [1.25, 2, 4]) await layout(320, scale)
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  await viewport(1440, 1000); await evaluate(`scrollTo(0,0)`)
  if (process.env.ZENPLAY_TEST_CAPTURES !== '0') await browser.screenshot(new URL('returning-1440.png', output), true)
  await viewport(390, 844); await evaluate(`document.documentElement.classList.add('dark');scrollTo(0,0)`)
  if (process.env.ZENPLAY_TEST_CAPTURES !== '0') await browser.screenshot(new URL('returning-dark-390.png', output), true)
  await evaluate(`document.documentElement.classList.remove('dark');document.documentElement.classList.add('high-contrast','reduced-motion','simple-mode')`)
  await layout(320)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zen-game-card')).transitionDuration`), '0s')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  await layout(320)
  await send('Emulation.setEmulatedMedia', { features: [] })
  await evaluate(`document.documentElement.classList.remove('high-contrast','reduced-motion','simple-mode')`)
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await navigate(origin); await ready()
  await click('.zen-game-card--flags .zp-favourite', true)
  await navigate(origin); await ready()
  assert.equal(await evaluate(`document.querySelector('.zen-game-card--flags .zp-favourite').getAttribute('aria-pressed')`), 'true')
  await click('.zp-shelf-title button', true)
  assert.equal(await evaluate(`!!document.querySelector('[aria-labelledby="recent-heading"]')`), false)
  await click('.zp-resume-game', true); await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  assert.equal((await dbGet('gameSaves', 'solitaire')).sessionId, solitaireSave.sessionId)
  await home()
  await evaluate(`window.__roomSetItem=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key==='zenplay-games-room')throw Error('fixture quota');return window.__roomSetItem.call(this,key,value)}`)
  await click('.zen-game-card--pairs .zp-favourite', true)
  await waitFor(`document.querySelector('.zen-home').textContent.includes('visit only')`)
  assert.equal(await evaluate(`document.querySelector('.zen-game-card--pairs .zp-favourite').getAttribute('aria-pressed')`), 'true')
  await evaluate(`Storage.prototype.setItem=window.__roomSetItem`)
  const errors = browser.events.filter(e => e.method === 'Runtime.exceptionThrown')
  assert.deepEqual(errors, [])
  await writeFile(new URL('checks.json', output), JSON.stringify({ results, captures: process.env.ZENPLAY_TEST_CAPTURES === '0' ? 0 : 3, errors, checks: ['fresh and returning room', 'keyboard favourite/focus/reload', 'touch launch and recent ordering', 'two saved sessions and real completion', 'exact records and session-only honesty', 'both themes and 320–1440 reflow to 400%', 'high contrast, forced colours, reduced motion', 'offline favourites, clear recent and exact resume', 'blocked storage fallback'] }, null, 2))
  console.log(`PASS ZP06 games room: personal library, records, real completion, responsive/accessibility, offline and storage fallback. ${process.env.ZENPLAY_TEST_CAPTURES === '0' ? 'No captures requested.' : 'Three captures.'}`)
} catch (error) {
  console.error('Browser state', await evaluate(`({url:location.href,body:document.body.textContent.slice(-1000)})`))
  throw error
} finally { browser.close(); await server.close() }
