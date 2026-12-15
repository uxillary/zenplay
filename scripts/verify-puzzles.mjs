// ZP05B: existing Edge/CDP tooling, real gestures, four optional final captures.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { WORD_SEARCH_PUZZLES } from '../src/games/wordSearch/model/puzzles.ts'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

const dev = process.env.ZENPLAY_PUZZLES_DEV === '1'
const wordSearchOnly = process.argv.includes('--word-search-only')
const games = wordSearchOnly ? ['word-search'] : ['sudoku','word-search']
const server = dev ? await createServer({server:{host:'127.0.0.1',port:0}}) : await preview({build:{outDir:process.env.ZENPLAY_TEST_BUILD_DIR || 'dist'},preview:{host:'127.0.0.1',port:0}})
if (dev) await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, viewport, evaluate, waitFor, send, click, clickText } = browser
const output = new URL(process.env.ZENPLAY_PUZZLES_EVIDENCE || '../planning/zenplay-2/evidence/zp05b/', import.meta.url)
await mkdir(output,{recursive:true})
const checks = [], measurements = [], captures = []
const capture = async name => {
  const requested=process.env.ZENPLAY_PUZZLE_CAPTURES
  if(!requested||requested==='0'||(requested!=='1'&&!requested.split(',').includes(name)))return
  await evaluate(`(async()=>{await document.fonts.ready;await Promise.allSettled(document.getAnimations().filter(a=>a.effect?.getComputedTiming().endTime!==Infinity).map(a=>a.finished))})()`)
  const file=`${name}.png`;await browser.screenshot(new URL(file,output));captures.push(file)
}
const ready = game => waitFor(`!!document.querySelector('${game === 'sudoku' ? '.sudoku-board' : '.word-search-grid'}')`)
const preferences = async (game, options = {}) => {
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,...options}))})`)
  await navigate(`${origin}/games/${game}/`); await ready(game)
}
const stored = (game, store = 'gameSaves') => evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result;const q=d.transaction('${store}').objectStore('${store}').get('${game}');q.onsuccess=()=>{d.close();done(q.result)}}})`)
const savedWordCount = count => waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result;const q=d.transaction('gameSaves').objectStore('gameSaves').get('word-search');q.onsuccess=()=>{d.close();done(q.result?.state.foundWords.length===${count})}}})`)
const wordSave = async (puzzle, foundWords = []) => {
  await navigate(origin)
  const now = new Date().toISOString()
  const save = {schemaVersion:1,gameId:'word-search',sessionId:`zp05b-${puzzle.id}-${Date.now()}`,createdAt:now,updatedAt:now,state:{puzzleId:puzzle.id,foundWords}}
  await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result;const t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(save)});t.oncomplete=()=>{d.close();done(true)}}})`)
  await navigate(`${origin}/games/word-search/`); await ready('word-search')
  return save
}
const key = async (key, code = key) => {
  const windowsVirtualKeyCode = {Enter:13,Escape:27,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40}[key] ?? key.toUpperCase().charCodeAt(0)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode})
}
const point = async cell => browser.point(`[data-word-cell="${cell.row*8+cell.column}"]`)
const trace = async (cells, touch = false, cancel = false) => {
  const points = []
  for (const cell of cells) points.push(await point(cell))
  if (touch) await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...points[0],id:1}]})
  else await send('Input.dispatchMouseEvent',{type:'mousePressed',...points[0],button:'left',clickCount:1})
  for (const p of points.slice(1)) {
    if (touch) await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,id:1}]})
    else await send('Input.dispatchMouseEvent',{type:'mouseMoved',...p,button:'left',buttons:1})
  }
  await waitFor(`!!document.querySelector('.word-search-trail--active')`)
  await waitFor(`document.querySelector('.word-search-selection')?.getAttribute('aria-label') === 'Selected letters: ' + ${JSON.stringify(cells.map(c=>c.row*8+c.column))}.map(i=>document.querySelector('[data-word-cell="'+i+'"]').textContent.trim()).join(' ')`)
  if (touch) await send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
  else await send('Input.dispatchMouseEvent',{type:'mouseReleased',...points.at(-1),button:'left',clickCount:1})
}
const geometry = async (game,w,h) => {
  await viewport(w,h)
  const result = await evaluate(`(()=>{const e=document.querySelector('${game==='sudoku'?'.sudoku-board':'.word-search-grid'}'),r=e.getBoundingClientRect(),s=document.querySelector('.puzzle-sheet');return {page:document.documentElement.scrollWidth,width:innerWidth,board:{x:r.x,right:r.right,w:r.width,h:r.height},sheet:{scroll:s.scrollWidth,client:s.clientWidth},font:getComputedStyle(e.querySelector('button')).fontSize,pad:[...document.querySelectorAll('.sudoku-number-button')].map(n=>{const r=n.getBoundingClientRect();return [r.width,r.height]})}})()`)
  assert.ok(result.page <= w+1, JSON.stringify({game,w,h,...result}))
  assert.ok(result.sheet.scroll <= result.sheet.client+1, JSON.stringify(result))
  assert.ok(result.board.x>=8 && result.board.right<=w-8,JSON.stringify(result))
  assert.ok(Math.abs(result.board.w-result.board.h)<1,JSON.stringify(result))
  assert.ok(result.pad.every(([w,h])=>w>=44&&h>=44),JSON.stringify(result))
  if(game==='sudoku' && w===1280) assert.equal(await evaluate(`getComputedStyle(document.querySelector('.sudoku-number-pad')).gridTemplateColumns.split(' ').length`),3,'Desktop keypad retains three columns')
  measurements.push({game,w,h,...result})
}
try {
  await navigate(origin)
  for (const game of games) {
    for (const theme of ['light','dark']) {
      await preferences(game,{theme})
      for (const [w,h] of [[320,740],[390,844],[768,1024],[1280,900],[844,390]]) await geometry(game,w,h)
    }
    await preferences(game,{uiScale:'extra-large',gamePieceScale:'large',highContrast:true,reducedMotion:true,handedness:'left'})
    await geometry(game,320,1000)
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale',4)`)
    await geometry(game,320,1000)
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    await viewport(390,844)
    await click('button[aria-label="Display and accessibility preferences"]')
    await waitFor(`!!document.querySelector('dialog:modal')`)
    await key('Escape')
    assert.equal(await evaluate(`document.activeElement.getAttribute('aria-label')`),'Display and accessibility preferences')
    const cell = game==='sudoku'?'.sudoku-cell':'.word-search-cell'
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('${cell}')).animationName`),'none')
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]})
    assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('${cell}')).color`),'rgba(0, 0, 0, 0)')
    await send('Emulation.setEmulatedMedia',{features:[]})
  }
  checks.push(wordSearchOnly ? 'Word Search: both themes at 320/390/768/1280 and landscape; safe square grid, enlarged text/large pieces/contrast/reduced motion/forced colours and modal focus' : 'Both themes: 320/390/768/1280 and 844×390 landscape; square boards, safe margins, no page/sheet clipping, ≥44px number keys; enlarged text up to 400%, large pieces, high contrast, reduced motion, forced colours, modal focus return')
  console.log('PASS puzzle geometry and accessibility')

  if(!wordSearchOnly) {
  await preferences('sudoku')
  await viewport(390,844)
  const before = await stored('sudoku')
  const empty = before.state.values.findIndex(v=>v===0)
  await click(`.sudoku-cell[aria-label^="Row ${Math.floor(empty/9)+1}, column ${empty%9+1},"]`,true)
  const count = await evaluate(`document.querySelector('[aria-label="Enter 1"]').getAttribute('aria-description')`)
  await click('[aria-label="Enter 1"]',true)
  await waitFor(`document.querySelectorAll('.sudoku-cell')[${empty}].textContent==='1'`)
  assert.notEqual(await evaluate(`document.querySelector('[aria-label="Enter 1"]').getAttribute('aria-description')`),count)
  await clickText('Undo',true)
  await clickText('Notes',true)
  await click('[aria-label="Toggle note 2"]',true)
  assert.match(await evaluate(`document.querySelectorAll('.sudoku-cell')[${empty}].getAttribute('aria-label')`),/notes 2/)
  await click('[aria-label="Erase"]',true)
  await clickText('Undo',true)
  await clickText('Hint',true)
  assert.ok(await evaluate(`document.querySelector('.sudoku-hinted-cell').getAttribute('aria-selected')==='true'`))
  await click('.sudoku-difficulty',true); await click('button[aria-label="Hard"]',true); await key('Escape')
  assert.equal((await stored('sudoku')).sessionId,before.sessionId)
  checks.push('Sudoku touch entry, reliable remaining counts, Notes/Erase/Undo, Hint selects its cell, difficulty cancel retains session')
  console.log('PASS Sudoku controls')
  }

  await preferences('word-search')
  await viewport(1280,900)
  const directions = new Map()
  for (const p of WORD_SEARCH_PUZZLES) for (const w of p.words) {
    for (const cells of [w.cells,[...w.cells].reverse()]) {
      const direction = `${Math.sign(cells[1].row-cells[0].row)},${Math.sign(cells[1].column-cells[0].column)}`
      if (!directions.has(direction)) directions.set(direction,{p,w,cells})
    }
  }
  assert.equal(directions.size,8)
  for (const [direction,{p,w,cells}] of directions) {
    await wordSave(p)
    await trace(cells)
    await waitFor(`!!document.querySelector('[data-found-trail="${w.word}"]')`)
    assert.equal(await evaluate(`document.querySelectorAll('.word-search-word--found').length`),1)
    console.log(`PASS mouse direction ${direction}: ${w.word}`)
  }
  await viewport(390,844)
  const p = WORD_SEARCH_PUZZLES[0]
  await wordSave(p)
  const saved = await stored('word-search')
  const firstIndex=p.words[0].cells[0].row*8+p.words[0].cells[0].column
  await click(`[data-word-cell="${firstIndex}"]`,true)
  assert.equal(await evaluate(`document.querySelector('.word-search-selection').textContent.replace('Selected letters','').trim()`),p.grid.flat()[firstIndex])
  assert.match(await evaluate(`document.querySelector('.word-search-feedback [role=status]').textContent`),/Choose the last letter/)
  await click('button[aria-label="Clear selection"]',true)
  assert.equal(await evaluate(`!!document.querySelector('.word-search-selection')`),false)
  assert.ok(await evaluate(`document.activeElement.matches('[data-word-cell]')`),'Clear returns keyboard focus to the grid')
  assert.equal((await stored('word-search')).sessionId,saved.sessionId)
  await clickText('Hint',true)
  assert.ok(await evaluate(`!!document.querySelector('.word-search-cell--hint')`))
  await click('button[aria-label="Dismiss hint"]',true)
  assert.equal(await evaluate(`!!document.querySelector('.word-search-cell--hint')`),false)
  await clickText('New Puzzle',true)
  assert.equal(await evaluate(`document.querySelectorAll('.word-search-theme-choice').length`),6)
  assert.equal(await evaluate(`document.querySelectorAll('[data-puzzle-id]').length`),12)
  await capture('word-search-themes')
  await viewport(320,1000)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale',4)`)
  assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1 && document.querySelector('dialog:modal').scrollWidth<=document.querySelector('dialog:modal').clientWidth+1`),'Theme picker reflows at enlarged text')
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  await viewport(390,844)
  await clickText('Keep current puzzle',true)
  assert.equal((await stored('word-search')).sessionId,saved.sessionId)
  await trace(p.words[0].cells,true,true)
  await waitFor(`!document.querySelector('.word-search-trail--active')`)
  assert.equal(await evaluate(`document.querySelectorAll('[data-found-trail],.word-search-trail--active').length`),0)
  await trace([...p.words[0].cells].reverse(),true)
  await waitFor(`!!document.querySelector('[data-found-trail="${p.words[0].word}"]')`)
  // A released pointer outside this board must never submit the last hovered word.
  const a = await point(p.words[1].cells[0]), b = await point(p.words[1].cells.at(-1))
  await send('Input.dispatchMouseEvent',{type:'mousePressed',...a,button:'left',clickCount:1})
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',...b,button:'left',buttons:1})
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1,button:'left',buttons:1})
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:1,y:1,button:'left',clickCount:1})
  await waitFor(`!document.querySelector('.word-search-trail--active')`)
  assert.equal(await evaluate(`document.querySelectorAll('[data-found-trail]').length`),1)
  const word = p.words[1]
  await click(`[data-word-cell="${word.cells[0].row*8+word.cells[0].column}"]`,true)
  await click(`[data-word-cell="${word.cells.at(-1).row*8+word.cells.at(-1).column}"]`,true)
  await waitFor(`document.querySelectorAll('[data-found-trail]').length===2`)
  // Keyboard endpoint selection preserves focus and supports reverse direction.
  const keyboard = p.words[2]
  await evaluate(`document.querySelector('[data-word-cell="${keyboard.cells.at(-1).row*8+keyboard.cells.at(-1).column}"]').focus()`)
  await key('Enter')
  for (let i=keyboard.cells.length-2;i>=0;i--) {
    const prev=keyboard.cells[i+1],next=keyboard.cells[i]
    if(next.row!==prev.row) await key(next.row>prev.row?'ArrowDown':'ArrowUp')
    if(next.column!==prev.column) await key(next.column>prev.column?'ArrowRight':'ArrowLeft')
  }
  await key('Enter')
  await waitFor(`document.querySelectorAll('[data-found-trail]').length===3`)
  await savedWordCount(3)
  await navigate(`${origin}/games/word-search/`);await ready('word-search')
  assert.equal((await stored('word-search')).sessionId,saved.sessionId)
  assert.equal(await evaluate(`document.querySelectorAll('[data-found-trail]').length`),3)
  checks.push('All eight mouse tracing directions; reversed touch drag, touch cancellation, outside-board release, tap endpoints, keyboard arrows/Enter, reload with same schema-1 session and found trails')
  console.log('PASS touch, cancellation, tap, keyboard and save continuity')

  const overlap = WORD_SEARCH_PUZZLES.flatMap(p=>p.words.flatMap((a,i)=>p.words.slice(i+1).filter(b=>a.cells.some(c=>b.cells.some(d=>c.row===d.row&&c.column===d.column))).map(b=>({p,a,b})))).at(0)
  assert.ok(overlap)
  await wordSave(overlap.p,[overlap.a.word])
  await trace(overlap.b.cells,true)
  const shared=overlap.a.cells.find(c=>overlap.b.cells.some(d=>c.row===d.row&&c.column===d.column))
  const label=await evaluate(`document.querySelector('[data-word-cell="${shared.row*8+shared.column}"]').getAttribute('aria-label')`)
  assert.ok(label.includes(overlap.a.word)&&label.includes(overlap.b.word),label)
  assert.equal(await evaluate(`document.querySelectorAll('[data-found-trail]').length`),2)
  const endSave = await wordSave(p,p.words.slice(0,-1).map(w=>w.word))
  await trace(p.words.at(-1).cells,true)
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion:modal')`)
  await waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result;const q=d.transaction('statistics').objectStore('statistics').get('word-search');q.onsuccess=()=>{d.close();done(q.result?.lastCompletedSessionId===${JSON.stringify(endSave.sessionId)})}}})`)
  assert.equal(await stored('word-search'),undefined)
  const stats=await stored('word-search','statistics')
  await navigate(origin)
  assert.equal((await stored('word-search','statistics')).gamesCompleted,stats.gamesCompleted)
  checks.push('Overlapping trails keep both paths and both accessible word labels; genuine final-word completion, saved-game removal and exactly one statistics update')
  console.log('PASS overlap and completion')

  if (!dev) {
    await preferences('word-search')
    await wordSave(p,[p.words[0].word])
    await waitFor(`navigator.serviceWorker.controller!==null`)
    const offlineSave=await stored('word-search')
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await navigate(`${origin}/games/word-search/`);await ready('word-search')
    await trace(p.words[1].cells,true)
    await waitFor(`document.querySelectorAll('[data-found-trail]').length===2`)
    await savedWordCount(2)
    await navigate(`${origin}/games/word-search/`);await ready('word-search')
    assert.equal((await stored('word-search')).sessionId,offlineSave.sessionId)
    assert.equal(await evaluate(`document.querySelectorAll('[data-found-trail]').length`),2)
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
    checks.push('Production service worker: real offline reload, touch word discovery, persistence and second reload')
    console.log('PASS Word Search offline reload, play and resume')
  }
  if(process.env.ZENPLAY_PUZZLE_CAPTURES) {
    for(const game of games) for(const [name,w,h,theme] of [['desktop',1280,900,'light'],['mobile',390,844,'dark']]) {
      if(process.env.ZENPLAY_PUZZLE_CAPTURES!=='1' && !process.env.ZENPLAY_PUZZLE_CAPTURES.split(',').includes(`${game}-${name}`)) continue
      await preferences(game,{theme})
      if(game==='word-search') await wordSave(p,[p.words[0].word,p.words[1].word])
      await viewport(w,h);await evaluate('window.scrollTo(0,0)')
      await capture(`${game}-${name}`)
    }
  }
  const errors=browser.events.filter(e=>e.method==='Runtime.exceptionThrown')
  assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,measurements,captures,errors},null,2))
  console.log(`PASS ZP05B; ${captures.length} captures; no runtime exceptions`)
} catch(error) {
  console.log('Failure context',await evaluate(`({url:location.href,width:innerWidth,scroll:scrollY,active:document.activeElement?.outerHTML.slice(0,300),dialog:!!document.querySelector('dialog'),button:document.querySelector('[aria-label="Display and accessibility preferences"]')?.getBoundingClientRect().toJSON()})`))
  throw error
} finally { browser.close();await server.close() }
