// Follow-up acquisition paths and three new worked-example renders; no service writes.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL(process.env.ZENPLAY_ORGANIC_EVIDENCE || '../planning/zenplay-2/evidence/organic-discovery-followup-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, waitFor, evaluate, click, viewport } = browser
const firstPaths = ['offline-games-no-ads', 'install-games-phone-computer', 'solitaire-draw-1-vs-draw-3', 'solitaire-no-more-moves', 'mahjong-free-tiles', 'sudoku-notes-and-candidates']
const paths = ['word-search-tips', 'fifteen-puzzle-last-two-tiles', 'tic-tac-toe-strategy', 'learn-country-flags', 'daily-puzzle-games']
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
    assert.equal(facts.play, path === 'daily-puzzle-games' ? '/daily/' : `/games/${({ 'word-search-tips': 'word-search', 'fifteen-puzzle-last-two-tiles': 'fifteen', 'tic-tac-toe-strategy': 'noughts-crosses', 'learn-country-flags': 'flags' })[path]}/`)
    assert.equal(facts.install, true)
    assert.equal(facts.canonical, 'https://playadfree.games' + route)
    results.push(facts)
    // Initial HTML must contain the useful answer and conversion path without JavaScript.
    const html = await (await fetch(origin + route)).text()
    assert.match(html, /The short answer/)
    assert.ok(html.includes(`href="${facts.play}"`))
    assert.ok(html.includes('href="/install/"'))
    if (path === 'word-search-tips' || path === 'fifteen-puzzle-last-two-tiles') {
      await viewport(390, 1000)
      await evaluate(`document.querySelector('.zp-teaching-figure').scrollIntoView({block:'center'})`)
      await browser.screenshot(new URL(`${path}-phone.png`, output))
    }
    if (path === 'tic-tac-toe-strategy') {
      await viewport(1280, 1000)
      await evaluate(`document.querySelector('.zp-teaching-figure').scrollIntoView({block:'center'})`)
      await browser.screenshot(new URL('tic-tac-toe-example-desktop.png', output))
    }
  }
  await click('.zp-play-next .zp-primary-link')
  await waitFor(`location.pathname==='/daily/' && document.querySelectorAll('.zp-daily-list [data-daily-game]').length===3`)
  await evaluate('history.back()')
  await waitFor(`location.pathname==='/discover/daily-puzzle-games/' && !!document.querySelector('.zp-article-body')`)
  await click('.zp-play-next a[href="/install/"]')
  await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('acquisition-checks.json', output), JSON.stringify({ results, screenshots: 3, checks: ['eleven discoverable search pages, original six order preserved', 'substantive initial HTML', 'canonical and play/install paths', 'article to Daily Table and Back', 'article to installation help'], errors }, null, 2))
  console.log('PASS five additional acquisition pages, real daily/install navigation and three fresh browser captures')
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
