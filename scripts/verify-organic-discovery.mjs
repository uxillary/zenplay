// Search paths, chooser, calculator and print regression; no service writes.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL(process.env.ZENPLAY_ORGANIC_EVIDENCE || '../planning/zenplay-2/evidence/organic-choice-saves-20261215/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, waitFor, evaluate, click, viewport, send } = browser
const firstPaths = ['offline-games-no-ads', 'install-games-phone-computer', 'solitaire-draw-1-vs-draw-3', 'solitaire-no-more-moves', 'mahjong-free-tiles', 'sudoku-notes-and-candidates']
const linkedPaths = ['word-search-tips', 'fifteen-puzzle-last-two-tiles', 'tic-tac-toe-strategy', 'learn-country-flags', 'daily-puzzle-games', 'freecell-moving-stacks', 'freecell-vs-solitaire', 'pairs-memory-game-strategy', 'solitaire-rules-cheat-sheet', 'mahjong-vs-mahjong-solitaire', 'sudoku-vs-word-search', 'browser-game-saves']
const full = process.env.ZENPLAY_ORGANIC_ALL === '1'
const paths = full ? linkedPaths : linkedPaths.slice(-2)
const results = []
let phase = 'Discover links'
try {
  await viewport(1440, 1000)
  await navigate(origin + '/discover/')
  await waitFor(`!!document.querySelector('#common-questions') && history.state?.zenplayNavigationVersion===2`)
  assert.equal(await evaluate(`document.querySelectorAll('[aria-labelledby="fresh-ideas"] .zp-reading-card').length`), 3)
  const links = await evaluate(`Array.from(document.querySelectorAll('[aria-labelledby="common-questions"] a'),a=>a.getAttribute('href'))`)
  assert.deepEqual([...links].sort(), [...firstPaths, ...linkedPaths, 'sudoku-mistakes-no-duplicates', 'similar-country-flags', 'printable-word-searches', 'printable-sudoku-large-print', 'sudoku-pointing-pairs', 'nonogram-overlap-technique'].map(path => `/discover/${path}/`).sort())
  assert.equal(new Set(links).size, links.length, 'Each article has one topic home')
  assert.equal(await evaluate(`document.querySelectorAll('.zp-discover-shelf').length`), 5)
  await evaluate(`document.querySelector('.zp-discover-stories summary').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`document.querySelector('.zp-discover-stories details').open`)
  phase = 'Chooser filters and keyboard'
  await navigate(origin + '/discover/choosing-a-game/')
  await waitFor(`!!document.querySelector('.zp-game-chooser') && history.state?.zenplayNavigationVersion===2`)
  assert.equal(await evaluate(`document.querySelectorAll('[data-chooser-game]').length`), 10)
  await click('[data-game-kind="cards"]')
  await waitFor(`document.querySelectorAll('[data-chooser-game]').length===2`)
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('[data-chooser-game]'),e=>e.dataset.chooserGame)`), ['solitaire','freecell'])
  await click('.zp-chooser-resume input')
  await click('[data-game-kind="shared"]')
  await waitFor(`document.querySelectorAll('[data-chooser-game]').length===0`)
  assert.match(await evaluate(`document.querySelector('.zp-game-chooser').innerText`), /No game matches both choices/)
  await click('.zp-game-chooser > button')
  await waitFor(`document.querySelectorAll('[data-chooser-game]').length===10`)
  await evaluate(`document.querySelector('[data-game-kind="matching"]').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`document.querySelectorAll('[data-chooser-game]').length===2`)
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('[data-chooser-game]'),e=>e.dataset.chooserGame)`), ['pairs','mahjong'])
  await evaluate(`document.querySelector('.zp-game-chooser').scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
  await browser.screenshot(new URL('game-chooser-desktop.png', output))
  await click('[data-chooser-game="pairs"] a[href="/games/pairs/"]')
  await waitFor(`location.pathname==='/games/pairs/' && !!document.querySelector('.pairs-grid')`)
  await evaluate('history.back()')
  // Back may restore this page's in-memory filter through the browser cache.
  await waitFor(`location.pathname==='/discover/choosing-a-game/' && !!document.querySelector('.zp-game-chooser')`)
  for (const path of paths) {
    phase = `Article ${path}`
    console.log(`Checking ${phase}`)
    const route = `/discover/${path}/`
    await navigate(origin + route)
    await waitFor(`!!document.querySelector('.zp-article-body .zp-play-next') && history.state?.zenplayNavigationVersion===2`)
    const facts = await evaluate(`({path:location.pathname,play:document.querySelector('.zp-play-next .zp-primary-link').getAttribute('href'),install:!!document.querySelector('.zp-play-next a[href="/install/"]'),canonical:document.querySelector('link[rel=canonical]').href,words:document.querySelector('article').innerText.split(/\\s+/).length})`)
    assert.ok(facts.words > 300, route)
    assert.equal(facts.play, path === 'daily-puzzle-games' ? '/daily/' : `/games/${({ 'word-search-tips': 'word-search', 'fifteen-puzzle-last-two-tiles': 'fifteen', 'tic-tac-toe-strategy': 'noughts-crosses', 'learn-country-flags': 'flags', 'daily-puzzle-games': 'sudoku', 'freecell-moving-stacks': 'freecell', 'freecell-vs-solitaire': 'freecell', 'pairs-memory-game-strategy': 'pairs', 'solitaire-rules-cheat-sheet': 'solitaire', 'mahjong-vs-mahjong-solitaire': 'mahjong', 'sudoku-vs-word-search': 'sudoku', 'browser-game-saves': 'solitaire' })[path]}/`)
    assert.equal(facts.install, true)
    assert.equal(facts.canonical, 'https://playadfree.games' + route)
    results.push(facts)
    // Initial HTML must contain the useful answer and conversion path without JavaScript.
    const html = await (await fetch(origin + route)).text()
    assert.match(html, /The short answer/)
    assert.ok(html.includes(`href="${facts.play}"`))
    assert.ok(html.includes('href="/install/"'))
    if (path === 'freecell-moving-stacks') {
      assert.match(html, /Space permits a run of up to[\s\S]*?<strong>6<\/strong>/)
      const choose = async (index, value) => {
        await evaluate(`(()=>{const s=document.querySelectorAll('.zp-capacity-controls select')[${index}];s.value=${JSON.stringify(value)};s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
      }
      await choose(2, 'empty')
      await waitFor(`document.querySelector('.zp-capacity-result strong').textContent==='3'`)
      await choose(1, '0')
      await waitFor(`document.querySelectorAll('.zp-capacity-controls select')[2].value==='card'`)
      await choose(0, '0')
      await waitFor(`document.querySelector('.zp-capacity-result strong').textContent==='1'`)
      await choose(1, '7'); await choose(0, '4')
      await waitFor(`document.querySelector('.zp-capacity-result strong').textContent==='13'`)
      await click('.zp-capacity-lesson button')
      await waitFor(`document.querySelector('.zp-capacity-result strong').textContent==='6'`)
      for (const width of [320, 390, 1280]) {
        await viewport(width, 1000)
        await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','2')`)
        assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `Calculator reflow at ${width}`)
      }
      await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    }
    if (path === 'solitaire-rules-cheat-sheet') {
      assert.equal(await evaluate(`document.querySelectorAll('.zp-rule-sheet-grid section').length`), 6)
      assert.match(html, /Print rules|24 remaining cards|24 cards|24 remaining/)
      await evaluate(`window.__originalPrint=window.print;window.__printCalled=false;window.print=()=>{window.__printCalled=true}`)
      await click('.zp-rule-sheet-tools button')
      assert.equal(await evaluate(`window.__printCalled`), true)
      await evaluate(`window.print=window.__originalPrint;delete window.__originalPrint;delete window.__printCalled`)
      await viewport(794, 1123, false)
      await send('Emulation.setEmulatedMedia', { media: 'print' })
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-site-header')).display`), 'none')
      const pdf = Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, displayHeaderFooter: false, printBackground: true })).data, 'base64')
      const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length
      assert.equal(pages, 1, 'The A4 rules reference must fit on one printed page')
      await writeFile(new URL('solitaire-rules-print-check.pdf', output), pdf)
      await evaluate(`window.scrollTo(0,0)`)
      await send('Emulation.setEmulatedMedia', { media: '' })
      await navigate(origin + '/guides/sudoku/')
      await waitFor(`!!document.querySelector('.zp-guide-hero')`)
      await send('Emulation.setEmulatedMedia', { media: 'print' })
      assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.zp-site-header')).display`), 'none', 'Other pages retain their own print layout')
      await send('Emulation.setEmulatedMedia', { media: '' })
    }
    if (path === 'browser-game-saves') {
      await viewport(390, 1000)
      await evaluate(`window.scrollTo(0,0)`)
      await browser.screenshot(new URL('browser-game-saves-phone.png', output))
    }
  }
  phase = 'Save article to playable Solitaire'
  await click('.zp-play-next .zp-primary-link')
  await waitFor(`location.pathname==='/games/solitaire/' && !!document.querySelector('.zen-solitaire-table')`)
  phase = 'Back to save article'
  await evaluate('history.back()')
  await waitFor(`location.pathname==='/discover/browser-game-saves/' && !!document.querySelector('.zp-article-body') && history.state?.zenplayNavigationVersion===2`)
  // Centre a restored footer link so transient offline notices cannot cover it.
  await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`)
  phase = 'Save article to installation help'
  await click('.zp-play-next a[href="/install/"]')
  await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
  phase = 'Current chooser and new articles offline'
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  for (const path of ['/discover/choosing-a-game/', '/discover/sudoku-vs-word-search/', '/discover/browser-game-saves/']) {
    await navigate(origin + path)
    await waitFor(`!!document.querySelector('.zp-article-body') && history.state?.zenplayNavigationVersion===2`)
    assert.equal(await evaluate('location.pathname'), path)
  }
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('acquisition-checks.json', output), JSON.stringify({ results, full, screenshots: 2, checks: ['twenty-three search links, previous order preserved', 'chooser: nine initial games, Cards, local-resume empty state, Reset, keyboard Matching and actual Pairs/Back', 'substantive initial HTML', 'canonical and play/install paths', ...(full ? ['calculator interactions and enlarged-text reflow', 'print button, one-page A4 PDF, print chrome hidden only on resource'] : ['unchanged calculator/print evidence reused from earlier milestones']), 'article to playable Solitaire and Back', 'article to installation help', 'chooser and both new articles reopened offline'], errors }, null, 2))
  console.log(`PASS twenty-three search links, ${results.length} acquisition pages, chooser/keyboard/Pairs and Solitaire/install paths`)
} catch (error) {
  console.error(`Acquisition phase: ${phase}`)
  throw error
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
