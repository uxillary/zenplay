// ZP04B/C: Heritage comparisons, responsive geometry and saved-game/offline acceptance.
import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { preview, createServer } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

const production = await preview({ preview: { host: '127.0.0.1', port: 0 } })
// Vite preview sets NODE_ENV=production globally; the second server must remain
// a real development server so its DEV-only entry can be exercised in this process.
process.env.NODE_ENV = 'development'
const development = await createServer({ optimizeDeps: { entries: ['index.html'] }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
await development.listen()
const productionOrigin = `http://127.0.0.1:${production.httpServer.address().port}`
const devOrigin = `http://127.0.0.1:${development.httpServer.address().port}`
const origin = process.env.ZENPLAY_SOLITAIRE_USE_DEV === '1' ? devOrigin : productionOrigin
const browser = await openBrowser()
const { evaluate, navigate, viewport, click, clickText, send, waitFor } = browser
const output = new URL(process.env.ZENPLAY_SOLITAIRE_EVIDENCE || '../planning/zenplay-2/evidence/zp04b/', import.meta.url)
await mkdir(output, { recursive: true })
const checks = [], captures = []
const capture = async name => { if (process.env.ZENPLAY_TEST_CAPTURES === '1' || process.env.ZENPLAY_TEST_CAPTURES?.split(',').includes(name)) { assert.ok(captures.length < 4); await browser.screenshot(new URL(`${name}.png`, output)); captures.push(name) } }
const readSave = () => evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('gameSaves').objectStore('gameSaves').get('solitaire');q.onsuccess=()=>{d.close();done(q.result)}}})`)
const waitHistory = length => waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('gameSaves').objectStore('gameSaves').get('solitaire');q.onsuccess=()=>{d.close();done(q.result?.state.gameState.history.length===${length})}}})`)
const fixture = async (kind = 'long', settings = {}) => {
  const ranks = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'], suits = ['clubs','diamonds','hearts','spades']
  const deck = suits.flatMap(suit => ranks.map(rank => ({ id: `${suit}-${rank}`, rank, suit, faceUp: true })))
  const take = (rank, suit) => deck.splice(deck.findIndex(c => c.rank === rank && c.suit === suit), 1)[0]
  const game = { stock: [], waste: [], tableau: Array.from({ length: 7 }, () => []), foundations: [[],[],[],[]], history: [] }
  if (kind === 'win') {
    game.foundations = suits.map(suit => ranks.slice(0, 12).map(rank => take(rank, suit)))
    suits.forEach((suit, i) => game.tableau[i].push(take('K', suit)))
  } else if (kind === 'showcase') {
    const faces=[['K','spades'],['Q','hearts'],['J','clubs'],['K','diamonds'],['Q','spades'],['J','hearts'],['K','clubs']].map(([rank,suit])=>take(rank,suit))
    game.waste=[take('Q','diamonds')]
    faces.forEach((card,i)=>{game.tableau[i]=[...Array.from({length:i%4},()=>({...deck.shift(),faceUp:false})),card]})
    game.stock=deck.map(card=>({...card,faceUp:false}))
  } else {
    game.tableau[0] = [...ranks].reverse().map((rank, i) => take(rank, i % 2 ? 'hearts' : 'spades'))
    game.tableau[2] = [take('A','clubs')]
    game.tableau[3] = [take('10','clubs')]
    game.waste = [take('9','diamonds')]
    game.stock = deck.map(c => ({ ...c, faceUp: false }))
  }
  const now = new Date().toISOString()
  const save = { schemaVersion: 1, gameId: 'solitaire', sessionId: `zp04-${kind}`, createdAt: now, updatedAt: now, state: { gameState: game, drawMode: 'one' } }
  await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(save)});t.oncomplete=()=>{d.close();done(true)}}});`)
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({ ...defaultSettings, ...settings }))})`)
  await navigate(`${origin}/games/solitaire/`)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await waitHistory(0)
  return save
}
const geometry = () => evaluate(`(()=>{const t=document.querySelector('.zen-solitaire-table').getBoundingClientRect(),cards=[...document.querySelectorAll('.zen-card-grid .zen-playing-card')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,right:r.right,w:r.width,h:r.height}});return {viewport:innerWidth,page:document.documentElement.scrollWidth,table:{x:t.x,right:t.right},cards,targets:[...document.querySelectorAll('.zen-solitaire-action')].map(e=>{const r=e.getBoundingClientRect();return {width:r.width,height:r.height}})}})()`)
const key = async (key, code = key, modifiers = 0) => {
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers, windowsVirtualKeyCode: key === 'Escape' ? 27 : 9 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers })
}
const touchPoint = selector => evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.top+9}})()`)
const drag = async (source, destination, touch = true, cancel = false) => {
  const a = await touchPoint(source), b = await touchPoint(destination)
  const event = (type, p) => touch ? send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]}) : send('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})
  await event(touch?'touchStart':'mousePressed',a)
  for (let i=1;i<=5;i++) await event(touch?'touchMove':'mouseMoved',{x:a.x+(b.x-a.x)*i/5,y:a.y+(b.y-a.y)*i/5})
  await waitFor(`!!document.querySelector('.zen-drag-layer')`)
  assert.equal(await evaluate(`document.querySelector('.zen-drag-layer').getAttribute('aria-hidden')`),'true')
  await event(touch?(cancel?'touchCancel':'touchEnd'):'mouseReleased',touch?undefined:b)
  await waitFor(`!document.querySelector('.zen-drag-layer')`)
}

try {
  await viewport(390,844)
  await navigate(`${origin}/games/solitaire/`)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('gameSaves').objectStore('gameSaves').get('solitaire');q.onsuccess=()=>{d.close();done(!!q.result)}}})`)
  const initial = await readSave()
  await click('button[aria-label^="Stock,"]', true)
  await waitHistory(1)
  await navigate(`${origin}/games/solitaire/`)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  assert.equal((await readSave()).sessionId, initial.sessionId)
  await clickText('Undo',true)
  await waitHistory(0)
  checks.push('Fresh deal, stock touch, same-session restoration and Undo')
  // Four captures are made only after the final visual changes.

  for (const width of [320,360,390,768,1024,1440]) {
    await viewport(width,width>1000?1000:844)
    const layout = await geometry()
    assert.ok(layout.page <= width+1, JSON.stringify(layout))
    assert.ok(layout.table.x >= 0 && layout.table.right <= width+1)
    for (const card of layout.cards) { assert.ok(card.x >= 0 && card.right <= width+1); assert.ok(Math.abs(card.h/card.w-1.4)<.01) }
    for (const target of layout.targets) assert.ok(target.width >= 44 && target.height >= 44, JSON.stringify(target))
    const alignment = await evaluate(`(()=>{const top=[...document.querySelectorAll('.zen-top-card-row .zen-card-button')].map(e=>e.getBoundingClientRect().x),columns=[...document.querySelector('.zen-card-grid').children].map(e=>e.getBoundingClientRect().x);return top.map((x,i)=>Math.abs(x-columns[[0,1,3,4,5,6][i]]))})()`)
    assert.ok(alignment.every(delta=>delta<1),`Stock/foundation alignment at ${width}: ${alignment}`)
    checks.push({ width, cardWidth: layout.cards[0].w, target: layout.targets[0] })
  }
  await capture('solitaire-desktop-classic')
  await fixture('showcase')
  await viewport(390,844)
  const before = await readSave()
  await clickText('Appearance',true)
  await waitFor(`!!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.highContrast`),false,'Opening Appearance must not click through to an option under the touch position')
  assert.equal(await evaluate(`document.querySelectorAll('.zen-appearance-reading input')[2].checked`),false)
  await clickText('Burgundy',true)
  await clickText('Traditional red',true)
  await evaluate(`const input=[...document.querySelectorAll('label')].find(e=>e.textContent.includes('Large-print indices')).querySelector('input');input.click()`)
  // Appearance is captured after selecting Heritage.
  assert.equal(await evaluate(`document.querySelector('.zen-appearance-preview').dataset.tableTheme`),'burgundy')
  await key('Escape')
  await waitFor(`!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`document.activeElement.textContent.trim()`),'Appearance')
  await navigate(`${origin}/games/solitaire/`)
  await waitFor(`document.querySelector('.zen-solitaire-table')?.dataset.tableTheme==='burgundy'`)
  assert.deepEqual((await readSave()).state,before.state)
  await clickText('Appearance',true)
  await clickText('Restore appearance defaults',true)
  await clickText('Close Appearance',true)
  await waitFor(`document.querySelector('.zen-solitaire-table').dataset.tableTheme==='classic-green'`)
  checks.push('Visual appearance previews, persistence, defaults, modal Escape/focus and unchanged hand')
  await clickText('Appearance',true)
  const appearanceSave = await readSave()
  await click('button[aria-label="Heritage deck"]',true)
  await clickText('Heritage blue',true)
  await clickText('Close Appearance',true)
  await waitFor(`document.querySelector('.zen-solitaire-table')?.dataset.collection==='heritage'`)
  assert.deepEqual((await readSave()).state,appearanceSave.state)
  await waitFor(`[...document.querySelectorAll('.zen-solitaire-table img.zen-card-art--heritage')].every(e=>e.complete&&e.naturalWidth===360)`)
  const heritageImages=await evaluate(`[...document.querySelectorAll('.zen-solitaire-table img.zen-card-art--heritage')].map(e=>e.src)`)
  assert.ok(heritageImages.length>0)
  assert.ok(await evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage.includes('/cards/heritage/back-blue.webp')`))
  await capture('solitaire-phone-heritage')
  await navigate(origin+'/games/solitaire/')
  await waitFor(`document.querySelector('.zen-solitaire-table')?.dataset.collection==='heritage'`)
  assert.equal((await readSave()).sessionId,appearanceSave.sessionId)
  await clickText('Appearance',true)
  await click('button[aria-label="Classic deck"]',true)
  await waitFor(`document.querySelector('.zen-solitaire-table').dataset.collection==='classic'`)
  assert.deepEqual((await readSave()).state,appearanceSave.state)
  await click('button[aria-label="Heritage deck"]',true)
  await viewport(1024,850)
  await capture('solitaire-appearance')
  await clickText('Close Appearance')
  if(process.env.ZENPLAY_SOLITAIRE_USE_DEV!=='1') {
    await waitFor(`navigator.serviceWorker.controller!==null`)
    await waitFor(`caches.keys().then(async keys=>{for(const name of keys){const cache=await caches.open(name);if(await cache.match('/cards/heritage/king_of_spades.webp',{ignoreSearch:true}))return true}return false})`)
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await navigate(origin+'/games/solitaire/')
    await waitFor(`document.querySelector('.zen-solitaire-table')?.dataset.collection==='heritage'`)
    await waitFor(`[...document.querySelectorAll('img.zen-card-art--heritage')].every(e=>e.complete&&e.naturalWidth===360)`)
    assert.equal((await readSave()).sessionId,appearanceSave.sessionId)
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  }
  checks.push('Classic default; Heritage switch/back selection, immediate comparison, exact hand/session retention, persisted collection and actual offline artwork reload')


  await fixture()
  await click('button[aria-label="Ace of Clubs"]',true)
  await click('[data-solitaire-drop="foundation:0"]',true)
  await waitHistory(1)
  assert.equal((await readSave()).state.gameState.foundations[0][0].rank,'A')
  await clickText('Undo',true)
  await waitHistory(0)
  await drag('.zen-card-grid button[aria-label="10 of Clubs"]','.zen-card-grid [data-solitaire-drop="tableau:1"]',true,true)
  await waitHistory(0)
  await drag('button[aria-label^="Waste pile"] .zen-playing-card','button[aria-label="10 of Clubs"]',true)
  await waitHistory(1)
  assert.equal((await readSave()).state.gameState.tableau[3].at(-1).rank,'9')
  await clickText('Undo',true)
  await waitHistory(0)
  await viewport(1024,900)
  await drag('button[aria-label^="Waste pile"] .zen-playing-card','button[aria-label="10 of Clubs"]',false)
  await waitHistory(1)
  await clickText('Undo')
  await waitHistory(0)
  await viewport(390,844)
  // The exposed index belongs to the correct card even deep in a 13-card overlap.
  const exposedIndex = await touchPoint('button[aria-label="Queen of Hearts"]')
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...exposedIndex,id:1}]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  assert.equal(await evaluate(`document.querySelector('button[aria-label="Queen of Hearts, selected"]')!==null`),true)
  await clickText('Hint',true)
  await waitFor(`!!document.querySelector('.zen-hint-source') || !!document.querySelector('.zen-solitaire-context--feedback')`)
  checks.push('Touch tap move/Undo, touch and mouse drag, cancelled drag, exposed overlap selection and Hint')

  await fixture('long',{solitaireCardStyle:'large-print',solitaireCardFaces:'traditional',theme:'dark',reducedMotion:true})
  assert.ok(await evaluate(`parseFloat(getComputedStyle(document.querySelector('.zen-card-covered .zen-card-corner')).fontSize)>=19`))
  // Dark/large-print is measured without another capture.
  await viewport(844,390)
  assert.ok((await geometry()).page <= 845)
  for (const scale of [1.25,2,4]) {
    await viewport(320,1000)
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale',${scale})`)
    assert.ok((await geometry()).page <= 321)
    await clickText('Appearance')
    const modalGeometry = await evaluate(`(()=>{const d=document.querySelector('dialog');return {scale:${scale},width:d.clientWidth,scroll:d.scrollWidth,children:[...d.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>d.getBoundingClientRect().right).map(e=>({class:e.className,text:e.textContent.slice(0,40),right:e.getBoundingClientRect().right}))}})()`)
    assert.ok(modalGeometry.scroll <= modalGeometry.width+2,JSON.stringify(modalGeometry))
    await key('Escape')
  }
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  await fixture('long',{highContrast:true,solitaireCardFaces:'traditional'})
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('img.zen-card-art')).display`),'none')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zen-card-accessible-suit')).display`),'block')
  assert.ok(await evaluate(`parseFloat(getComputedStyle(document.querySelector('.zen-card-back')).borderTopWidth)>=3`))
  checks.push('Portrait/landscape, 125/200/400% text reflow, large print and vector high contrast alternatives')

  await fixture('win')
  await viewport(390,844)
  await clickText('Menu',true)
  await clickText('Auto-finish cards',true)
  await waitFor(`document.querySelector('dialog:modal h2')?.textContent==='Hand won.'`)
  // Completion is verified without another capture.
  checks.push('Engine-safe auto-finish and victory presentation')

  const devResponse = await fetch(`${devOrigin}/dev/solitaire-artwork/`)
  assert.match(devResponse.headers.get('x-robots-tag'),/noindex/)
  assert.equal((await fetch(`${productionOrigin}/dev/solitaire-artwork/`)).status,404)
  for (const file of await readdir(new URL('../dist/assets/',import.meta.url))) if (file.endsWith('.js')) assert.doesNotMatch(await readFile(new URL(`../dist/assets/${file}`,import.meta.url),'utf8'),/Heritage at the table|development studio/)
  await navigate(`${devOrigin}/dev/solitaire-artwork/`)
  await waitFor(`!!document.querySelector('.zen-artwork-surface')`)
  assert.equal(await evaluate(`document.querySelector('meta[name=robots]').content`),'noindex,nofollow')
  assert.equal(await evaluate(`document.querySelectorAll('.zen-artwork-cards')[0].querySelectorAll('.zen-playing-card').length`),12)
  for (const width of [44,64,88,104]) {
    await evaluate(`(()=>{const s=[...document.querySelectorAll('select')].find(s=>s.parentElement.textContent.startsWith('Card width'));s.value='${width}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    await waitFor(`Math.abs(document.querySelector('.zen-artwork-surface .zen-playing-card').getBoundingClientRect().width-${width})<1`)
  }
  assert.equal(await evaluate(`document.querySelectorAll('.zen-artwork-tableau .zen-pile-column').length`),6)
  await viewport(1440,1000)
  await capture('solitaire-studio')
  checks.push('Development-only/noindex studio, all twelve supplied Heritage courts, four exact CSS widths and real tableau piles; module absent from production')
  const errors = browser.events.filter(e=>e.method==='Runtime.exceptionThrown')
  assert.deepEqual(errors,[])
  const representativeScreenshots = (await readdir(output)).filter(file => file.startsWith('solitaire-') && file.endsWith('.png'))
  assert.ok(representativeScreenshots.length <= 4)
  await writeFile(new URL('checks.json',output),JSON.stringify({browser:browser.version.product,mode:process.env.ZENPLAY_SOLITAIRE_USE_DEV === '1'?'development':'production',checks,captures,representativeScreenshots},null,2)+'\n')
  console.log(JSON.stringify({status:'PASS',checks,captures},null,2))
} catch (error) {
  console.error('Browser failure context',await evaluate(`({url:location.href,body:document.body.innerText.slice(0,400),worker:navigator.serviceWorker.controller?.scriptURL})`))
  console.error(JSON.stringify(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),null,2))
  throw error
} finally {
  await browser.close()
  await development.close()
  await new Promise(resolve=>production.httpServer.close(resolve))
}
