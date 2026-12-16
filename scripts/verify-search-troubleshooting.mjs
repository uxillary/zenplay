// Focused browser evidence for the new answers and the existing 15-puzzle resource.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL(process.env.ZENPLAY_EVIDENCE_DIR || '../planning/zenplay-2/evidence/organic-troubleshooting-20261215/', import.meta.url)
await mkdir(output, { recursive: true })
const pages = [
  ['sudoku-mistakes-no-duplicates', 'sudoku', '.sudoku-board'],
  ['similar-country-flags', 'flags', '.flags-setup'],
  ['fifteen-puzzle-last-two-tiles', 'fifteen', '.fifteen-board'],
]
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, waitFor, evaluate, viewport, click, send } = browser
const results = []
let phase = 'Discover links'
try {
  await navigate(origin + '/discover/')
  await waitFor(`history.state?.zenplayNavigationVersion===2`)
  assert.equal(await evaluate(`document.querySelectorAll('#common-questions + div a').length || document.querySelectorAll('[aria-labelledby="common-questions"] .zp-reading-card').length`), 21)
  for (const [id, game, selector] of pages) {
    phase = id
    const path = `/discover/${id}/`
    const html = await (await fetch(origin + path)).text()
    assert.ok(html.includes('The short answer') && html.includes(`href="/games/${game}/"`) && html.includes('href="/install/"'))
    await navigate(origin + path)
    await waitFor(`!!document.querySelector('.zp-article-body .zp-play-next') && history.state?.zenplayNavigationVersion===2`)
    assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + path)
    for (const width of [320, 390, 1440]) {
      await viewport(width, 1000)
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','2')`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `${id} enlarged-text reflow at ${width}`)
    }
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    const broken = await evaluate(`Promise.all([...new Set([...document.querySelectorAll('.zp-editorial a[href^="/"]')].map(a=>a.getAttribute('href').split('#')[0]))].map(async path=>(await fetch(path)).ok?null:path)).then(items=>items.filter(Boolean))`)
    assert.deepEqual(broken, [])
    if (game === 'flags') {
      assert.equal(await evaluate(`document.querySelectorAll('.zp-flag-comparison img').length`), 6)
      assert.match(html, /src="\/flags\/ie.svg"/)
      await viewport(390, 1000)
      await evaluate(`document.querySelector('.zp-flag-comparison').parentElement.scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
      await waitFor(`Array.from(document.querySelectorAll('.zp-flag-comparison img')).slice(0,2).every(img=>img.complete && img.naturalWidth>0)`)
      await browser.screenshot(new URL('similar-flags-phone.png', output))
    }
    if (game === 'fifteen') {
      assert.match(html, /Not solvable by legal slides/)
      await click('.zp-fifteen-check-actions button:last-child')
      await waitFor(`document.querySelector('.zp-fifteen-check [role=status]').textContent.includes('Solvable by legal slides.')`)
      const enter = async text => {
        await evaluate(`document.querySelector('#fifteen-check-input').focus()`)
        await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 })
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 })
        await send('Input.insertText', { text })
      }
      await enter('1 2 3')
      await waitFor(`document.querySelector('#fifteen-check-input').getAttribute('aria-invalid')==='true'`)
      assert.equal(await evaluate(`document.querySelectorAll('.zp-fifteen-check .zp-teaching-cell').length`), 0)
      await enter('1,2,3,4\n5,6,7,8\n9,10,11,12\n13,14,15,0')
      await waitFor(`document.querySelector('#fifteen-check-input').getAttribute('aria-invalid')==='false'`)
      assert.match(await evaluate(`document.querySelector('.zp-fifteen-check [role=status]').textContent`), /0 inversions/)
      await click('.zp-fifteen-check-actions button:first-child')
      await waitFor(`document.querySelector('.zp-fifteen-check [role=status]').textContent.includes('Not solvable')`)
      await viewport(1440, 1000)
      await evaluate(`document.querySelector('.zp-fifteen-check').scrollIntoView({block:'center'})`)
      await browser.screenshot(new URL('fifteen-checker-desktop.png', output))
    }
    phase = `${id} to game and install`
    await evaluate(`document.querySelector('.zp-play-next .zp-primary-link').scrollIntoView({block:'center'})`)
    await click('.zp-play-next .zp-primary-link')
    await waitFor(`location.pathname==='/games/${game}/' && !!document.querySelector(${JSON.stringify(selector)})`)
    await navigate(origin + path)
    await waitFor(`!!document.querySelector('.zp-play-next a[href="/install/"]') && history.state?.zenplayNavigationVersion===2`)
    await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`)
    await click('.zp-play-next a[href="/install/"]')
    await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
    await navigate(origin + `/guides/${game}/`)
    await waitFor(`!!document.querySelector('.zp-guide-hero')`)
    assert.ok(await evaluate(`!!document.querySelector('a[href="${path}"]')`), 'Guide links to the answer')
    results.push({ path, game, initialHtml: true, layouts: [320,390,1440], enlargedText: true, playAndInstall: true, guideLink: true })
  }
  phase = 'Offline'
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  for (const [id, game] of pages) {
    await navigate(origin + `/discover/${id}/`)
    await waitFor(`!!document.querySelector('.zp-article-body') && history.state?.zenplayNavigationVersion===2`)
    if (game === 'flags') {
      for (const index of [0,2,4]) {
        await evaluate(`document.querySelectorAll('.zp-flag-comparison')[${index / 2}].scrollIntoView({block:'center'})`)
        await waitFor(`Array.from(document.querySelectorAll('.zp-flag-comparison img')).slice(${index},${index + 2}).every(img=>img.complete && img.naturalWidth>0)`)
      }
    }
    if (game === 'fifteen') {
      await click('.zp-fifteen-check-actions button:last-child')
      await waitFor(`document.querySelector('.zp-fifteen-check [role=status]').textContent.includes('Solvable by legal slides.')`)
    }
  }
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('search-checks.json', output), JSON.stringify({ results, checks: ['twenty-one Discover search links', 'strict checker input, both examples and keyboard editing', 'all six local flag images load offline', 'all three articles reopen offline; checker still works', 'no runtime errors'], screenshots: 2, errors }, null, 2))
  console.log('PASS three search resources, native checker interactions, 320–1440 enlarged-text reflow, play/install/guide links and offline; two captures')
} catch (error) { console.error(`Search resource phase: ${phase}`); throw error }
finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
