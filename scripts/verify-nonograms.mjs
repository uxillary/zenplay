import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { NONOGRAM_PUZZLES } from '../src/games/nonograms/model.ts'

const output = new URL('../planning/zenplay-2/evidence/nonograms-20261216/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ build: { outDir: process.env.ZENPLAY_TEST_BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const b = await openBrowser()
const { evaluate, navigate, viewport, waitFor, send } = b
const dismissAwards = async () => { for (let i = 0; i < 8 && await evaluate(`!!document.querySelector('button[aria-label="Dismiss achievement"]')`); i++) await b.click('button[aria-label="Dismiss achievement"]') }
const click = async selector => { await dismissAwards(); await b.click(selector, true) }
const text = async label => { await dismissAwards(); await evaluate(`(()=>{document.querySelectorAll('[data-np-test-action]').forEach(e=>e.removeAttribute('data-np-test-action'));const e=[...document.querySelectorAll('button')].find(e=>e.getClientRects().length&&e.textContent.trim().endsWith(${JSON.stringify(label)}));if(!e)throw Error('Missing control '+${JSON.stringify(label)});e.setAttribute('data-np-test-action','')})()`);await b.click('[data-np-test-action]',true) }
const ready = () => waitFor(`!!document.querySelector('.np-board') && !document.querySelector('.np-toolbar button').disabled`)
const get = (store, id) => evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction(${JSON.stringify(store)}).objectStore(${JSON.stringify(store)}).get(${JSON.stringify(id)});q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>reject(q.error)}})`)
const put = save => evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(save)});t.oncomplete=()=>{d.close();resolve(true)};t.onerror=()=>reject(t.error)}})`)
const key = async (key, code) => { await send('Input.dispatchKeyEvent',{type:'keyDown',key,windowsVirtualKeyCode:code,...(key==='Enter'?{text:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key,windowsVirtualKeyCode:code}) }
const capture = async name => { if (process.env.ZENPLAY_TEST_CAPTURES !== '0') { await dismissAwards(); await b.screenshot(new URL(`${name}.png`,output),true) } }
const layouts = []
try {
  await navigate(origin + '/games/solitaire/')
  await waitFor(async () => !!await get('gameSaves','solitaire'))
  const solitaire = await get('gameSaves','solitaire')
  await navigate(origin + '/games/nonograms/'); await ready()
  await viewport(390,844)
  assert.equal(await evaluate(`document.querySelectorAll('[data-nonogram-cell]').length`),25)
  assert.doesNotMatch(await evaluate(`document.querySelector('.np-heading').textContent`),/heart/i)
  await click('[data-nonogram-cell="1"]')
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.cells[1] === 1)
  await text('Mark empty'); await click('[data-nonogram-cell="0"]')
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.cells[0] === 2)
  await text('Erase'); await click('[data-nonogram-cell="1"]')
  await text('Undo')
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.cells[1] === 1)
  await evaluate(`document.querySelector('[data-nonogram-cell="1"]').focus()`)
  await key('ArrowRight',39); assert.equal(await evaluate(`document.activeElement.dataset.nonogramCell`),'2')
  await key('x',88)
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.cells[2] === 2)
  await key('Delete',46)
  await text('Hint')
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.hintsUsed === 1)
  const saved = await get('gameSaves','nonograms')
  await navigate(origin); await waitFor(`!!document.querySelector('.zen-game-card--nonograms')`)
  assert.equal(await evaluate(`document.querySelectorAll('.zen-game-card').length`),10)
  await click('.zen-game-card--nonograms a'); await ready()
  assert.deepEqual((await get('gameSaves','nonograms')).state,saved.state)
  await text('Mark empty'); await click('[data-nonogram-cell="5"]'); await text('Check')
  assert.match(await evaluate(`document.querySelector('.np-feedback').textContent`),/do(?:es)? not fit/)
  assert.ok(await evaluate(`document.querySelectorAll('.np-clue.is-conflict').length>0`))
  await text('Undo')
  for (const width of [1440,768,390,320]) {
    await viewport(width,900)
    const layout = await evaluate(`({width:innerWidth,page:document.documentElement.scrollWidth,cell:document.querySelector('.np-cell').getBoundingClientRect().width,pan:document.querySelector('.np-scroll').scrollWidth>document.querySelector('.np-scroll').clientWidth+1})`)
    assert.ok(layout.page <= width+1,JSON.stringify(layout)); assert.ok(layout.cell >= 44)
    layouts.push(layout)
  }
  await viewport(390,844); await capture('small-phone')
  await click('.zen-game-help summary'); await waitFor(`!!document.querySelector('.zp-nonogram-help__diagram')`)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-nonogram-help__diagram').length`),3)
  await key('Escape',27)
  await text('New picture'); await click('[data-nonogram-puzzle="large-lantern-1"]')
  await text('Keep current picture'); assert.equal((await get('gameSaves','nonograms')).state.puzzleId,saved.state.puzzleId)
  // Complete the beginner through actual square actions, not an injected solved state.
  await text('Fill')
  for (const [i,value] of NONOGRAM_PUZZLES[0].solution.entries()) {
    const current = await evaluate(`document.querySelector('[data-nonogram-cell="${i}"]').classList.contains('np-cell--1')`)
    if (Boolean(value) !== current) await click(`[data-nonogram-cell="${i}"]`)
  }
  await waitFor(`document.querySelector('dialog[open]')?.textContent.includes('Little heart revealed')`)
  await waitFor(async () => (await get('statistics','nonograms'))?.gamesCompleted === 1)
  await waitFor(async () => !await get('gameSaves','nonograms'))
  await capture('picture-revealed')
  await text('Choose another picture')
  assert.match(await evaluate(`document.querySelector('[data-nonogram-puzzle="small-heart-1"]').textContent`),/Little heart.*Finished/)
  await click('[data-nonogram-puzzle="large-lantern-1"]'); await ready()
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.puzzleId === 'large-lantern-1')
  await evaluate(`document.documentElement.classList.add('dark')`)
  assert.equal(await evaluate(`document.querySelectorAll('[data-nonogram-cell]').length`),100)
  assert.ok(await evaluate(`document.querySelector('.np-scroll').scrollWidth>document.querySelector('.np-scroll').clientWidth`))
  const pan = await evaluate(`(()=>{const r=document.querySelector('.np-scroll').getBoundingClientRect();return {x:r.right-20,y:r.top+140}})()`)
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pan,id:1}]})
  for(let i=1;i<=6;i++)await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pan.x-i*20,y:pan.y,id:1}]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await waitFor(`document.querySelector('.np-scroll').scrollLeft>0`)
  await evaluate(`document.querySelector('.np-scroll').scrollLeft=0`)
  await capture('larger-dark-phone')
  for (const width of [390,320]) {
    await viewport(width,844)
    for (const classes of ['dark','high-contrast reduced-motion']) {
      await evaluate(`document.documentElement.className=${JSON.stringify(classes)};document.documentElement.style.setProperty('--zen-ui-scale','2')`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
    }
  }
  await evaluate(`document.documentElement.className='';document.documentElement.style.removeProperty('--zen-ui-scale');localStorage.setItem('zenplay-settings',JSON.stringify({gamePieceScale:'large'}))`)
  await navigate(origin + '/games/nonograms/'); await ready()
  assert.ok(await evaluate(`document.querySelector('.np-cell').getBoundingClientRect().width>=51`))
  await viewport(1440,1100)
  for (const [i,value] of NONOGRAM_PUZZLES.find(p=>p.id==='large-lantern-1').solution.entries()) if(value) await click(`[data-nonogram-cell="${i}"]`)
  await waitFor(`document.querySelector('dialog[open]')?.textContent.includes('Lantern revealed')`)
  await waitFor(async () => (await get('statistics','nonograms'))?.gamesCompleted === 2)
  await waitFor(async () => !await get('gameSaves','nonograms'))
  assert.deepEqual(await get('gameSaves','solitaire'),solitaire)
  await text('Choose another picture');await click('[data-nonogram-puzzle="small-house-1"]');await ready()
  await click('[data-nonogram-cell="2"]')
  await waitFor(async () => (await get('gameSaves','nonograms'))?.state.cells[2] === 1)
  const offlineSave = await get('gameSaves','nonograms')
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await navigate(origin + '/games/nonograms/'); await ready()
  assert.deepEqual((await get('gameSaves','nonograms')).state,offlineSave.state)
  assert.equal((await get('statistics','nonograms')).gamesCompleted,2)
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  await navigate(origin);await waitFor(`!!document.querySelector('.zen-home')`)
  const future = {...offlineSave,schemaVersion:99,state:{future:'keep-me'}}
  await put(future);await navigate(origin+'/games/nonograms/')
  await waitFor(`!!document.querySelector('.np-blocked')`)
  assert.deepEqual(await get('gameSaves','nonograms'),future)
  await text('Choose a new picture');await click('[data-nonogram-puzzle="small-house-1"]');await text('Keep current picture')
  assert.deepEqual(await get('gameSaves','nonograms'),future)
  await text('Choose a new picture');await click('[data-nonogram-puzzle="small-house-1"]');await text('Start picture');await ready()
  await waitFor(async () => (await get('gameSaves','nonograms'))?.schemaVersion === 1)
  assert.deepEqual(b.events.filter(event=>event.method==='Runtime.exceptionThrown'),[])
  await writeFile(new URL('checks.json',output),JSON.stringify({passed:true,layouts,captures:process.env.ZENPLAY_TEST_CAPTURES==='0'?0:3,checks:['native touch fill/cross/erase/Undo and keyboard arrows/X/Delete','one-square Hint and clue-only Check','exact reload and homepage resume','cancel preserves unfinished work','real 5x5 and 10x10 completions, picture reveal, deduplicated statistics','larger native touch pan, large pieces, 320px dark/contrast and doubled text','illustrated Help','separate Solitaire save preserved','production offline reopen','future save retained until confirmed replacement','no runtime exceptions']},null,2))
  console.log('PASS Nonograms: touch, keyboard, clues, saves, two real completions, responsive layout, Help, future recovery and offline.')
} catch(error) {
  console.error(await evaluate(`({url:location.href,body:document.body.innerText.slice(-1200)})`).catch(()=>null))
  throw error
} finally { await b.close();await server.close() }
