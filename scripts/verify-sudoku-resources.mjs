import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { printableSudoku } from '../src/editorial/printableSudoku.ts'

const output = new URL('../planning/zenplay-2/evidence/organic-sudoku-resources-20261216/', import.meta.url)
const pdfOutput = new URL('../output/pdf/zenplay-sudoku-printables/', import.meta.url)
await mkdir(output, { recursive: true }); await mkdir(pdfOutput, { recursive: true })
const paths = ['/discover/printable-sudoku-large-print/', '/discover/sudoku-pointing-pairs/']
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser(), { navigate, evaluate, waitFor, viewport, click, send } = browser
const results = [], pdfs = []
const pdfPages = pdf => (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length
const open = async path => { await navigate(origin + path); await waitFor(`!!document.querySelector('.zp-article-body') && history.state?.zenplayNavigationVersion===2`) }
let phase = 'Initial HTML and layouts'
try {
  for (const path of paths) {
    const html = await (await fetch(origin + path)).text()
    assert.ok(html.includes('The short answer') && html.includes('href="/games/sudoku/"') && html.includes('href="/install/"'))
    await open(path)
    assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + path)
    for (const width of [320,390,1440]) for (const scale of [1,2]) {
      await viewport(width, 1000)
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `${path}: ${width}/${scale}`)
      results.push({ path, width, scale })
    }
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  }
  phase = 'Real pointing example'
  assert.equal(await evaluate(`document.querySelectorAll('[data-pointing-pair]').length`), 2)
  assert.equal(await evaluate(`document.querySelectorAll('[data-removed]').length`), 0)
  await evaluate(`document.querySelector('.zp-pointing-lesson button').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`document.querySelectorAll('[data-removed]').length===2`)
  assert.match(await evaluate(`document.querySelector('.zp-pointing-lesson [role=status]').textContent`), /column 1.*column 3/)
  await viewport(390, 1000)
  await evaluate(`document.querySelector('.zp-pointing-lesson').scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
  await browser.screenshot(new URL('pointing-pair-phone.png', output))
  await click('.zp-pointing-lesson button')
  await waitFor(`document.querySelectorAll('[data-removed]').length===0`)
  await send('Emulation.setEmulatedMedia', { media: 'print' })
  assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('.zp-site-header')).display`), 'none', 'The lesson keeps its ordinary print layout')
  await send('Emulation.setEmulatedMedia', { media: '' })
  phase = 'Print pack data and controls'
  await open(paths[0])
  assert.equal(await evaluate(`document.querySelectorAll('.zp-sudoku-resource-grid td').length`), 324)
  for (let i = 0; i < 2; i++) for (const answer of [false,true]) {
    const expected = answer ? printableSudoku[i].solution : printableSudoku[i].givens
    const actual = await evaluate(`Array.from(document.querySelectorAll('.zp-sudoku-resource-grid')[${i * 2 + Number(answer)}].querySelectorAll('td'),cell=>Number(cell.textContent.trim()==='Empty'?'0':cell.textContent.trim()))`)
    assert.deepEqual(actual, expected)
  }
  assert.equal(await evaluate(`document.querySelectorAll('.zp-sudoku-sheet-answer[data-revealed="false"]').length`), 2)
  await click('.zp-sudoku-answer-toggle')
  await waitFor(`document.querySelector('.zp-sudoku-sheet-answer').dataset.revealed==='true'`)
  await click('.zp-sudoku-answer-toggle')
  await evaluate(`window.__originalPrint=window.print;window.__printCalled=false;window.print=()=>{window.__printCalled=true}`)
  await click('.zp-sudoku-print-tools button')
  assert.equal(await evaluate(`window.__printCalled`), true)
  await evaluate(`window.print=window.__originalPrint;delete window.__originalPrint;delete window.__printCalled`)
  await send('Emulation.setEmulatedMedia', { media: 'print' })
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-site-header')).display`), 'none')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-sudoku-sheet-answer')).display`), 'block')
  assert.ok(Math.abs(parseFloat(await evaluate(`getComputedStyle(document.querySelector('.zp-sudoku-resource-grid')).fontSize`)) - 26 * 96 / 72) < .1)
  for (const [name, paperWidth, paperHeight] of [['a4',210/25.4,297/25.4],['letter',8.5,11]]) {
    const pdf = Buffer.from((await send('Page.printToPDF', { paperWidth, paperHeight, displayHeaderFooter: false, printBackground: false, preferCSSPageSize: false })).data, 'base64')
    assert.equal(pdfPages(pdf), 4, name)
    await writeFile(name === 'a4' ? new URL('sudoku-pack-a4.pdf', pdfOutput) : new URL('letter-print-check.pdf', output), pdf)
    pdfs.push({ name, pages: 4 })
  }
  await send('Emulation.setEmulatedMedia', { media: '' })
  phase = 'Existing print resources'
  for (const [path, expected] of [['/discover/printable-word-searches/',4],['/discover/solitaire-rules-cheat-sheet/',1]]) {
    await open(path)
    await send('Emulation.setEmulatedMedia', { media: 'print' })
    const pdf = Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, displayHeaderFooter: false })).data, 'base64')
    assert.equal(pdfPages(pdf), expected, path)
    await send('Emulation.setEmulatedMedia', { media: '' })
  }
  phase = 'Discovery and acquisition'
  for (const route of ['/discover/','/guides/sudoku/','/discover/sudoku-notes-and-candidates/']) {
    await navigate(origin + route); await waitFor(`!!document.querySelector('.zp-editorial') && history.state?.zenplayNavigationVersion===2`)
    for (const path of paths) assert.ok(await evaluate(`!!document.querySelector('a[href="${path}"]')`), route + ' → ' + path)
  }
  for (const path of paths) {
    await open(path)
    await evaluate(`document.querySelector('.zp-play-next .zp-primary-link').scrollIntoView({block:'center'})`)
    await click('.zp-play-next .zp-primary-link')
    await waitFor(`location.pathname==='/games/sudoku/' && !!document.querySelector('.sudoku-board')`)
    await open(path)
    await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`)
    await click('.zp-play-next a[href="/install/"]')
    await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
  }
  phase = 'Offline resources'
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  for (const path of paths) {
    await open(path)
    await click(path === paths[0] ? '.zp-sudoku-answer-toggle' : '.zp-pointing-lesson button')
    await waitFor(path === paths[0] ? `document.querySelector('.zp-sudoku-sheet-answer').dataset.revealed==='true'` : `document.querySelectorAll('[data-removed]').length===2`)
  }
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('browser-checks.json', output), JSON.stringify({ layouts: results, pdfs, checks: ['complete puzzle/solution data match', 'pointing example keyboard, elimination and reset', 'answer toggles and native print', 'previous four-page Word Search and one-page Solitaire references', 'initial HTML, canonical, inbound links, actual Sudoku/install navigation', 'offline reopening and both interactions'], screenshots: 1, errors }, null, 2))
  console.log('PASS two Sudoku resources: 12 layouts, verified puzzle/solution digits, lesson/answer/print controls, A4 and Letter four-page exports, prior print references, play/install links and offline')
} catch (error) { console.error(`Sudoku resource phase: ${phase}`); throw error }
finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
