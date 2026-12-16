// Local release candidate: four new captures, isolated Edge, no external services.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { editorialCases, gameCases } from './seoCases.mjs'

// Keep the complete suite as the default; allow a focused set of existing routes.
const requestedPaths = process.env.ZENPLAY_EDITORIAL_PATHS?.split(',').filter(Boolean)
const selectedPages = requestedPaths ? editorialCases.filter(page => requestedPaths.includes(page.path)) : editorialCases
if (requestedPaths) assert.deepEqual(new Set(selectedPages.map(page => page.path)), new Set(requestedPaths), 'Every requested editorial route must exist')

const output = new URL(process.env.ZENPLAY_EVIDENCE_DIR || '../planning/zenplay-2/evidence/zp10/', import.meta.url)
const captures = process.env.ZENPLAY_TEST_CAPTURES !== '0'
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, waitFor, evaluate, click, viewport, send } = browser
const results = []
const open = async path => {
  await navigate(origin + path)
  await waitFor(`!!document.querySelector('.zp-editorial') && !!document.querySelector('select')`)
  await waitFor(`history.state?.zenplayNavigationVersion===2`)
  await waitFor(`!document.querySelector('#root').textContent.includes('Loading game…')`)
}
const layout = async (path, width, scale = 1) => {
  await viewport(width, 1000)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale', '${scale}')`)
  const metrics = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length})`)
  assert.ok(metrics.scroll <= width + 1, JSON.stringify({ path, scale, ...metrics }))
  assert.equal(metrics.h1, 1); assert.equal(metrics.main, 1)
  results.push({ path, scale, ...metrics })
}
try {
  // Controlled browser language, followed by an explicit English override.
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(navigator,'language',{get:()=> 'de-DE'});Object.defineProperty(navigator,'languages',{get:()=> ['de-DE']})` })
  for (const page of selectedPages) {
    await open(page.path)
    assert.equal(await evaluate(`document.querySelector('h1').textContent`), page.heading)
    assert.equal(await evaluate(`document.documentElement.lang`), 'en')
    assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + page.path)
    assert.equal(await evaluate(`document.querySelectorAll('link[hreflang]').length`), 2)
    const html = await readFile(new URL(`../dist${page.path}index.html`, import.meta.url), 'utf8')
    assert.ok(html.includes(page.path), page.path)
    for (const width of [1440, 768, 390, 320]) await layout(page.path, width)
    await layout(page.path, 320, 2)
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    const broken = await evaluate(`Promise.all([...new Set([...document.querySelectorAll('.zp-editorial a[href^="/"]')].map(a=>a.getAttribute('href').split('#')[0]))].filter(Boolean).map(async path=>{const response=await fetch(path);return response.ok?null:path})).then(items=>items.filter(Boolean))`)
    assert.deepEqual(broken, [], page.path)
  }
  await open('/discover/')
  await waitFor(`document.querySelector('#language-note').textContent.includes('await review')`)
  await evaluate(`(()=>{const e=document.querySelector('select');e.value='en';e.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  await waitFor(`localStorage.getItem('zenplay-language-v1')==='en'`)
  await open('/discover/')
  await waitFor(`document.querySelector('select').value==='en'`)
  assert.equal(await evaluate(`document.querySelectorAll('select option:disabled').length`), 3)
  await layout('/discover/', 1440)
  if (captures) await browser.screenshot(new URL('discovery-1440.png', output), true)

  await open('/guides/solitaire/')
  await layout('/guides/solitaire/', 390)
  if (captures) await browser.screenshot(new URL('guide-390.png', output))
  await click('.zp-rule-disclosures summary')
  assert.ok(await evaluate(`document.querySelector('.zp-rule-disclosures details').open`))

  await open('/discover/sudoku-first-move/')
  await click('.zp-lesson-choices button:nth-child(2)')
  await waitFor(`document.querySelector('.zp-sudoku-lesson [role=status]').textContent.includes('already has a 7')`)
  await click('.zp-lesson-choices button:first-child')
  await waitFor(`document.querySelector('.zp-sudoku-lesson [role=status]').textContent.includes('Yes.')`)
  await click('.zp-sudoku-lesson summary')
  assert.ok(await evaluate(`document.querySelector('.zp-sudoku-lesson details').open`))
  await evaluate(`document.documentElement.classList.add('high-contrast');document.querySelector('.zp-sudoku-lesson').scrollIntoView({block:'center'})`)
  await layout('/discover/sudoku-first-move/', 390)
  if (captures) await browser.screenshot(new URL('lesson-contrast-390.png', output))
  await evaluate(`document.documentElement.classList.remove('high-contrast');document.documentElement.classList.add('dark')`)
  await layout('/discover/sudoku-first-move/', 320, 1.25)
  await evaluate(`document.documentElement.classList.remove('dark');document.documentElement.style.removeProperty('--zen-ui-scale')`)

  await navigate(origin + '/')
  await waitFor(`!!document.querySelector('#home-title') && !!document.querySelector('.zp-site-primary')`)
  await viewport(390, 1000)
  await evaluate(`[...document.querySelectorAll('.zen-pwa-notice button')].find(e=>e.textContent==='Dismiss')?.click()`)
  assert.equal(await evaluate(`document.querySelectorAll('.zen-game-card').length`), gameCases.length)
  if (captures) await browser.screenshot(new URL('home-390.png', output))
  await click('.zp-site-primary a[href="/discover/"]')
  await waitFor(`!!document.querySelector('.zp-discovery-hero')`)
  await click('a[href="/guides/sudoku/"]')
  await waitFor(`document.querySelector('h1')?.textContent==='How to playSudoku.'`)
  await evaluate(`document.querySelector('.zp-guide-hero a[href="/games/sudoku/"]').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`!!document.querySelector('.sudoku-board')`)
  await click('.zen-game-help summary')
  await click('.zen-game-help a[href="/guides/sudoku/"]')
  await waitFor(`!!document.querySelector('.zp-guide-hero')`)
  await evaluate('history.back()')
  await waitFor(`!!document.querySelector('.sudoku-board')`)

  // All editorial documents are real offline resources, not a root fallback.
  await evaluate(`navigator.serviceWorker.ready`)
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  for (const page of selectedPages) { await open(page.path); assert.equal(await evaluate(`document.querySelector('h1').textContent`), page.heading) }
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('browser-checks.json', output), JSON.stringify({ routes: selectedPages.map(page => page.path), scope: requestedPaths ? 'selected' : 'all', results, checks: [requestedPaths ? 'selected editorial routes' : 'all editorial routes', 'canonical and English alternates', 'internal links', '320–1440 and enlarged text', 'browser language fallback and persistent override', 'interactive lesson and disclosures', 'guide-to-game-to-guide and Back', requestedPaths ? 'selected editorial pages offline' : 'all editorial pages offline'], screenshots: captures ? 4 : 0, errors }, null, 2))
  console.log(`PASS ZP10: ${selectedPages.length} editorial routes, ${results.length} layouts, lesson, language, links and offline; ${captures ? 4 : 0} captures`)
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
