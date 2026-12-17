// Built-app acceptance with a disposable headless Edge/Chromium profile.
// Run npm run build first. Does not use an existing browser profile or live account.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { preview } from 'vite'
import { gameCases, pageCases, utilityCases } from './seoCases.mjs'
import { gameCatalogue } from '../src/app/gameCatalogue.ts'
import { identityLinks, rootIdentity } from '../src/app/applicationIdentity.ts'
import { closeBrowserConnection } from '../planning/zenplay-2/tools/browser.mjs'

const screenshots = process.env.ZENPLAY_TEST_SCREENSHOTS === '1'

const executable = process.env.ZENPLAY_TEST_BROWSER ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
assert.ok(existsSync(executable), 'Set ZENPLAY_TEST_BROWSER to a Chromium/Edge executable')
const profile = await mkdtemp(join(tmpdir(), 'zenplay-m20b2-'))
let workerVersion = 1
const workerSource = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8')
const server = await preview({ preview: { host: '127.0.0.1', port: 0, strictPort: true }, plugins: [{
  name: 'fixture-service-worker-update',
  configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      if (new URL(request.url, 'http://localhost').pathname === '/__m20-private.json') { response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); response.end('{"privateFixture":true}'); return }
      if (new URL(request.url, 'http://localhost').pathname !== '/sw.js') return next()
      response.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' })
      response.end(`${workerSource}\n// Acceptance fixture version ${workerVersion}\n`)
    })
  },
}] })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = spawn(executable, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', 'about:blank'], { windowsHide: true, stdio: 'ignore' })
const pause = (ms = 100) => new Promise((done) => setTimeout(done, ms))
let socket, serial = 0
const pending = new Map(), errors = [], consoleWarnings = []
const send = (method, params = {}) => new Promise((done, fail) => {
  const id = ++serial
  const timer = setTimeout(() => { pending.delete(id); fail(Error(`Timed out: ${method}`)) }, 20000)
  pending.set(id, { done: (value) => { clearTimeout(timer); done(value) }, fail: (error) => { clearTimeout(timer); fail(error) } })
  socket.send(JSON.stringify({ id, method, params }))
})
const evaluate = async (expression) => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw Error(JSON.stringify(result.exceptionDetails))
  return result.result.value
}
const waitFor = async (expression, label = expression) => {
  const deadline = Date.now() + 20000
  while (Date.now() < deadline) {
    try { if (await evaluate(expression)) return } catch { /* Navigation replaces execution contexts. */ }
    await pause()
  }
  throw Error(`Did not observe: ${label}`)
}
const navigate = async (path) => {
  await send('Page.navigate', { url: origin + path })
  await waitFor(`location.pathname === ${JSON.stringify(path.split('?')[0])} && document.readyState === 'complete'`)
}
const gameReady = () => waitFor(`!!document.querySelector('.zen-solitaire-table')`, 'interactive Solitaire')
const homeReady = () => waitFor(`!!document.querySelector('#home-title') && !!document.querySelector('.zen-game-card--solitaire a.zen-game-button--primary')`, 'interactive library')
const click = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`)
const verifyIdentity = async (path) => {
  const app = gameCatalogue.find(game => game.target === path)?.identity ?? rootIdentity
  assert.equal(await evaluate(`document.querySelector('link[rel=manifest]').getAttribute('href')`), app.manifest)
  assert.equal(await evaluate(`document.querySelectorAll('link[rel=manifest]').length`), 1)
  assert.equal(await evaluate(`document.querySelector('link[rel=apple-touch-icon]').getAttribute('href')`), app.icons.apple)
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('link[rel=icon]')].map(link=>link.getAttribute('href'))`), identityLinks(app).filter(link => link.rel === 'icon').map(link => link.href))
  assert.equal(await evaluate(`document.querySelector('meta[name=application-name]').content`), app.name)
  assert.equal(await evaluate(`document.querySelector('meta[name=apple-mobile-web-app-title]').content`), app.shortName)
  const result = await send('Page.getAppManifest')
  assert.deepEqual(result.errors, [], `${path}: native manifest parsing`)
  assert.equal(JSON.parse(result.data).id, app.id)
}
const storeOperation = (store, key, value) => evaluate(`new Promise((done, fail) => {
  const opening = indexedDB.open('zenplay-local')
  opening.onerror = () => fail(opening.error)
  opening.onsuccess = () => {
    const db = opening.result
    const transaction = db.transaction(${JSON.stringify(store)}, ${value === undefined ? "'readonly'" : "'readwrite'"})
    const request = transaction.objectStore(${JSON.stringify(store)}).${value === undefined ? `get(${JSON.stringify(key)})` : `put(${JSON.stringify(value)})`}
    let result
    request.onsuccess = () => { result = request.result }
    transaction.oncomplete = () => { db.close(); done(result) }
    transaction.onerror = () => { db.close(); fail(transaction.error) }
  }
})`)
const readSave = () => storeOperation('gameSaves', 'solitaire')

