import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { printableWordSearches } from '../src/editorial/printableWordSearches.ts'

const output = new URL('../planning/zenplay-2/evidence/organic-word-search-printables-20261215/', import.meta.url)
const pdfOutput = new URL('../output/pdf/zenplay-word-search-printables/', import.meta.url)
await mkdir(output, { recursive: true }); await mkdir(pdfOutput, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, evaluate, waitFor, click, viewport, send } = browser
const path = '/discover/printable-word-searches/'
const results = []
let phase = 'Initial HTML'
try {
  const html = await (await fetch(origin + path)).text()
  for (const text of ['Print puzzles and answers', 'Garden answers', 'Animals answers', 'FLOWER', 'RABBIT', 'href="/install/"', 'href="/games/word-search/"']) assert.ok(html.includes(text), text)
  await navigate(origin + path)
  await waitFor(`!!document.querySelector('.zp-word-sheets') && history.state?.zenplayNavigationVersion===2`)
  assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + path)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-word-sheet-grid td').length`), 256)
  for (let index = 0; index < 2; index++) {
    const puzzle = printableWordSearches[index]
    for (const gridIndex of [index * 2, index * 2 + 1]) {
      assert.equal(await evaluate(`Array.from(document.querySelectorAll('.zp-word-sheet-grid')[${gridIndex}].querySelectorAll('td'),e=>e.textContent).join('')`), puzzle.grid.flat().join(''))
    }
  }
  assert.equal(await evaluate(`document.querySelectorAll('.zp-word-sheet-answer[data-revealed="false"]').length`), 2)
  phase = 'Answer toggles and keyboard'
  await click('.zp-word-sheet-answer-toggle')
  assert.equal(await evaluate(`document.querySelector('.zp-word-sheet-answer').dataset.revealed`), 'true')
  assert.ok(await evaluate(`document.querySelectorAll('.zp-word-sheet-answer [data-answer]').length>20`))
  await evaluate(`document.querySelector('.zp-word-sheet-answer-toggle').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`document.querySelector('.zp-word-sheet-answer').dataset.revealed==='false'`)
  for (const width of [320,390,1440]) {
    await viewport(width, 1000)
    for (const scale of [1,2]) {
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `Reflow at ${width}, scale ${scale}`)
      results.push({ width, scale })
    }
  }
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  await viewport(390, 1000)
  await evaluate(`document.querySelector('.zp-word-sheet-tools').scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
  await browser.screenshot(new URL('printable-word-search-phone.png', output))
  phase = 'Native print action and actual PDF'
  await evaluate(`window.__savedPrint=window.print;window.__printCalled=false;window.print=()=>{window.__printCalled=true}`)
  await click('.zp-word-sheet-tools button')
  assert.equal(await evaluate(`window.__printCalled`), true)
  await evaluate(`window.print=window.__savedPrint;delete window.__savedPrint;delete window.__printCalled`)
  await send('Emulation.setEmulatedMedia', { media: 'print' })
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-site-header')).display`), 'none')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-word-sheet-answer')).display`), 'block')
  const printFont = await evaluate(`getComputedStyle(document.querySelector('.zp-word-sheet-grid')).fontSize`)
  assert.ok(Math.abs(parseFloat(printFont) - 22 * 96 / 72) < .1)
  const pdfs = []
  for (const [name, paperWidth, paperHeight] of [['a4',210 / 25.4,297 / 25.4],['letter',8.5,11]]) {
    const pdf = Buffer.from((await send('Page.printToPDF', { paperWidth, paperHeight, preferCSSPageSize: false, displayHeaderFooter: false, printBackground: false })).data, 'base64')
    const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length
    assert.equal(pages, 4, name)
    const target = name === 'a4' ? new URL('word-search-pack-a4.pdf', pdfOutput) : new URL('letter-print-check.pdf', output)
    await writeFile(target, pdf)
    pdfs.push({ name, pages, printFont })
  }
  await send('Emulation.setEmulatedMedia', { media: '' })
  // Other editorial print layouts must retain their existing behaviour.
  await navigate(origin + '/discover/solitaire-rules-cheat-sheet/')
  await waitFor(`!!document.querySelector('.zp-rule-sheet')`)
  await send('Emulation.setEmulatedMedia', { media: 'print' })
  const rulesPdf = Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, displayHeaderFooter: false })).data, 'base64')
  assert.equal((rulesPdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 1)
  await send('Emulation.setEmulatedMedia', { media: '' })
  phase = 'Discover, guide, game and installation'
  for (const route of ['/discover/','/guides/word-search/','/discover/word-search-tips/']) {
    await navigate(origin + route)
    await waitFor(`!!document.querySelector('.zp-editorial') && history.state?.zenplayNavigationVersion===2`)
    assert.ok(await evaluate(`!!document.querySelector('a[href="${path}"]')`), route)
  }
  await navigate(origin + path)
  await waitFor(`history.state?.zenplayNavigationVersion===2`)
  await evaluate(`document.querySelector('.zp-play-next .zp-primary-link').scrollIntoView({block:'center'})`)
  await click('.zp-play-next .zp-primary-link')
  await waitFor(`location.pathname==='/games/word-search/' && !!document.querySelector('.word-search-grid')`)
  await navigate(origin + path)
  await waitFor(`history.state?.zenplayNavigationVersion===2`)
  await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`)
  await click('.zp-play-next a[href="/install/"]')
  await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
  phase = 'Offline resource'
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await navigate(origin + path)
  await waitFor(`!!document.querySelector('.zp-word-sheets') && history.state?.zenplayNavigationVersion===2`)
  await click('.zp-word-sheet-answer-toggle')
  await waitFor(`document.querySelector('.zp-word-sheet-answer').dataset.revealed==='true'`)
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('print-checks.json', output), JSON.stringify({ layouts: results, pdfs, screenshot: 'printable-word-search-phone.png', checks: ['both puzzles and answers in initial HTML', 'all 256 grid letters match source data', 'answer toggles, native print and keyboard', 'other one-page print reference preserved', 'Discover, guide and tips links', 'actual game and install navigation', 'offline reopening and answer interaction'], errors }, null, 2))
  console.log('PASS printable resource: six layouts, answer/keyboard/print actions, four-page A4 and Letter exports, unchanged one-page rules, links, game/install and offline')
} catch (error) { console.error(`Print resource phase: ${phase}`); throw error }
finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
