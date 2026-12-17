// Real isolated Edge and production worker. Three representative captures only.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { dailyDefinitions } from '../src/daily/catalogue.ts'
import { generateDailyState } from '../src/daily/generation.ts'
import { emptyProgression } from '../src/progression/model.ts'
import { seededRandom } from '../src/progression/challenges.ts'
import { createSolvedFifteenState, moveFifteenTile, isFifteenSolved, getFifteenManhattanDistance } from '../src/games/fifteen/model/engine.ts'
import { findSudokuPuzzle } from '../src/games/sudoku/model/puzzles.ts'
import { findWordSearchPuzzle } from '../src/games/wordSearch/model/puzzles.ts'

const server = await preview({ build: { outDir: process.env.ZENPLAY_TEST_BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { evaluate, navigate, click, clickText, waitFor, viewport, send } = browser
const output = new URL(process.env.ZENPLAY_EVIDENCE_DIR ?? '../planning/zenplay-2/evidence/zp07b/', import.meta.url)
await mkdir(output, { recursive: true })
const checks = [], captures = [], layouts = []
const day = '2026-12-14'
await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__dailyNow='${day}T23:59:00Z';window.__RealDate=Date;window.Date=class extends window.__RealDate{constructor(...args){super(...(args.length?args:[window.__dailyNow]))}static now(){return new window.__RealDate(window.__dailyNow).getTime()}}` })
const get = (store, key) => evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();done(q.result)};t.onabort=()=>fail(t.error)}})`)
const put = (store, key, value) => evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)},'readwrite');t.objectStore(${JSON.stringify(store)}).put(${JSON.stringify(value)}${key === null ? '' : ',' + JSON.stringify(key)});t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}})`)
const progress = () => get('progression', 'local')
const saved = definition => get('challengeSaves', definition.id)
const href = definition => `${origin}/daily/?${new URLSearchParams({ date: definition.calendarDate, game: definition.gameId, v: '1' })}`
const tableReady = () => waitFor(`document.querySelectorAll('[data-daily-game]').length===3 && !document.querySelector('.zp-daily-progress').textContent.includes('Opening')`)
const back = async () => { await click('dialog.zen-dialog--completion button:last-child', true); await tableReady() }
const recordDone = definition => waitFor(async () => Boolean((await progress())?.challenges[definition.id]))
const dismiss = async () => {
  for(let i=0;i<8;i++) { if(!await evaluate(`!!document.querySelector('[aria-label="Dismiss achievement"]')`)) break; await click('[aria-label="Dismiss achievement"]', true) }
}
const capture = async name => { const selected = process.env.ZENPLAY_DAILY_CAPTURES; if (selected === '0' || selected && selected !== 'all' && !selected.split(',').includes(name)) return; await browser.screenshot(new URL(name, output), true); captures.push(name) }
const layout = async width => {
  await viewport(width, 1000)
  const actual = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,targets:[...document.querySelectorAll('.zp-daily button:not(:disabled),.zp-daily a,.zp-daily input')].filter(e=>e.getClientRects().length).map(e=>({text:e.textContent,w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}))})`)
  assert.ok(actual.scroll <= width+1, JSON.stringify(actual))
  assert.ok(actual.targets.every(target=>target.h>=43), JSON.stringify(actual.targets.filter(target=>target.h<43)))
  layouts.push(actual)
}
const solvePairs = async definition => {
  const state = generateDailyState(definition)
  for (const pair of [...new Set(state.cards.map(card=>card.pairId))]) {
    for(const card of state.cards.filter(card=>card.pairId===pair)) await click(`.pairs-card:nth-child(${state.cards.indexOf(card)+1})`,true)
  }
  await recordDone(definition)
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion:modal')`)
}
const reverseFifteen = definition => {
  const random=seededRandom(definition.seed), path=[]
  let state=createSolvedFifteenState(), previous=-1
  const step=index=>{const empty=state.tiles.indexOf(null);path.push(empty);state=moveFifteenTile(state,index);previous=empty}
  for(let i=0;i<(definition.difficulty==='gentle'?20:40);i++) {
    const empty=state.tiles.indexOf(null)
    const candidates=state.tiles.flatMap((tile,index)=>tile!==null && Math.abs(Math.floor(index/4)-Math.floor(empty/4))+Math.abs(index%4-empty%4)===1 && index!==previous ? [index]:[])
    step(candidates[Math.floor(random()*candidates.length)])
  }
  while(isFifteenSolved(state)) {
    const empty=state.tiles.indexOf(null)
    step(state.tiles.findIndex((tile,index)=>tile!==null && Math.abs(Math.floor(index/4)-Math.floor(empty/4))+Math.abs(index%4-empty%4)===1 && index!==previous))
  }
  if(getFifteenManhattanDistance(state.tiles)<3) { state=createSolvedFifteenState();path.length=0;for(const index of [14,13,9])step(index) }
  assert.deepEqual(state.tiles,generateDailyState(definition).tiles)
  return path.reverse()
}
try {
  console.log('Daily browser: preparing prior-version local data')
  // Upgrade the actual prior database (V2) and progression schema (V1).
  await navigate(`${origin}/robots.txt`)
  const old = { ...emptyProgression('existing-player', '2026-12-10T10:00:00Z'), schemaVersion:1 }
  delete old.tables
  old.achievements['first-finish']={progress:1,unlockedAt:'2026-12-10T10:00:00Z'}
  old.entitlements['first-finish-mark']={unlockedAt:'2026-12-10T10:00:00Z',sourceAchievement:'first-finish'}
  await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local',2);r.onupgradeneeded=()=>{r.result.createObjectStore('gameSaves',{keyPath:'gameId'});r.result.createObjectStore('statistics',{keyPath:'gameId'});r.result.createObjectStore('progression')};r.onsuccess=()=>{const d=r.result,t=d.transaction('progression','readwrite');t.objectStore('progression').put(${JSON.stringify(old)},'local');t.oncomplete=()=>{d.close();done(true)}}})`)
  const ordinary = {}
  for (const game of ['sudoku','word-search','pairs','fifteen']) {
    const definition = Array.from({length:4},(_,i)=>dailyDefinitions(`2026-12-${10+i}`)).flat().find(item=>item.gameId===game)
    ordinary[game]={schemaVersion:1,gameId:game,sessionId:`ordinary-${game}`,state:generateDailyState(definition),createdAt:'2026-12-01T10:00:00Z',updatedAt:'2026-12-01T10:00:00Z'}
    await put('gameSaves',null,ordinary[game])
  }
  const statistics = {schemaVersion:1,gameId:'pairs',gamesStarted:7,gamesCompleted:3,totalMoves:30,bestMoves:8,lastCompletedSessionId:'existing',completionBreakdown:{easy:3}}
  await put('statistics',null,statistics)
  console.log('Daily browser: opening games room')
  await viewport(1440,1000);await navigate(origin)
  await waitFor(`!!document.querySelector('.zp-daily-entry__link')`)
  assert.match(await evaluate(`document.querySelector('.zp-daily-entry').textContent`),/0 of 3 complete/)
  await evaluate(`document.querySelector('.zp-daily-entry__link').focus()`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',text:'\r',windowsVirtualKeyCode:13})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  console.log('Daily browser: opening table')
  await tableReady()
  assert.equal(await evaluate(`document.querySelectorAll('[data-daily-state="ready"]').length`),3)
  await waitFor(`document.activeElement===document.querySelector('.zp-daily-heading h1')`)
  assert.equal(await evaluate('location.pathname'),'/daily/')
  assert.match(await evaluate(`document.querySelector('meta[name="robots"]').content`),/noindex/)
  await evaluate(`[...document.querySelectorAll('.zen-pwa-notice button')].find(button=>button.textContent==='Dismiss')?.click()`)
  for(const width of [320,390,768,1440])await layout(width)
  await capture('daily-table-desktop.png')
  checks.push('Home entry, genuine progress, private noindex route, date/illustrations, 320–1440 reflow and keyboard-sized controls')

  const definitions = dailyDefinitions(day), pairs=definitions.find(item=>item.gameId==='pairs'), sudoku=definitions.find(item=>item.gameId==='sudoku'), word=definitions.find(item=>item.gameId==='word-search')
  await navigate(href(pairs));await waitFor(`!!document.querySelector('.pairs-grid')`)
  await waitFor(async()=>Boolean(await saved(pairs)))
  const first=await saved(pairs)
  assert.deepEqual(first.state,generateDailyState(pairs))
  await click('.pairs-card',true)
  await waitFor(async()=>(await saved(pairs))?.state.revealedCardIds.length===1)
  const partial=await saved(pairs)
  await click('a[aria-label="Back to Daily Table"]',true);await tableReady()
  assert.match(await evaluate(`document.querySelector('[data-daily-game="pairs"] a').textContent`),/^Resume/)
  assert.equal(await evaluate(`document.querySelector('[data-daily-game="pairs"]').dataset.dailyState`),'saved')
  await navigate(href(pairs));await waitFor(`!!document.querySelector('.pairs-grid')`)
  assert.equal((await saved(pairs)).sessionId,partial.sessionId)
  assert.deepEqual((await saved(pairs)).state,partial.state)
  // Complete the already revealed pair, then the rest, using the seeded positions.
  const pairState=generateDailyState(pairs), firstPair=pairState.cards[0].pairId
  await click(`.pairs-card:nth-child(${pairState.cards.findIndex((card,index)=>index!==0&&card.pairId===firstPair)+1})`,true)
  for(const pair of [...new Set(pairState.cards.map(card=>card.pairId))].filter(pair=>pair!==firstPair))for(const card of pairState.cards.filter(card=>card.pairId===pair))await click(`.pairs-card:nth-child(${pairState.cards.indexOf(card)+1})`,true)
  await recordDone(pairs);await back();await dismiss()
  assert.equal(await evaluate(`document.querySelector('[data-daily-game="pairs"]').dataset.dailyState`),'complete')
  assert.equal((await progress()).schemaVersion,4)
  assert.equal((await progress()).achievements['first-finish'].unlockedAt,old.achievements['first-finish'].unlockedAt)
  assert.equal((await progress()).entitlements['first-finish-mark'].unlockedAt,old.entitlements['first-finish-mark'].unlockedAt)
  await viewport(390,844);await evaluate(`document.documentElement.classList.add('dark','reduced-motion')`)
  await capture('daily-table-phone-partial.png')
  await evaluate(`document.documentElement.classList.remove('dark','reduced-motion')`);await viewport(1440,1000)
  checks.push('Real seeded Pairs, exact separate save/resume, genuine completion, progression V1→V2 preserves timestamps/entitlement, partial table')

  await navigate(href(sudoku));await waitFor(`!!document.querySelector('.sudoku-board')`)
  await waitFor(async()=>Boolean(await saved(sudoku)))
  assert.equal((await saved(sudoku)).state.puzzleId,sudoku.contentId)
  const blanks=findSudokuPuzzle(sudoku.contentId).givens.filter(value=>value===0).length
  for(let i=0;i<blanks;i++) {
    await clickText('Hint',true)
    if(i<blanks-1)await waitFor(async()=>(await saved(sudoku))?.state.values.filter(value=>value===0).length===blanks-i-1)
  }
  await recordDone(sudoku);await back();await dismiss()
  await navigate(href(word));await waitFor(`!!document.querySelector('.word-search-grid')`)
  const wordPuzzle=findWordSearchPuzzle(word.contentId)
  for(const target of wordPuzzle.words) {
    for(const cell of [target.cells[0],target.cells.at(-1)]) await click(`[data-word-cell="${cell.row*8+cell.column}"]`,true)
  }
  await recordDone(word);await back();await dismiss()
  await waitFor(`!!document.querySelector('.zp-daily-finished')`)
  assert.equal(Object.keys((await progress()).tables).length,1)
  await capture('daily-table-complete.png')
  checks.push('Real Sudoku completion using available hints and Word Search endpoint selection; all three produce one completed-table receipt and cumulative achievements')

  await navigate(href(pairs));await waitFor(`!!document.querySelector('.pairs-grid')`)
  await waitFor(async()=>Boolean(await saved(pairs)))
  assert.notEqual((await saved(pairs)).sessionId,first.sessionId)
  assert.deepEqual((await saved(pairs)).state,generateDailyState(pairs))
  await solvePairs(pairs);await back();await dismiss()
  assert.equal((await progress()).challenges[pairs.id].attemptsCompleted,2)
  assert.equal(Object.keys((await progress()).tables).length,1)
  await navigate(origin);await waitFor(`document.querySelector('.zp-daily-entry')?.textContent.includes('3 of 3 complete')`)
  for(const [game,save] of Object.entries(ordinary))assert.deepEqual(await get('gameSaves',game),save)
  assert.deepEqual(await get('statistics','pairs'),statistics)
  checks.push('Unlimited identical replay with a fresh session; no duplicate table credit; Home shows 3/3; all four exact ordinary saves and statistics preserved')

  await navigate(`${origin}/daily/?date=2026-12-15&game=fifteen&v=1`)
  await waitFor(`!!document.querySelector('.zp-daily-unavailable')`)
  assert.equal(await evaluate(`!!document.querySelector('.fifteen-board')`),false)
  await navigate(`${origin}/daily/?date=${day}&game=pairs&v=99`)
  await waitFor(`!!document.querySelector('.zp-daily-unavailable')`)
  await navigate(`${origin}/daily/?date=2026-12-09`)
  await waitFor(`!!document.querySelector('.zp-daily-unavailable')`)
  await navigate(`${origin}/daily/`);await tableReady()
  await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`)
  await navigate(`${origin}/daily/`);await tableReady();await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  const fifteen=dailyDefinitions('2026-12-13').find(item=>item.gameId==='fifteen')
  await navigate(href(fifteen));await waitFor(`!!document.querySelector('.fifteen-board')`)
  await waitFor(async()=>Boolean(await saved(fifteen)))
  const before=await saved(fifteen)
  assert.deepEqual(before.state,generateDailyState(fifteen))
  await evaluate(`window.__dailyNow='2026-12-15T00:01:00Z';window.dispatchEvent(new Event('focus'))`)
  assert.equal((await saved(fifteen)).sessionId,before.sessionId)
  assert.match(await evaluate(`document.querySelector('.zp-daily-attempt').textContent`),/13 Dec/)
  for(const position of reverseFifteen(fifteen))await click(`[data-position="${position}"]`,true)
  await recordDone(fifteen);await back();await dismiss()
  assert.equal((await progress()).challenges[fifteen.id].definition.calendarDate,'2026-12-13')
  await navigate(`${origin}/daily/?date=2026-12-13`);await tableReady()
  assert.match(await evaluate(`document.querySelector('.zp-daily-days [aria-current="date"]').getAttribute('aria-label')`),/1 of 3 complete/)
  assert.ok(await evaluate(`[...document.querySelectorAll('.zp-daily-days button')].some(button=>button.getAttribute('aria-label').includes('Completed'))`))
  checks.push('Unavailable pre-archive/future dates and unknown versions; production offline archive/generation/play/reload; midnight keeps active session and credits its original dated challenge')

  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  const broken=dailyDefinitions('2026-12-11').find(item=>item.gameId==='pairs')
  const unknown={schemaVersion:99,definition:broken,privateFutureData:['keep']}
  await put('challengeSaves',broken.id,unknown)
  await navigate(href(broken));await waitFor(`document.body.textContent.includes('We couldn’t open this saved attempt')`)
  assert.deepEqual(await saved(broken),unknown)
  await clickText('Reset this challenge save',true);await waitFor(`!!document.querySelector('dialog:modal')`)
  await clickText('Keep saved attempt',true)
  assert.deepEqual(await saved(broken),unknown)
  checks.push('Future save schema blocks play without overwrite; explicit challenge-only reset confirmation can be cancelled safely')
  const errors=browser.events.filter(event=>event.method==='Runtime.exceptionThrown')
  assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,layouts,captures,errors},null,2))
  console.log(`PASS ZP07B: ${checks.length} checks, four real deterministic game completions, archive, independent saves, replay, midnight, migration and offline. ${captures.length} captures.`)
} catch(error) {
  console.error('Daily browser check failed',error)
  console.error('Daily browser state',await evaluate(`({url:location.href,body:document.body.textContent.slice(-1800)})`))
  throw error
} finally {browser.close();await server.close()}
