// Search paths, calculator and a one-page printable resource; no service writes.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL(process.env.ZENPLAY_ORGANIC_EVIDENCE || '../planning/zenplay-2/evidence/organic-resources-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, waitFor, evaluate, click, viewport, send } = browser
const firstPaths = ['offline-games-no-ads', 'install-games-phone-computer', 'solitaire-draw-1-vs-draw-3', 'solitaire-no-more-moves', 'mahjong-free-tiles', 'sudoku-notes-and-candidates']
const paths = ['word-search-tips', 'fifteen-puzzle-last-two-tiles', 'tic-tac-toe-strategy', 'learn-country-flags', 'daily-puzzle-games', 'freecell-moving-stacks', 'freecell-vs-solitaire', 'pairs-memory-game-strategy', 'solitaire-rules-cheat-sheet', 'mahjong-vs-mahjong-solitaire']
const results = []
try {
  await viewport(1440, 1000)
  await navigate(origin + '/discover/')
  await waitFor(`!!document.querySelector('#common-questions') && history.state?.zenplayNavigationVersion===2`)
  assert.equal(await evaluate(`document.querySelectorAll('[aria-labelledby="fresh-ideas"] .zp-reading-card').length`), 3)
  const links = await evaluate(`Array.from(document.querySelectorAll('[aria-labelledby="common-questions"] a'),a=>a.getAttribute('href'))`)
  assert.deepEqual(links, [...firstPaths, ...paths].map(path => `/discover/${path}/`))
  for (const path of paths) {
    const route = `/discover/${path}/`
    await navigate(origin + route)
    await waitFor(`!!document.querySelector('.zp-article-body .zp-play-next') && history.state?.zenplayNavigationVersion===2`)
    const facts = await evaluate(`({path:location.pathname,play:document.querySelector('.zp-play-next .zp-primary-link').getAttribute('href'),install:!!document.querySelector('.zp-play-next a[href="/install/"]'),canonical:document.querySelector('link[rel=canonical]').href,words:document.querySelector('article').innerText.split(/\\s+/).length})`)
    assert.ok(facts.words > 300, route)
    assert.equal(facts.play, path === 'daily-puzzle-games' ? '/daily/' : `/games/${({ 'word-search-tips': 'word-search', 'fifteen-puzzle-last-two-tiles': 'fifteen', 'tic-tac-toe-strategy': 'noughts-crosses', 'learn-country-flags': 'flags', 'freecell-moving-stacks': 'freecell', 'freecell-vs-solitaire': 'freecell', 'pairs-memory-game-strategy': 'pairs', 'solitaire-rules-cheat-sheet': 'solitaire', 'mahjong-vs-mahjong-solitaire': 'mahjong' })[path]}/`)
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
      await browser.screenshot(new URL('solitaire-print-preview.png', output))
      await send('Emulation.setEmulatedMedia', { media: '' })
      await navigate(origin + '/guides/sudoku/')
      await waitFor(`!!document.querySelector('.zp-guide-hero')`)
      await send('Emulation.setEmulatedMedia', { media: 'print' })
      assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.zp-site-header')).display`), 'none', 'Other pages retain their own print layout')
      await send('Emulation.setEmulatedMedia', { media: '' })
    }
    if (path === 'mahjong-vs-mahjong-solitaire') {
      await viewport(390, 1000)
      await evaluate(`window.scrollTo(0,0)`)
      await browser.screenshot(new URL('mahjong-comparison-phone.png', output))
    }
  }
  await click('.zp-play-next .zp-primary-link')
  await waitFor(`location.pathname==='/games/mahjong/' && !!document.querySelector('.mahjong-board')`)
  await evaluate('history.back()')
  await waitFor(`location.pathname==='/discover/mahjong-vs-mahjong-solitaire/' && !!document.querySelector('.zp-article-body')`)
  await click('.zp-play-next a[href="/install/"]')
  await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('acquisition-checks.json', output), JSON.stringify({ results, screenshots: 2, checks: ['sixteen search links, previous order preserved', 'substantive initial HTML', 'canonical and play/install paths', 'calculator interactions and enlarged-text reflow', 'print button, one-page A4 PDF, print chrome hidden only on resource', 'article to playable Mahjong and Back', 'article to installation help'], errors }, null, 2))
  console.log('PASS sixteen discovery links, ten acquisition pages, one-page printable rules, scoped print CSS, calculator and Mahjong/install paths')
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
