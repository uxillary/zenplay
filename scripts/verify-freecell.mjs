import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { createFreeCell } from '../src/games/freecell/model.ts'
import { RANKS, SUITS } from '../src/games/solitaire/model/types.ts'

const output = new URL(process.env.ZENPLAY_FREECELL_EVIDENCE || '../planning/zenplay-2/evidence/freecell-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ build: { outDir: process.env.ZENPLAY_TEST_BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { evaluate, navigate, viewport, waitFor, click, clickText, send } = browser
const ready = () => waitFor(`!!document.querySelector('.zen-freecell-table') && !document.querySelector('.fc-actions button').disabled`)
const get = (store, id) => evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction(${JSON.stringify(store)}).objectStore(${JSON.stringify(store)}).get(${JSON.stringify(id)});q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>reject(q.error)}})`)
const put = (save) => evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(save)});t.oncomplete=()=>{d.close();resolve(true)};t.onerror=()=>reject(t.error)}})`)
const key = async (key, code) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, windowsVirtualKeyCode: code }) }
const layouts = []
const capture = async (name, full = false) => {
  const requested = process.env.ZENPLAY_TEST_CAPTURES
  if (requested === '0' || (requested && requested !== 'all' && !requested.split(',').includes(name))) return
  await browser.screenshot(new URL(`${name}.png`, output), full)
}
try {
  await navigate(origin + '/games/solitaire/')
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await waitFor(async () => !!await get('gameSaves','solitaire'))
  const oldSolitaire = await get('gameSaves', 'solitaire')
  await navigate(origin + '/games/freecell/')
  await ready()
  await waitFor(async () => !!await get('gameSaves','freecell'))
  const original = await get('gameSaves','freecell')
  assert.equal(original.state.tableau.flat().length, 52)
  assert.equal(await evaluate(`document.querySelectorAll('button button').length`), 0)
  for (const width of [1440,768,430,390,360,320]) {
    await viewport(width, 1000)
    const layout = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,pan:document.querySelector('.fc-scroll').scrollWidth>document.querySelector('.fc-scroll').clientWidth,card:document.querySelector('.fc-card button').getBoundingClientRect().width,small:[...document.querySelectorAll('.fc-actions button,.fc-slot')].filter(e=>e.getBoundingClientRect().width<44||e.getBoundingClientRect().height<44).map(e=>e.textContent)})`)
    assert.ok(layout.scroll <= width + 1, JSON.stringify(layout)); assert.ok(layout.card >= 44)
    assert.deepEqual(layout.small, [])
    if (width >= 390) assert.equal(layout.pan, false, `All eight columns fit at ${width}px`)
    assert.equal(await evaluate(`!document.querySelector('.fc-pan-note').hidden`),layout.pan,'Pan guidance reflects actual table overflow')
    layouts.push(layout)
    if (width === 1440 || width === 390) await capture(`table-${width}`, width === 390)
  }
  const pan = await evaluate(`(()=>{const r=document.querySelector('.fc-scroll').getBoundingClientRect();return {x:r.right-30,y:r.top+24}})()`)
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...pan,id:1}]})
  for(let i=1;i<=6;i++) await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pan.x-i*15,y:pan.y,id:1}]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await waitFor(`document.querySelector('.fc-scroll').scrollLeft>0`)
  await viewport(390,844)
  await click('[data-freecell-column="0"] .fc-card:last-child button', true)
  await waitFor(`!!document.querySelector('.zen-card-selected')`)
  await click('[data-freecell-cell="0"] .fc-slot', true)
  await waitFor(async () => (await get('gameSaves','freecell'))?.state.moves === 1)
  const afterMove = await get('gameSaves','freecell')
  assert.equal(afterMove.state.cells[0].id, original.state.tableau[0].at(-1).id)
  await navigate(origin)
  await waitFor(`document.querySelector('.zp-resume-game')?.textContent.includes('Continue FreeCell')`)
  await click('.zp-hero-actions .zp-primary-link', true)
  await ready()
  assert.equal((await get('gameSaves','freecell')).sessionId, original.sessionId)
  assert.equal(await evaluate(`!!document.querySelector('[data-freecell-cell="0"] .fc-card')`), true)
  await clickText('Undo', true)
  await waitFor(async () => (await get('gameSaves','freecell'))?.state.moves === 0)
  assert.deepEqual((await get('gameSaves','freecell')).state.tableau, original.state.tableau)
  await clickText('Hint', true)
  assert.match(await evaluate(`document.querySelector('.fc-message').textContent`), /Try /)
  assert.equal(await evaluate(`document.querySelectorAll('.fc-slot--hinted,.fc-card--hinted').length`),1,'Hint marks its destination as well as its source')
  await clickText('Dismiss hint',true)
  assert.equal(await evaluate(`document.querySelectorAll('.fc-slot--hinted,.fc-card--hinted').length`),0)
  await evaluate(`document.querySelector('[data-freecell-column="0"] .fc-card:last-child button').focus()`)
  await key('Enter',13)
  assert.ok(await evaluate(`!!document.querySelector('.zen-card-selected')`))
  await key('Escape',27)
  assert.equal(await evaluate(`!!document.querySelector('.zen-card-selected')`), false)
  await click('[data-freecell-column="0"] .fc-card:last-child button', true)
  await click('[data-freecell-cell="0"] .fc-slot', true)
  await clickText('Replay deal', true)
  await waitFor(`!!document.querySelector('dialog[open]')`)
  await click('dialog[open] button.zen-game-button--primary', true)
  await waitFor(async () => (await get('gameSaves','freecell'))?.sessionId !== original.sessionId)
  assert.deepEqual((await get('gameSaves','freecell')).state.tableau, original.state.tableau)
  for (const classes of ['dark','high-contrast reduced-motion','simple-mode']) {
    await evaluate(`document.documentElement.className=${JSON.stringify(classes)}`)
    assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
  }
  await evaluate(`document.documentElement.className='';document.documentElement.style.setProperty('--zen-ui-scale','2')`)
  assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  await navigate(origin)
  await waitFor(`!!document.querySelector('.zen-home')`)
  const initial = createFreeCell(() => .37).initial
  const deck = initial.tableau.flat()
  const take = id => deck.splice(deck.findIndex(card => card.id === id),1)[0]
  const runBoard = { ...initial, tableau: [[take('spades-7'),take('hearts-6'),take('clubs-5')],[take('clubs-7')],...Array.from({length:6},()=>[])],initial,history:[],moves:0 }
  deck.forEach((card,index)=>runBoard.tableau[2+index%6].push(card))
  await put({...original,sessionId:'freecell-polish-run',state:runBoard})
  await navigate(origin + '/games/freecell/')
  await ready()
  await click('[data-freecell-card="hearts-6"] button',true)
  assert.equal(await evaluate(`document.querySelectorAll('.fc-card--selected-run').length`),2)
  assert.ok(await evaluate(`document.querySelector('[data-freecell-card="clubs-7"]').classList.contains('fc-card--ready')`))
  await evaluate(`document.documentElement.classList.add('dark')`)
  await evaluate(`(async()=>{await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));await Promise.allSettled(document.querySelector('.fc-actions').getAnimations({subtree:true}).map(a=>a.finished))})()`)
  await capture('selected-dark-390')
  await click('[data-freecell-card="clubs-7"] button',true)
  await waitFor(async ()=>(await get('gameSaves','freecell'))?.state.moves===1)
  assert.deepEqual((await get('gameSaves','freecell')).state.tableau[1].map(card=>card.id),['clubs-7','hearts-6','clubs-5'])
  await clickText('Undo',true)
  await click('[data-freecell-card="hearts-6"] button',true)
  await click('[data-freecell-foundation="0"] .fc-slot',true)
  assert.match(await evaluate(`document.querySelector('.fc-message').textContent`),/foundation one at a time/)
  await clickText('Hint',true)
  assert.equal(await evaluate(`document.querySelector('.fc-feedback').dataset.feedback`),'hint','A requested hint clears rejected-move feedback')
  await navigate(origin)
  await waitFor(`!!document.querySelector('.zen-home')`)
  const nearWin = { ...initial, tableau: Array.from({ length: 8 }, (_, i) => i < 4 ? [{ id: `${SUITS[i]}-K`, suit: SUITS[i], rank: 'K', faceUp: true }] : []), foundations: SUITS.map(suit => RANKS.slice(0,12).map(rank => ({ id: `${suit}-${rank}`, suit, rank, faceUp:true }))), initial, history: [], moves: 48 }
  await put({ ...original, sessionId: 'freecell-browser-win', state: nearWin })
  await navigate(origin + '/games/freecell/')
  await ready()
  for (let i=0; i<4; i++) {
    await click(`[data-freecell-column="${i}"] .fc-card button`, true)
    await click(`[data-freecell-foundation="${i}"] .fc-slot`, true)
  }
  await waitFor(`document.querySelector('dialog[open]')?.textContent.includes('Every card home')`)
  await waitFor(async () => (await get('statistics','freecell'))?.gamesCompleted === 1)
  await waitFor(async () => !await get('gameSaves','freecell'))
  assert.deepEqual(await get('gameSaves','solitaire'), oldSolitaire)
  await capture('complete-390')
  await click('dialog[open] button.zen-game-button--primary', true)
  await ready()
  await waitFor(async () => !!await get('gameSaves','freecell'))
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions',{ offline:true,latency:0,downloadThroughput:0,uploadThroughput:0 })
  await navigate(origin + '/games/freecell/')
  await ready()
  assert.equal(await evaluate(`document.querySelectorAll('.fc-card').length`), 52)
  assert.deepEqual(browser.events.filter(event => event.method === 'Runtime.exceptionThrown'), [])
  await writeFile(new URL('checks.json',output), JSON.stringify({passed:true,layouts,checks:['separate full-deck saves and untouched Klondike session','native touch pan without page overflow; touch move, keyboard selection/Escape and actual Undo','home hero Continue restores exact session','Replay confirms and restores exact deal','hint source/destination, run selection and occupied-column destination highlights','destination-specific rejected move and recovery with Hint','390px eight-column fit and conditional pan guidance','enlarged text, dark/high contrast/simple modes','four real foundation moves complete, record once and retire save','production service worker offline reopening','no nested buttons or runtime exceptions']},null,2))
  console.log('PASS FreeCell: moves, Undo, replay, resume, completion, save isolation, responsive accessibility and production offline.')
} catch(error) {
  console.error(await evaluate(`({url:location.href,body:document.body.innerText.slice(-1600)})`).catch(()=>null))
  await browser.screenshot(new URL('diagnostic.png',output)).catch(()=>{})
  throw error
} finally { await browser.close(); await server.close() }
