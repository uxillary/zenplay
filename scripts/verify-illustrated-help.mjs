// Illustrated Help, using native input and a disposable Edge profile.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const before = process.argv.includes('--before')
const freecell = process.argv.includes('--freecell')
const sudoku = process.argv.includes('--sudoku')
const gameId = sudoku ? 'sudoku' : freecell ? 'freecell' : 'solitaire'
const boardSelector = sudoku ? '.sudoku-board' : freecell ? '.zen-freecell-table' : '.zen-solitaire-table'
const output = new URL(`../planning/zenplay-2/evidence/${sudoku ? 'sudoku-help' : freecell ? 'freecell-help' : 'illustrated-help'}-20261215/`, import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ build: { outDir: process.env.ZENPLAY_TEST_BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const b = await openBrowser()
const checks = [], layouts = []
const save = () => b.evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('gameSaves').objectStore('gameSaves').get('${gameId}');q.onsuccess=()=>{d.close();done(q.result)}}})`)
const openHelp = async () => {
  // A third-game visit can earn the existing exploration notice above Help.
  for(let i=0;i<8&&await b.evaluate(`!!document.querySelector('button[aria-label="Dismiss achievement"]')`);i++) await b.click('button[aria-label="Dismiss achievement"]')
  await b.click('.zen-game-help summary', true)
  await b.waitFor(`!!document.querySelector('#game-help-dialog-title')`)
  await b.evaluate('document.fonts.ready')
}
const key = async key => {
  await b.send('Input.dispatchKeyEvent', { type:'keyDown', key, code:key, windowsVirtualKeyCode: key === 'Escape' ? 27 : 9 })
  await b.send('Input.dispatchKeyEvent', { type:'keyUp', key, code:key, windowsVirtualKeyCode: key === 'Escape' ? 27 : 9 })
}
try {
  await b.viewport(390, 844)
  await b.navigate(`${origin}/games/${gameId}/`)
  await b.waitFor(`!!document.querySelector('${boardSelector}')`)
  await openHelp()
  if (before) {
    await b.screenshot(new URL('before-help-390.png', output))
  } else {
    const original = await save()
    assert.equal(await b.evaluate(`document.activeElement.id`), 'game-help-dialog-title')
    assert.equal(await b.evaluate(`document.querySelectorAll('.zp-solitaire-help__steps>li').length`), 3)
    assert.equal(await b.evaluate(`document.querySelectorAll('.zp-solitaire-help svg[aria-hidden="true"]').length >= 3`), true)
    for (const [theme, width, height, scale] of [['light',320,700,1],['light',390,844,1],['light',1280,900,1],['dark',390,844,1],['dark',1280,900,1],['light',320,1000,4]]) {
      await b.viewport(width,height)
      await b.evaluate(`document.documentElement.classList.toggle('dark',${theme === 'dark'});document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      // Enlarged live cards may already pan; Help must not add page overflow.
      let baselinePage = width
      if (scale > 1) {
        await key('Escape')
        baselinePage = await b.evaluate('document.documentElement.scrollWidth')
        await openHelp()
      }
      const measured = await b.evaluate(`(()=>{const d=document.querySelector('dialog[open]'),r=d.getBoundingClientRect();return {x:r.x,right:r.right,scroll:d.scrollWidth,client:d.clientWidth,page:document.documentElement.scrollWidth,width:innerWidth,art:[...d.querySelectorAll('.zp-solitaire-help__diagram')].map(e=>{const r=e.getBoundingClientRect();return {w:r.width,h:r.height}})}})()`)
      assert.ok(measured.x>=0 && measured.right<=width+1 && measured.scroll<=measured.client+1 && measured.page<=baselinePage+1,JSON.stringify({theme,width,scale,baselinePage,...measured}))
      assert.ok(measured.art.every(r=>r.w>=100&&r.h>=75),'Teaching diagrams must remain readable, independent of header icon sizing')
      layouts.push({theme,requestedWidth:width,height,scale,baselinePage,...measured})
      if(process.env.ZENPLAY_TEST_CAPTURES!=='0'&&theme==='light'&&width===390) await b.screenshot(new URL('help-light-390.png', output))
      if(process.env.ZENPLAY_TEST_CAPTURES!=='0'&&theme==='dark'&&width===1280) await b.screenshot(new URL('help-dark-1280.png', output))
    }
    await b.viewport(390,844)
    await b.evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale');document.documentElement.classList.remove('dark')`)
    await b.click('.zp-solitaire-help__rules>summary', true)
    assert.equal(await b.evaluate(`document.querySelector('.zp-solitaire-help__rules').open`),true)
    assert.match(await b.evaluate(`document.querySelector('.zp-solitaire-help__rules').textContent`),sudoku ? /Arrow keys/ : /Enter or Space/)
    await b.send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]})
    assert.notEqual(await b.evaluate(`getComputedStyle(document.querySelector('.zp-solitaire-help__diagram')).color`),'rgba(0, 0, 0, 0)')
    await b.send('Emulation.setEmulatedMedia',{features:[]})
    await key('Escape')
    await b.waitFor(`!document.querySelector('dialog[open]')`)
    assert.equal(await b.evaluate(`document.activeElement.matches('.zen-game-help summary')`),true)
    assert.deepEqual((await save()).state,original.state)
    await openHelp()
    await b.clickText('Close Help',true)
    await b.waitFor(`!document.querySelector('dialog[open]')`)
    assert.deepEqual((await save()).state,original.state)
    checks.push('Three illustrated steps; full keyboard/rules disclosure; modal focus, Escape and Close Help restore invoking control; exact saved hand preserved')
    if (freecell || sudoku) {
      await b.navigate(`${origin}/games/solitaire/`)
      await b.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
      await openHelp()
      assert.equal(await b.evaluate(`document.querySelectorAll('.zp-solitaire-help__steps>li').length`),3)
      assert.match(await b.evaluate(`document.querySelector('.zp-help-edition').textContent`),/Klondike/)
      await key('Escape')
    }
    await b.navigate(`${origin}/games/pairs/`)
    await b.waitFor(`!!document.querySelector('.pairs-screen')`)
    await openHelp()
    assert.equal(await b.evaluate(`!!document.querySelector('.zp-solitaire-help')`),false)
    assert.match(await b.evaluate(`document.querySelector('#game-rules-title').textContent`),/Pairs/)
    await key('Escape')
    checks.push('Other games retain their existing Help content')
    await b.navigate(origin)
    await b.waitFor(`!!navigator.serviceWorker.controller`)
    await b.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await b.navigate(`${origin}/games/${gameId}/`)
    await b.waitFor(`!!document.querySelector('${boardSelector}')`)
    await openHelp()
    assert.equal(await b.evaluate(`document.querySelectorAll('.zp-solitaire-help__steps>li').length`),3)
    assert.deepEqual((await save()).state,original.state)
    await b.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
    checks.push('Actual production service worker: offline reload, illustrated Help opens and the exact saved hand survives')
    assert.deepEqual(b.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
    await writeFile(new URL('checks.json',output),JSON.stringify({at:new Date().toISOString(),checks,layouts},null,2))
    console.log(`PASS ${checks.length} groups, ${layouts.length} layouts; no runtime exceptions`)
  }
} finally { await b.close(); await server.close() }