try {
  let port
  for (let i = 0; i < 100; i++) {
    try { port = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); break } catch { await pause() }
  }
  assert.ok(port, 'Browser debugging endpoint did not start')
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json()
  socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail })
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text)
    if (message.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(message.params.type)) {
      consoleWarnings.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '))
    }
    const entry = pending.get(message.id)
    if (!entry) return
    pending.delete(message.id)
    if (message.error) entry.fail(Error(JSON.stringify(message.error)))
    else entry.done(message.result)
  }
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Network.enable')
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  await send('Emulation.setScriptExecutionDisabled', { value: true })
  for (const { path, heading } of pageCases) {
    await navigate(path)
    await verifyIdentity(path)
    assert.equal(await evaluate(`document.querySelector('h1').textContent`), heading)
    assert.equal(await evaluate(`document.querySelectorAll('main').length`), 1)
    assert.equal(await evaluate(`document.querySelectorAll('h1').length`), 1)
    assert.equal(await evaluate(`!!document.querySelector('.zen-solitaire-table')`), false)
    assert.ok(await evaluate(`document.body.innerText.includes('Playing games needs JavaScript')`))
    if (gameCases.some(game=>game.path===path)) {
      assert.equal(await evaluate(`document.querySelector('.zen-game-help').open`), false)
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zen-game-help__content')).display`), 'none')
      await click('.zen-game-help summary')
      assert.ok(await evaluate(`document.querySelector('.zen-game-help').open && document.querySelector('#game-rules-title').getBoundingClientRect().height>0`))
    }
  }
  await navigate('/games/solitaire/')
  assert.equal(await evaluate(`document.querySelector('.zen-game-help').open`), false)
  await click('.zen-game-help summary')
  assert.ok(await evaluate(`document.querySelector('.zen-game-help').open && document.querySelector('#game-rules-title').getBoundingClientRect().height > 0`))
  await click('.zp-solitaire-help__rules>summary')
  assert.ok(await evaluate(`document.body.innerText.includes('Only a King may start an empty column')`))
  console.log(`PASS JS disabled: all ${pageCases.length} page shells, useful rules, no fake board, one H1/main`)

  await send('Emulation.setScriptExecutionDisabled', { value: false })
  await send('Page.reload')
  await gameReady()
  await verifyIdentity('/games/solitaire/')
  // These synthetic events test our UI handling, not native OS installation.
  await evaluate(`(() => {
    window.__installCalls=0
    const event=new Event('beforeinstallprompt',{cancelable:true})
    event.prompt=async()=>{window.__installCalls++}
    event.userChoice=Promise.resolve({outcome:'accepted'})
    window.dispatchEvent(event)
  })()`)
  await click('.zen-game-help summary')
  await waitFor(`!![...document.querySelectorAll('button')].find(x=>x.textContent==='Install Solitaire')`)
  await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Install Solitaire').click()`)
  await waitFor(`document.querySelector('.zen-game-help').textContent.includes('Installation requested.')`)
  assert.equal(await evaluate('window.__installCalls'), 1)
  assert.equal(await evaluate(`document.body.textContent.includes('Solitaire is installed')`), false)
  await evaluate(`window.dispatchEvent(new Event('appinstalled'))`)
  await waitFor(`document.querySelector('.zen-game-help').textContent.includes('browser reports installation complete')`)
  // Defer another document-bound event, then leave the document identity in the
  // subsequent Home/Continue sequence. It must never be offered after that.
  await evaluate(`(() => { const event=new Event('beforeinstallprompt',{cancelable:true});event.prompt=async()=>{window.__installCalls++};event.userChoice=Promise.resolve({outcome:'dismissed'});window.dispatchEvent(event) })()`)
  await click('.zen-game-help button:last-child')
  await waitFor(`!document.querySelector('dialog:modal')`)
  await waitFor(`new Promise(done => { const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result;const q=d.transaction('gameSaves').objectStore('gameSaves').get('solitaire');q.onsuccess=()=>{d.close();done(!!q.result)}}})`)
  assert.equal(await evaluate(`document.title`), 'Free Solitaire, No Adverts — ZenPlay')
  assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games/games/solitaire/')
  assert.equal(await evaluate(`document.querySelectorAll('h1').length`), 1)
  assert.equal(await evaluate(`document.querySelectorAll('main').length`), 1)
  const existing = await readSave()
  assert.equal(existing.schemaVersion, 1)
  const documentMarker = await evaluate(`window.__m20document = 'same document'`)
  await click('a[aria-label="Back to Games"]')
  await homeReady()
  await verifyIdentity('/')
  assert.equal(await evaluate(`location.pathname`), '/')
  assert.equal(await evaluate(`window.__m20document`), documentMarker)
  await waitFor(`!![...document.querySelectorAll('a')].find(x => x.textContent === 'Continue Solitaire')`)
  await evaluate(`[...document.querySelectorAll('a')].find(x => x.textContent === 'Continue Solitaire').click()`)
  await gameReady()
  await verifyIdentity('/games/solitaire/')
  await click('.zen-game-help summary')
  assert.equal(await evaluate(`!![...document.querySelectorAll('button')].find(x=>x.textContent==='Install Solitaire')`), false)
  assert.ok(await evaluate(`document.querySelector('.zen-game-help').textContent.includes('Open a fresh Solitaire page')`))
  await click('.zen-game-help button:last-child')
  await waitFor(`!document.querySelector('dialog:modal')`)
  console.log('PASS document-bound install events, truthful accepted/completed status, stale prompt rejection and root identity restoration (synthetic events only)')
  assert.equal((await readSave()).sessionId, existing.sessionId)
  await evaluate('history.back()')
  await homeReady()
  await evaluate('history.forward()')
  await gameReady()
  assert.equal(await evaluate(`window.__m20document`), documentMarker)
  const historyBeforeFresh = (await readSave()).state.gameState.history.length
  await evaluate(`(() => {
    window.__freshDocument='before';window.__freshSavePending=false
    const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')
    Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...descriptor,set(handler){
      if(this.mode==='readwrite'&&this.objectStoreNames.contains('gameSaves')) {
        window.__freshSavePending=true
        descriptor.set.call(this,function(event){setTimeout(()=>handler.call(this,event),900)})
      } else descriptor.set.call(this,handler)
    }})
  })()`)
  await click('button[aria-label^="Stock,"]')
  await waitFor(`window.__freshSavePending`)
  await click('.zen-game-help summary')
  await click('.zen-game-help a[href="/games/solitaire/"]')
  await pause(100)
  assert.equal(await evaluate('window.__freshDocument'), 'before', 'Fresh-page link must await the queued save')
  await waitFor(`!window.__freshDocument && !!document.querySelector('.zen-solitaire-table')`)
  await gameReady()
  assert.equal((await readSave()).sessionId, existing.sessionId)
  assert.equal((await readSave()).state.gameState.history.length, historyBeforeFresh+1)
  await verifyIdentity('/games/solitaire/')
  console.log('PASS direct entry, hydration, Home/Continue/history, and fresh install page waits for delayed save before reloading')

  // Complete catalogue: use normal library links, make real moves, resume all
  // six save formats, then exercise native Back/Forward and direct refresh.
  for (const game of gameCases) {
    await navigate('/')
    await homeReady()
    await evaluate(`window.__catalogueDocument = true`)
    await click(`.zen-game-card a[href="${game.path}"]`)
    await waitFor(`!!document.querySelector(${JSON.stringify(game.selector)}) && history.state?.zenplayNavigationVersion === 2`, game.heading)
    assert.equal(await evaluate('location.pathname'), game.path)
    await verifyIdentity(game.path)
    assert.equal(await evaluate('window.__catalogueDocument'), true)
    assert.equal(await evaluate(`document.querySelector('h1').textContent`), game.heading)
    assert.equal(await evaluate(`document.querySelectorAll('h1').length`), 1)
    assert.equal(await evaluate(`document.querySelectorAll('main').length`), 1)
    assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), `https://playadfree.games${game.path}`)
    assert.equal(await evaluate(`JSON.parse(document.getElementById('zenplay-structured-data').textContent)['@graph'].find(x=>x['@type']==='VideoGame').name`), game.heading)
    const ax = await send('Accessibility.getFullAXTree')
    assert.deepEqual(ax.nodes.filter(node => !node.ignored && ['button','link'].includes(node.role?.value) && !node.name?.value).map(node=>node.nodeId), [], `${game.id}: unnamed control`)
    assert.ok(ax.nodes.some(node=>!node.ignored && node.name?.value==='Help & rules' && node.properties?.some(property=>property.name==='expanded' && property.value.value===false)), `${game.id}: native Help expansion state missing`)
    await click('a[href="#main-content"]')
    assert.equal(await evaluate('document.activeElement.id'), 'main-content')
    for (const width of [320, 390, 768, 1440]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: true })
      assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth`), `${game.id}: page overflow at ${width}`)
      assert.ok(await evaluate(`document.querySelector('.zen-game-stage').getBoundingClientRect().top < 180`), `${game.id}: workspace header at ${width}`)
      if (screenshots && game.id === 'word-search' && width === 1440) await writeFile(resolve('node_modules/.tmp/m21b1-word-search-1440.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64'))
    }
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    let seed, expectedStatistics
    if (game.resume) {
      await waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('gameSaves').objectStore('gameSaves').get(${JSON.stringify(game.id)});q.onsuccess=()=>{d.close();done(!!q.result)}}})`)
      seed = await storeOperation('gameSaves', game.id)
      seed.sessionId = `m20b2-existing-${game.id}`
      seed.createdAt = '2026-11-16T12:00:00.000Z'
      assert.equal(seed.schemaVersion, 1)
      await storeOperation('gameSaves', null, seed)
      expectedStatistics = { schemaVersion:1,gameId:game.id,gamesStarted:7,gamesCompleted:3,totalMoves:12,bestMoves:4,lastCompletedSessionId:'existing',completionBreakdown:{} }
      await storeOperation('statistics', null, expectedStatistics)
      await send('Page.reload')
      await waitFor(`!!document.querySelector(${JSON.stringify(game.selector)})`)
      await evaluate(`(() => {
        const d=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')
        Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...d,set(handler){d.set.call(this,this.mode==='readwrite'&&this.objectStoreNames.contains('gameSaves')?function(event){setTimeout(()=>handler.call(this,event),250)}:handler)}})
      })()`)
    }
    if (game.id === 'solitaire') await click('button[aria-label^="Stock,"]')
    if (game.id === 'nonograms') await click('[data-nonogram-cell="1"]')
    if (game.id === 'freecell') {
      await waitFor(`!!document.querySelector('.fc-actions button') && !document.querySelector('.fc-actions button').disabled`)
      await click('[data-freecell-column="0"] .fc-card:last-child button')
      await waitFor(`!!document.querySelector('.zen-card-selected')`)
      await click('[data-freecell-cell="0"] .fc-slot')
    }
    if (game.id === 'sudoku') {
      const index=seed.state.values.indexOf(0)
      await evaluate(`document.querySelectorAll('.sudoku-board [role=gridcell]')[${index}].click()`)
      await click('button[aria-label="Enter 1"]')
    }
    if (game.id === 'pairs') {
      const cards=seed.state.cards, second=cards.findIndex((card,index)=>index>0&&card.pairId===cards[0].pairId)
      await click('.pairs-grid button:nth-child(1)');await pause(30);await click(`.pairs-grid button:nth-child(${second+1})`)
    }
    if (game.id === 'word-search') {
      const endpoints=await evaluate(`(() => {
        const word=document.querySelector('.word-search-word-list li:not(.word-search-word--found) span:nth-child(2)').textContent
        const letters=[...document.querySelectorAll('[data-word-cell]')].map(x=>x.textContent), size=Math.sqrt(letters.length)
        for(let row=0;row<size;row++)for(let col=0;col<size;col++)for(const [dr,dc] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1],[1,-1],[-1,1]]) {
          const cells=[...word].map((_,i)=>[row+i*dr,col+i*dc]);if(cells.every(([r,c],i)=>r>=0&&r<size&&c>=0&&c<size&&letters[r*size+c]===word[i]))return [cells[0][0]*size+cells[0][1],cells.at(-1)[0]*size+cells.at(-1)[1]]
        }
      })()`)
      assert.ok(endpoints)
      await click(`[data-word-cell="${endpoints[0]}"]`);await pause(30);await click(`[data-word-cell="${endpoints[1]}"]`)
    }
    if (game.id === 'fifteen') {
      const blank=seed.state.tiles.indexOf(null), adjacent=[blank-4,blank+4,blank%4?blank-1:-1,blank%4<3?blank+1:-1].find(index=>index>=0&&index<16)
      await click(`.fifteen-board button:nth-child(${adjacent+1})`)
    }
    if (game.id === 'mahjong') {
      const freeIds=await evaluate(`[...document.querySelectorAll('.mahjong-tile[aria-disabled="false"]')].map(x=>x.id.replace('mahjong-',''))`)
      const free=seed.state.tiles.filter(tile=>freeIds.includes(tile.id)), first=free.find(tile=>free.some(other=>other.id!==tile.id&&(other.matchKey===tile.matchKey||['flowers','seasons'].includes(tile.family)&&other.family===tile.family)))
      const second=free.find(tile=>tile.id!==first.id&&(tile.matchKey===first.matchKey||['flowers','seasons'].includes(tile.family)&&tile.family===first.family))
      await click(`#mahjong-${first.id}`);await pause(30);await click(`#mahjong-${second.id}`)
    }
    if (game.id === 'noughts-crosses') {
      await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Two Players').click()`)
      await pause(30)
      await evaluate(`document.querySelector('.noughts-board button').focus()`)
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13})
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
      await waitFor(`document.querySelector('.noughts-board button').textContent.trim()==='×'`)
    }
    if (game.id === 'flags') {
      await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Start game').click()`)
      await waitFor(`!!document.querySelector('.flags-screen__choice')`)
      await click('.flags-screen__choice')
      await waitFor(`document.querySelector('.flags-screen__choice').disabled`)
    }
    // A real move/answer must survive Help, and the same board DOM must stay mounted.
    // Let game-owned post-move focus frames finish before opening another surface.
    await evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))`)
    const boardSelector = game.id === 'flags' ? '.flags-screen' : game.id === 'fifteen' ? '.fifteen-board' : game.selector
    if (game.id === 'solitaire') {
      await click('.zen-card-draggable')
      if (screenshots) await writeFile(resolve('node_modules/.tmp/m21b1-solitaire-390.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64'))
    }
    await evaluate(`void (window.__workspaceBoard = document.querySelector(${JSON.stringify(boardSelector)}))`)
    const progressExpression = game.id === 'solitaire' ? `JSON.stringify([...document.querySelectorAll('.zen-card-row, .zen-tableau')].map(x=>x.innerHTML))` : `window.__workspaceBoard.innerHTML`
    const progress = await evaluate(progressExpression)
    await click('.zen-game-help summary')
    await waitFor(`document.querySelector('.zen-game-help').open`)
    assert.ok(await evaluate(`document.querySelector('#game-rules-title').getBoundingClientRect().height > 0`))
    assert.equal(await evaluate(`!!document.querySelector('.zen-game-help [aria-label="Related games"]')`), true)
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(boardSelector)}) === window.__workspaceBoard`), true, `${game.id}: Help remounted board`)
    assert.equal(await evaluate(progressExpression), progress, `${game.id}: Help changed progress or selection`)
    if (screenshots && game.id === 'solitaire') await writeFile(resolve('node_modules/.tmp/m21b1-help-390.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64'))
    await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Close Help').click()`)
    await waitFor(`!document.querySelector('.zen-game-help').open`)
    assert.equal(await evaluate(`document.activeElement === document.querySelector('.zen-game-help summary')`), true)
    assert.equal(await evaluate(progressExpression), progress, `${game.id}: closing Help changed progress or selection`)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
    await waitFor(`document.querySelector('.zen-game-help').open`)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await waitFor(`!document.querySelector('.zen-game-help').open`)
    await evaluate(`document.querySelector('button[aria-label="Display and accessibility preferences"]').focus()`)
    await click('button[aria-label="Display and accessibility preferences"]')
    await waitFor(`!!document.querySelector('[role="dialog"]')`)
    assert.equal(await evaluate(`document.querySelectorAll('h1').length`), 1)
    await click('dialog[open] [data-settings-topic="simplicity"]')
    await evaluate(`[...document.querySelectorAll('label')].find(x=>x.textContent==='Simple Mode').querySelector('input').click()`)
    await waitFor(`document.documentElement.classList.contains('simple-mode')`)
    for (const width of [320, 390, 768, 1440]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 1, mobile: width < 768 })
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth`), `${game.id}: Simple Mode overflow at ${width}`)
    }
    await evaluate(`[...document.querySelectorAll('label')].find(x=>x.textContent==='Simple Mode').querySelector('input').click()`)
    await waitFor(`!document.documentElement.classList.contains('simple-mode')`)
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
    await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Return to game').click()`)
    await waitFor(`!document.querySelector('[role="dialog"]')`)
    assert.equal(await evaluate(`document.querySelector(${JSON.stringify(boardSelector)}) === window.__workspaceBoard`), true, `${game.id}: preferences remounted board`)
    // React removes the dialog before its passive cleanup restores focus.
    await waitFor(`document.activeElement === document.querySelector('button[aria-label="Display and accessibility preferences"]')`, `${game.id}: preferences focus restored`)
    await pause(40)
    await click('.zen-game-shell__header a[href="/"]')
    await homeReady()
    if (game.resume) {
      await waitFor(`!!document.querySelector(${JSON.stringify(`.zen-game-card--${game.id.replace('-','')} a.zen-game-button--primary`)})`)
      await click(`.zen-game-card--${game.id.replace('-','')} a.zen-game-button--primary`)
    } else {
      assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(`.zen-game-card--${game.id.replace('-','')} .zen-game-button--primary`)})`),false)
      await click(`.zen-game-card a[href="${game.path}"]`)
    }
    await waitFor(`!!document.querySelector(${JSON.stringify(game.selector)})`)
    if (game.resume) {
      const restored=await storeOperation('gameSaves',game.id)
      assert.equal(restored.sessionId,seed.sessionId)
      assert.notDeepEqual(restored.state,seed.state,`${game.id}: real move was not saved`)
      assert.deepEqual(await storeOperation('statistics',game.id),expectedStatistics)
      if(game.id==='sudoku')assert.ok(await evaluate(`[...document.querySelectorAll('.sudoku-board [role=gridcell]')][${seed.state.values.indexOf(0)}].textContent.trim()==='1'`))
      if(game.id==='freecell')assert.equal(restored.state.cells[0].id,seed.state.tableau[0].at(-1).id)
      if(game.id==='pairs')assert.equal(restored.state.matchedPairIds.length,seed.state.matchedPairIds.length+1)
      if(game.id==='word-search')assert.equal(restored.state.foundWords.length,seed.state.foundWords.length+1)
      if(game.id==='fifteen')assert.equal(restored.state.moves,seed.state.moves+1)
      if(game.id==='mahjong')assert.equal(restored.state.moves,seed.state.moves+1)
    }
    await evaluate('history.back()');await homeReady();await evaluate('history.forward()')
    await waitFor(`!!document.querySelector(${JSON.stringify(game.selector)})`)
    await send('Page.reload');await waitFor(`!!document.querySelector(${JSON.stringify(game.selector)})`)
    await navigate(game.path);await waitFor(`!!document.querySelector(${JSON.stringify(game.selector)})`)
    assert.equal(await evaluate(`document.querySelector('h1').textContent`),game.heading)
    console.log(`PASS ${game.path}: hydration, named controls, mobile widths, gameplay, Home, history, refresh${game.resume?', existing save/Continue/statistics':''}`)
  }
  for (const page of utilityCases) {
    await navigate(page.path)
    await waitFor(`history.state?.zenplayNavigationVersion===2 && document.querySelector('h1')?.textContent===${JSON.stringify(page.runtimeHeading ?? page.heading)} && !document.body.innerText.includes(${JSON.stringify(`Loading ${page.heading}…`)})`)
    assert.equal(await evaluate(`document.querySelectorAll('h1').length`),1)
    assert.equal(await evaluate(`document.querySelector('meta[name=robots]').content`),'noindex,follow')
    assert.equal(await evaluate(`!!document.getElementById('zenplay-structured-data')`),false)
    await send('Page.reload')
    await waitFor(`history.state?.zenplayNavigationVersion===2 && document.querySelector('h1')?.textContent===${JSON.stringify(page.runtimeHeading ?? page.heading)} && !document.body.innerText.includes(${JSON.stringify(`Loading ${page.heading}…`)})`)
  }
  await navigate('/games/solitaire/');await gameReady()

  // Give the slice a valid save/statistics/preferences from the pre-M20 formats.
  const fixture = await evaluate(`(() => {
    const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'], suits=['clubs','diamonds','hearts','spades']
    const deck=suits.flatMap(suit=>ranks.map(rank=>({id:suit+'-'+rank,rank,suit,faceUp:true})))
    const take=(rank,suit)=>deck.splice(deck.findIndex(card=>card.rank===rank&&card.suit===suit),1)[0]
    const gameState={tableau:[[],[],[],[],[],[],[]],foundations:[[],[],[],[]],waste:[],stock:[],history:[]}
    gameState.tableau[0]=[...ranks].reverse().map((rank,i)=>take(rank,i%2?'hearts':'spades'))
    gameState.tableau[2]=[take('A','clubs')];gameState.tableau[3]=[take('10','clubs')];gameState.waste=[take('9','diamonds')]
    gameState.stock=deck.map(card=>({...card,faceUp:false}))
    return {schemaVersion:1,gameId:'solitaire',sessionId:'m20b1-existing-save',createdAt:'2026-11-16T12:00:00.000Z',updatedAt:'2026-11-16T12:00:00.000Z',state:{gameState,drawMode:'one'}}
  })()`)
  await storeOperation('gameSaves', null, fixture)
  const statistics = { schemaVersion: 1, gameId: 'solitaire', gamesStarted: 7, gamesCompleted: 3, totalMoves: 12, bestMoves: 4, lastCompletedSessionId: 'pre-m20', completionBreakdown: {} }
  await storeOperation('statistics', null, statistics)
  const preferences = await evaluate(`(() => {
    const value=JSON.parse(localStorage.getItem('zenplay-settings'))
    value.settings={...value.settings,theme:'light',uiScale:'large',gamePieceScale:'large',highContrast:true,reducedMotion:true}
    const raw=JSON.stringify(value);localStorage.setItem('zenplay-settings',raw)
    localStorage.setItem('zenplay-local-profile',JSON.stringify({schemaVersion:1,profileId:'m20b1-local',displayName:'Local fixture',createdAt:'2026-11-16T12:00:00.000Z',favouriteGameId:'solitaire',visibility:'private'}))
    return value.settings
  })()`)
  await send('Page.reload')
  await gameReady()
  assert.equal((await readSave()).sessionId, fixture.sessionId)
  assert.deepEqual(await storeOperation('statistics', 'solitaire'), statistics)
  assert.deepEqual(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings`), preferences)
  assert.ok(await evaluate(`document.documentElement.classList.contains('high-contrast') && document.documentElement.classList.contains('reduced-motion')`))
  assert.equal(await evaluate(`document.querySelector('.zen-solitaire-table').getBoundingClientRect().top < innerHeight / 2`), true)

  // Delay transaction-completion notifications to exercise queued writes rather
  // than only waiting for already-saved positions before navigation.
  await evaluate(`(() => {
    const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')
    Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...descriptor,set(handler){
      descriptor.set.call(this, this.mode==='readwrite' && this.objectStoreNames.contains('gameSaves')
        ? function(event){setTimeout(()=>handler.call(this,event),250)} : handler)
    }})
  })()`)
  await click('button[aria-label^="Stock,"]')
  await pause(40)
  await click('button[aria-label^="Stock,"]')
  await pause(40)
  await click('a[aria-label="Back to Games"]')
  await homeReady()
  await evaluate(`[...document.querySelectorAll('a')].find(x => x.textContent === 'Continue Solitaire').click()`)
  await gameReady()
  await pause(800)
  const afterPending = await readSave()
  assert.equal(afterPending.sessionId, fixture.sessionId)
  assert.equal(afterPending.state.gameState.history.length, 2, 'Both queued stock moves must survive Home/Continue')
  assert.equal(afterPending.state.gameState.waste.length, 3)
  assert.ok(await evaluate(`[...document.querySelectorAll('.zen-game-stat')].some(x => x.textContent === 'Moves 2')`), 'The resumed board must agree with the latest saved position')
  assert.deepEqual(await storeOperation('statistics', 'solitaire'), statistics)
  assert.deepEqual(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings`), preferences)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-local-profile')).profileId`), 'm20b1-local')
  console.log('PASS pre-M20 saves, statistics, accessibility/profile storage and pending writes through Home/Continue')

  const point = (selector) => evaluate(`(() => {const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+10}})()`)
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 })
  const source = await point('[data-solitaire-drop="tableau:0"] .zen-card-draggable')
  const destination = await point('[data-solitaire-drop="tableau:1"]')
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...source, id: 1 }] })
  for (let i = 1; i <= 8; i++) {
    await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: source.x + (destination.x - source.x) * i / 8, y: source.y + (destination.y - source.y) * i / 8, id: 1 }] })
  }
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await waitFor(`[...document.querySelectorAll('.zen-game-stat')].some(x=>x.textContent==='Moves 3')`, 'touch-dragged stack')
  await pause(350)
  assert.equal((await readSave()).state.gameState.tableau[1].length, 13)
  assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth`))
  console.log('PASS mobile-emulated touch drag and large-piece page width')

  await send('Emulation.setTouchEmulationEnabled', { enabled: false })
  const mouseSource = await point('[data-solitaire-drop="tableau:1"] .zen-card-draggable')
  const mouseDestination = await point('[data-solitaire-drop="tableau:0"]')
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...mouseSource })
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouseSource, button: 'left', buttons: 1, clickCount: 1 })
  for (let i = 1; i <= 8; i++) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouseSource.x+(mouseDestination.x-mouseSource.x)*i/8, y: mouseSource.y+(mouseDestination.y-mouseSource.y)*i/8, button: 'left', buttons: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouseDestination, button: 'left', buttons: 0, clickCount: 1 })
  await waitFor(`[...document.querySelectorAll('.zen-game-stat')].some(x=>x.textContent==='Moves 4')`, 'mouse-dragged stack')
  await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Undo').click()`)
  await waitFor(`[...document.querySelectorAll('.zen-game-stat')].some(x=>x.textContent==='Moves 3')`, 'Undo after mouse drag')
  await pause(350)
  assert.equal((await readSave()).state.gameState.tableau[1].length, 13)
  for (const [width,height] of [[844,390],[640,450],[320,225]]) {
    // 1280px-wide desktop at 200%/400% zoom has 640px/320px CSS viewports.
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
    assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth`), `landscape/zoom overflow at ${width}`)
    assert.ok(await evaluate(`[...document.querySelectorAll('.zen-game-shell__header > .zen-game-button, .zen-game-help > summary')].every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44})`), `header controls at ${width}`)
    await evaluate(`document.querySelector('button[aria-label="Display and accessibility preferences"]').focus()`)
    await click('button[aria-label="Display and accessibility preferences"]')
    await waitFor(`!!document.querySelector('[role=dialog]')`)
    assert.ok(await evaluate(`(()=>{const d=document.querySelector('[role=dialog]');const close=[...d.querySelectorAll('button')].find(x=>x.textContent==='Return to game');close.scrollIntoView();return close.getBoundingClientRect().bottom<=innerHeight})()`), `zoomed dialog close at ${width}`)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await waitFor(`!document.querySelector('[role=dialog]')`)
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
  console.log('PASS mouse drag/Undo, landscape, 200%/400% CSS viewport reflow and scrollable preferences')

  // Native modifiers must leave the current SPA screen alone. Cancellation of
  // default here avoids opening extra tabs; a separate fresh entry tests new-tab semantics.
  await click('a[aria-label="Back to Games"]')
  await homeReady()
  for (const modifiers of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    assert.equal(await evaluate(`(() => {
      const link=document.querySelector('a[href="/games/solitaire/"]')
      const event=new MouseEvent('click',{bubbles:true,cancelable:true,...${JSON.stringify(modifiers)}})
      let prevented
      document.addEventListener('click', event => { prevented=event.defaultPrevented;event.preventDefault() }, {once:true})
      link.dispatchEvent(event)
      return prevented
    })()`), false)
    assert.equal(await evaluate('location.pathname'), '/')
  }
  // Legacy root entries hydrate Home first, then restore without a mismatch.
  await evaluate(`history.replaceState({foreignKey:7,zenplayNavigation:{screen:'game',gameId:'solitaire'}},'', '/')`)
  await send('Page.reload')
  await gameReady()
  assert.equal(await evaluate('location.pathname'), '/games/solitaire/')
  assert.equal(await evaluate('history.state.foreignKey'), 7)
  assert.equal(await evaluate('history.state.zenplayNavigationVersion'), 2)
  console.log('PASS modifier handling and legacy root-history migration with unrelated state retained')

  await click('a[aria-label="Back to Games"]'); await homeReady()
  await click('.zp-site-menu>summary')
  await click('.zp-site-menu a[href="/profile/"]')
  await waitFor(`location.pathname==='/profile/' && document.querySelector('h1')?.textContent==='Profile' && !document.getElementById('zenplay-structured-data')`)
  await click('.zp-site-menu>summary')
  await click('.zp-site-menu a[href="/support/"]')
  await waitFor(`location.pathname==='/support/' && document.querySelector('h1')?.textContent==='Keep a good thing going.'`)
  assert.equal(await evaluate(`document.querySelector('meta[name=robots]').content`),'noindex,follow')
  await click('.zp-support > a[href="/profile/"]')
  await waitFor(`location.pathname==='/profile/'`)
  await click('a[aria-label="Back to Games"]'); await homeReady()
  await evaluate(`document.documentElement.dataset.indexing='noindex'`)
  await click('.zen-game-card a[href="/games/sudoku/"]')
  await waitFor(`location.pathname==='/games/sudoku/' && !!document.querySelector('.sudoku-board')`)
  assert.equal(await evaluate(`document.querySelector('meta[name=robots]').content`),'noindex,follow')
  assert.equal(await evaluate(`document.querySelector('meta[property="og:url"]').content`),'https://playadfree.games/games/sudoku/')
  await click('.zen-game-shell__header a[href="/"]'); await homeReady()
  await send('Page.reload'); await homeReady()
  await navigate('/unknown-game-page/')
  await waitFor(`document.querySelector('h1')?.textContent==='Page not found'`)
  assert.equal(await evaluate(`!!document.querySelector('link[rel=canonical]')`),false)
  await navigate('/'); await homeReady()
  console.log('PASS live utility metadata/links, preview noindex retention and actual unknown-page rendering')

  // Home-only installation must cache the final game document and game chunks.
  await homeReady()
  // Reset only worker/cache data in this fixture profile, retaining local saves.
  await evaluate(`(async () => {
    await Promise.all((await navigator.serviceWorker.getRegistrations()).map(r=>r.unregister()))
    await Promise.all((await caches.keys()).map(key=>caches.delete(key)))
  })()`)
  await send('Page.reload')
  await homeReady()
  await waitFor(`navigator.serviceWorker.getRegistration().then(r => !!r?.active)`, 'active service worker')
  await send('Page.reload')
  await homeReady()
  await waitFor(`!!navigator.serviceWorker.controller`, 'controlling service worker')
  assert.ok(await evaluate(`(async () => {
    for (const name of await caches.keys()) {
      const cache=await caches.open(name)
      const request=(await cache.keys()).find(key=>new URL(key.url).pathname==='/games/solitaire/index.html')
      if (request) return (await (await cache.match(request)).text()).includes('Only a King may start an empty column')
    }
    return false
  })()`))
  for (const game of gameCatalogue) {
    // Large artwork must not be downloaded by ordinary gameplay/precache. Warm
    // one icon on demand to verify that installed artwork remains usable offline.
    for (const icon of [game.identity.icons.pwa512, game.identity.icons.maskable512]) assert.equal(await evaluate(`caches.match(${JSON.stringify(icon)}).then(Boolean)`), false)
  }
  assert.equal(await evaluate(`fetch('/icons/games/solitaire/icon-512.png').then(r=>r.ok)`), true)
  await waitFor(`caches.match('/icons/games/solitaire/icon-512.png').then(Boolean)`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  assert.equal(await evaluate(`fetch('/icons/games/solitaire/icon-512.png').then(r=>r.ok)`), true)
  for (const page of [...gameCases,...utilityCases]) {
    await navigate(page.path)
    await waitFor(`history.state?.zenplayNavigationVersion===2 && document.querySelector('h1')?.textContent===${JSON.stringify(page.runtimeHeading ?? page.heading)} && !document.body.innerText.includes(${JSON.stringify(`Loading ${page.heading}…`)})`)
    if(page.selector) await waitFor(`!!document.querySelector(${JSON.stringify(page.selector)})`)
    await verifyIdentity(page.path)
    const identity = gameCatalogue.find(game=>game.target===page.path)?.identity
    if (identity) {
      assert.equal(await evaluate(`fetch(${JSON.stringify(identity.manifest)}).then(r=>r.json()).then(m=>m.start_url)`), page.path)
      for (const icon of [identity.icons.pwa192,identity.icons.maskable192]) assert.equal(await evaluate(`fetch(${JSON.stringify(icon)}).then(r=>r.ok)`), true)
    }
    assert.equal(await evaluate(`document.querySelectorAll('h1').length`),1)
    assert.equal(await evaluate(`document.querySelectorAll('main').length`),1)
    assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth`))
    await send('Page.reload')
    await waitFor(`history.state?.zenplayNavigationVersion===2 && document.querySelector('h1')?.textContent===${JSON.stringify(page.runtimeHeading ?? page.heading)} && !document.body.innerText.includes(${JSON.stringify(`Loading ${page.heading}…`)})`)
    if(page.selector) await waitFor(`!!document.querySelector(${JSON.stringify(page.selector)})`)
    await send('Page.navigate',{url:`${origin}${page.path.slice(0,-1)}?source=offline`})
    await waitFor(`location.pathname===${JSON.stringify(page.path)} && history.state?.zenplayNavigationVersion===2`)
  }
  await navigate('/');await homeReady();await send('Page.reload');await homeReady()
  await navigate('/games/solitaire/');await gameReady()
  assert.equal((await readSave()).sessionId,fixture.sessionId)
  console.log(`PASS offline Home, eight games, ${utilityCases.length} utilities, reloads and every known query/alias after Home-only setup`)
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })

  assert.equal(await evaluate(`fetch('/__m20-private.json').then(r=>r.json()).then(data=>data.privateFixture)`),true)
  assert.equal(await evaluate(`caches.match('/__m20-private.json').then(Boolean)`),false)
  workerVersion = 2
  await evaluate(`window.__m20Waiting = true; navigator.serviceWorker.getRegistration().then(r=>r.update())`)
  await waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.waiting)`, 'new worker waits during play')
  await pause(300)
  assert.equal(await evaluate(`window.__m20Waiting`), true)
  assert.equal(await evaluate(`!![...document.querySelectorAll('button')].find(x=>x.textContent==='Update now')`), false)
  await click('a[aria-label="Back to Games"]')
  await homeReady()
  await waitFor(`!![...document.querySelectorAll('button')].find(x=>x.textContent==='Update now')`, 'user-controlled update prompt')
  await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent==='Later').click()`)
  assert.equal(await evaluate(`navigator.serviceWorker.getRegistration().then(r=>!!r?.waiting)`), true)
  await send('Page.reload')
  await homeReady()
  await waitFor(`!![...document.querySelectorAll('button')].find(x=>x.textContent==='Update now')`)
  await evaluate(`window.__m20BeforeUpdate=true;[...document.querySelectorAll('button')].find(x=>x.textContent==='Update now').click()`)
  await waitFor(`!window.__m20BeforeUpdate && !!document.querySelector('#home-title')`, 'accepted update reload')
  await homeReady()
  await waitFor(`!![...document.querySelectorAll('a')].find(x=>x.textContent==='Continue Solitaire')`)
  await evaluate(`[...document.querySelectorAll('a')].find(x=>x.textContent==='Continue Solitaire').click()`)
  await gameReady()
  assert.equal((await readSave()).sessionId, fixture.sessionId)
  assert.deepEqual(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings`), preferences)
  console.log('PASS waiting worker: no active-game reload, Later, explicit Update now and retained local data')

  const screenshot = resolve('node_modules/.tmp/m21b1-accessibility.png')
  if (screenshots) await writeFile(screenshot, Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64'))
  assert.deepEqual(errors, [], 'Browser runtime exceptions')
  assert.deepEqual(consoleWarnings, [], 'Browser console/hydration warnings')
  console.log(JSON.stringify({ browser: await send('Browser.getVersion'), viewport: '390×844', runtimeErrors: errors, consoleWarnings, screenshot: screenshots ? screenshot : null, disposableProfile: profile }, null, 2))
} catch (error) {
  console.error(JSON.stringify({ runtimeErrors: errors, consoleWarnings }))
  if (socket?.readyState === WebSocket.OPEN) {
    console.error(await evaluate(`JSON.stringify({activeElement:document.activeElement?.outerHTML})`))
    console.error(await evaluate(`JSON.stringify([...document.querySelectorAll('.zen-game-shell__header, .zen-game-shell__header > *, .zen-game-help__content, .zen-game-stage')].map(x=>({tag:x.tagName,class:x.className,open:x.open,display:getComputedStyle(x).display,rect:{top:x.getBoundingClientRect().top,width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height}})))`))
    if (screenshots) await writeFile(resolve('node_modules/.tmp/m21b1-failure.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64'))
  }
  throw error
} finally {
  await closeBrowserConnection(socket, browser)
  await new Promise((done) => server.httpServer.close(done))
  // Leave the uniquely named disposable profile in the OS temporary directory.
  // It contains fixture-only local data and is never reused by this runner.
}
