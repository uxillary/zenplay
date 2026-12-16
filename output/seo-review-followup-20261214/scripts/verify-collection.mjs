// Existing isolated Edge helper, real production PWA. Three representative captures.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { applyGameplayEvent, emptyProgression } from '../src/progression/model.ts'
import { achievements } from '../src/progression/catalogue.ts'
import { dailyDefinitions } from '../src/daily/catalogue.ts'
import { generateDailyState } from '../src/daily/generation.ts'
import { createInitialState } from '../src/games/solitaire/model/deal.ts'
import { createSudokuState } from '../src/games/sudoku/model/engine.ts'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

const server=await preview({preview:{host:'127.0.0.1',port:0}})
const origin=`http://127.0.0.1:${server.httpServer.address().port}`
const browser=await openBrowser()
const {navigate,evaluate,waitFor,click,clickText,viewport,send}=browser
const output=new URL(process.env.ZENPLAY_COLLECTION_EVIDENCE || '../planning/zenplay-2/evidence/zp07c/',import.meta.url)
await mkdir(output,{recursive:true})
const checks=[],layouts=[],captures=[]
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__RealDate=Date;window.Date=class extends window.__RealDate{constructor(...args){super(...(args.length?args:['2026-12-14T12:00:00Z']))}static now(){return new window.__RealDate('2026-12-14T12:00:00Z').getTime()}}`})
const get=(store,key)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();done(q.result)};t.onabort=()=>fail(t.error)}})`)
const put=(store,key,value)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)},'readwrite');t.objectStore(${JSON.stringify(store)}).put(${JSON.stringify(value)}${key===null?'':','+JSON.stringify(key)});t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}})`)
const progress=()=>get('progression','local')
const ready=()=>waitFor(`document.querySelector('.zp-personal-count') && !document.querySelector('.zp-personal-count').textContent.includes('Opening')`)
const key=async key=>{const code={Escape:27,Enter:13,Tab:9}[key];await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:code,...(key==='Enter'?{text:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:code})}
const frame=()=>evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`)
const capture=async(name,full=false)=>{if(process.env.ZENPLAY_COLLECTION_CAPTURES==='0')return;await browser.screenshot(new URL(name,output),full);captures.push(name)}
const layout=async(width,scale=1)=>{
  await viewport(width,1000);await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`);await frame()
  const result=await evaluate(`({width:innerWidth,scale:${scale},font:getComputedStyle(document.documentElement).fontSize,scroll:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('.zp-personal button,.zp-personal a,.zp-personal select,.zp-personal summary')].filter(e=>e.getClientRects().length&&!e.closest('dialog')&&e.scrollWidth>e.clientWidth+3).map(e=>({text:e.textContent.slice(0,80),width:e.clientWidth,scroll:e.scrollWidth}))})`)
  if(result.scroll>width+1)result.overflow=await evaluate(`[...document.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>${width}+1||e.scrollWidth>e.clientWidth+3).slice(0,20).map(e=>({tag:e.tagName,cls:e.className,width:e.getBoundingClientRect().width,scroll:e.scrollWidth,client:e.clientWidth,text:e.textContent.slice(0,60)}))`)
  assert.ok(result.scroll<=width+1,JSON.stringify(result));assert.deepEqual(result.clipped,[],JSON.stringify(result));layouts.push(result)
}
try {
  await viewport(1440,1000);await navigate(`${origin}/achievements/`);await ready()
  assert.equal(await evaluate(`document.querySelectorAll('.zp-cabinet-emblem').length`),27)
  assert.match(await evaluate(`document.querySelector('.zp-personal-count').textContent`),/0 of 27/)
  assert.equal(await progress(),undefined,'a fresh cabinet does not fabricate a record')
  await navigate(`${origin}/journal/`);await ready()
  assert.equal(await evaluate(`document.querySelectorAll('.zp-journal-day').length`),0)
  assert.match(await evaluate(`document.querySelector('.zp-personal-empty').textContent`),/next chapter/)
  const oldStats={schemaVersion:1,gameId:'pairs',gamesStarted:14,gamesCompleted:7,totalMoves:80,bestMoves:8,lastCompletedSessionId:'legacy',completionBreakdown:{easy:7}}
  await put('statistics',null,oldStats)
  await navigate(`${origin}/journal/`);await ready()
  assert.equal(await evaluate(`document.querySelectorAll('.zp-journal-day').length`),0)
  assert.match(await evaluate(`document.querySelector('.zp-journal-records').textContent`),/14 started.*7 completed/)
  checks.push('Fresh and legacy-only views: discoverable 27-item cabinet, no fabricated progression or dated history, exact older statistics kept separate')

  let fixture=emptyProgression('existing-player','2026-12-10T10:00:00Z')
  const event=(value,date='2026-12-10T10:00:00Z')=>{fixture=applyGameplayEvent(fixture,value,date).record}
  for(const gameId of ['solitaire','sudoku','pairs','word-search','fifteen','mahjong','noughts-crosses','flags'])event({type:'game-started',gameId,sessionId:`old-${gameId}`,context:{}})
  const finish=(sessionId,result,date)=>event({type:'game-completed',sessionId,...result},date)
  finish('old-solitaire',{gameId:'solitaire',outcome:'won',moves:100})
  finish('old-fifteen-a',{gameId:'fifteen',outcome:'solved',moves:30},'2026-12-11T10:00:00Z')
  finish('old-fifteen-b',{gameId:'fifteen',outcome:'solved',moves:20},'2026-12-12T10:00:00Z')
  finish('old-sudoku',{gameId:'sudoku',outcome:'solved',puzzleId:'easy-1',difficulty:'easy'},'2026-12-11T11:00:00Z')
  finish('old-pairs',{gameId:'pairs',outcome:'won',boardSize:'easy',turns:12},'2026-12-12T11:00:00Z')
  finish('old-flags',{gameId:'flags',outcome:'completed',mode:'classic',region:'all',correct:0,questions:10},'2026-12-12T12:00:00Z')
  finish('old-practice',{gameId:'flags',outcome:'completed',mode:'practice',region:'all',learned:10,additionalAttempts:3},'2026-12-12T13:00:00Z')
  finish('old-noughts',{gameId:'noughts-crosses',outcome:'lost',mode:'computer',difficulty:'easy',winner:'O',moves:6},'2026-12-13T10:00:00Z')
  const definition=dailyDefinitions('2026-12-10')[0]
  event({type:'game-completed',sessionId:'old-daily',gameId:'sudoku',outcome:'solved',puzzleId:definition.contentId,difficulty:definition.difficulty,challenge:definition},'2026-12-13T11:00:00Z')
  const originalIds=['first-finish','three-games','sudoku-solved','fifteen-three','flags-practice','daily-first','daily-table-first','daily-table-ten']
  fixture.achievements=Object.fromEntries(Object.entries(fixture.achievements).filter(([id])=>originalIds.includes(id)))
  const previous={...fixture,schemaVersion:2};delete previous.observations
  const now='2026-12-01T10:00:00Z'
  const solitaire={schemaVersion:1,gameId:'solitaire',sessionId:'kept-hand',state:{gameState:createInitialState(),drawMode:'one'},createdAt:now,updatedAt:now}
  const sudoku={schemaVersion:1,gameId:'sudoku',sessionId:'kept-sudoku',state:createSudokuState('hard-1'),createdAt:now,updatedAt:now}
  const challenge=dailyDefinitions('2026-12-12').find(item=>item.gameId==='pairs')
  const challengeSave={schemaVersion:1,gameId:'pairs',sessionId:'kept-challenge',state:generateDailyState(challenge),definition:challenge,createdAt:now,updatedAt:now}
  await navigate(`${origin}/robots.txt`)
  await put('progression','local',previous);await put('gameSaves',null,solitaire);await put('gameSaves',null,sudoku);await put('challengeSaves',challenge.id,challengeSave)
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,theme:'light',solitaireCollection:'heritage'}))})`)
  await navigate(`${origin}/achievements/`);await ready()
  const migrated=await progress()
  assert.equal(migrated.schemaVersion,4);assert.deepEqual(migrated.history,previous.history);assert.deepEqual(migrated.receipts,previous.receipts);assert.deepEqual(migrated.entitlements,previous.entitlements)
  assert.equal(migrated.achievements['first-finish'].unlockedAt,previous.achievements['first-finish'].unlockedAt)
  assert.ok(migrated.achievements['solitaire-first'].recognizedAt);assert.equal(migrated.achievements['solitaire-first'].unlockedAt,undefined)
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false,'old recognition is silent')
  await capture('cabinet-desktop.png',true)
  const before=JSON.stringify(migrated.achievements)
  await navigate(`${origin}/achievements/`);await ready();assert.equal(JSON.stringify((await progress()).achievements),before)
  checks.push('V2→V3 migration and silent catalogue recognition preserve original unlock dates, receipts, history and entitlements; recognition dates are not invented unlock dates; reload is idempotent')

  await evaluate(`document.querySelector('[data-achievement="solitaire-first"]').focus()`);await key('Enter')
  await waitFor(`!!document.querySelector('dialog:modal')`)
  assert.match(await evaluate(`document.querySelector('dialog:modal').textContent`),/Original unlock date not recorded/)
  assert.equal(await evaluate(`document.querySelector('dialog:modal').contains(document.activeElement)`),true)
  await key('Escape');await waitFor(`!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`document.activeElement.dataset.achievement`),'solitaire-first')
  for(const width of [320,390,768,1440])await layout(width)
  for(const scale of [1.25,2,4])await layout(320,scale)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
  await click('.zp-site-menu>summary',true);await click('.zp-site-menu a[href="/settings/"]',true);await waitFor(`location.pathname==='/settings/'`);await clickText('Dark',true)
  await navigate(`${origin}/achievements/`);await ready();await viewport(390,844)
  await click('[data-achievement="personal-best-first"]',true);await waitFor(`!!document.querySelector('dialog:modal')`)
  await capture('cabinet-phone-detail.png')
  await key('Escape')
  await evaluate(`document.documentElement.classList.add('reduced-motion','high-contrast')`);await frame()
  assert.ok(await evaluate(`parseFloat(getComputedStyle(document.querySelector('.zp-cabinet-emblem .zp-emblem')).transitionDuration)<=0.00001`))
  await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});await frame()
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-cabinet-emblem')).borderTopWidth`),'1px')
  await send('Emulation.setEmulatedMedia',{features:[]});await evaluate(`document.documentElement.classList.remove('high-contrast','reduced-motion')`)
  checks.push('Cabinet details via keyboard, native modal isolation/Escape/focus return; both themes, 320–1440, text to 400%, high contrast/forced colours and reduced motion')

  await navigate(`${origin}/journal/`);await ready();await viewport(1440,1000)
  assert.match(await evaluate(`document.querySelector('.zp-journal-pages').textContent`),/Computer won/)
  assert.match(await evaluate(`document.querySelector('.zp-journal-pages').textContent`),/0 of 10 correct/)
  assert.match(await evaluate(`document.querySelector('.zp-journal-pages').textContent`),/10 flags learned/)
  assert.match(await evaluate(`document.querySelector('.zp-journal-recognized').textContent`),/original unlock dates weren’t recorded/)
  await capture('journal-desktop.png')
  await evaluate(`(()=>{const select=document.querySelector('.zp-journal-controls select');select.value='best';select.dispatchEvent(new Event('change',{bubbles:true}))})()`)
  await waitFor(`document.querySelectorAll('[data-journal-kind]').length>0 && [...document.querySelectorAll('[data-journal-kind]')].every(entry=>entry.dataset.journalKind==='best')`)
  for(const width of [320,390,768,1440])await layout(width)
  for(const scale of [2,4])await layout(320,scale)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
  checks.push('Journal shows distinct real results/units, persistent Daily Table receipts and bests; unknown original unlock dates stay out of dated pages; filters and responsive/reflow work')

  await navigate(`${origin}/robots.txt`)
  const near={schemaVersion:1,gameId:'fifteen',sessionId:'zp07c-real-finish',createdAt:now,updatedAt:now,state:{tiles:[1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15],moves:20}}
  await put('gameSaves',null,near)
  await navigate(`${origin}/games/fifteen/`);await waitFor(`!!document.querySelector('.fifteen-board')`)
  await click('[data-tile="14"]',true);await click('[data-tile="15"]',true)
  await waitFor(async()=>Boolean((await progress()).achievements['fifteen-three'].unlockedAt))
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false,'feedback waits for the completion modal')
  await click('dialog.zen-dialog--completion button',true);await waitFor(`!!document.querySelector('.zp-achievement .zp-emblem :is(svg,img)')`)
  await click('.zp-achievement a[href="/achievements/"]',true);await ready()
  assert.equal(await evaluate('location.pathname'),'/achievements/')
  const earnedAt=(await progress()).achievements['fifteen-three'].unlockedAt
  const credited=await progress()
  await navigate(`${origin}/robots.txt`);await put('gameSaves',null,near)
  await navigate(`${origin}/games/fifteen/`);await waitFor(`!!document.querySelector('.fifteen-board')`)
  await click('[data-tile="14"]',true);await click('[data-tile="15"]',true)
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
  await click('dialog.zen-dialog--completion button',true);await frame()
  const replayed=await progress()
  assert.equal(replayed.games.fifteen.completed,credited.games.fifteen.completed);assert.deepEqual(replayed.games.fifteen.outcomes,credited.games.fifteen.outcomes);assert.deepEqual(replayed.achievements,credited.achievements)
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false,'same terminal session gives no repeat toast or unlock credit')
  await navigate(`${origin}/journal/`);await ready()
  assert.ok(await evaluate(`[...document.querySelectorAll('[data-journal-kind="achievement"] time')].some(time=>time.dateTime===${JSON.stringify(earnedAt)})`))
  assert.deepEqual(await get('gameSaves','solitaire'),solitaire);assert.deepEqual(await get('gameSaves','sudoku'),sudoku);assert.deepEqual(await get('challengeSaves',challenge.id),challengeSave);assert.deepEqual(await get('statistics','pairs'),oldStats)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCollection`),'heritage')
  checks.push('Real two-slide completion unlocks once, non-blocking emblem feedback opens cabinet, and journal retains the actual unlock timestamp; ordinary/challenge saves, statistics and Heritage preference preserved')

  await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`)
  await navigate(`${origin}/journal/`);await ready();await waitFor(`!!navigator.serviceWorker.controller`)
  const persisted=await progress()
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  for(const path of ['/achievements/','/journal/']){await navigate(origin+path);await ready();assert.equal(await evaluate(`document.querySelector('meta[name="robots"]').content`),'noindex,follow');assert.equal(await evaluate(`!!document.querySelector('#zenplay-structured-data')`),false)}
  assert.deepEqual((await progress()).achievements,persisted.achievements)
  await navigate(origin);await waitFor(`!!document.querySelector('.zp-personal-entry a[href="/achievements/"]')`)
  assert.match(await evaluate(`document.querySelector('.zp-personal-entry').textContent`),/of 27 collected/)
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  checks.push('Production worker offline cabinet, journal and Home summary reloads; persisted awards, private noindex utilities and public-game SEO separation')
  const errors=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,layouts,captures,errors,catalogueSize:achievements.length},null,2))
  console.log(`PASS ZP07C: ${checks.length} checks, 27 real requirements, migration/recognition, journal, real unlock, offline and accessibility. ${captures.length} captures.`)
}catch(error){console.error('Collection check failed',error);console.error('Collection state',await evaluate(`({url:location.href,body:document.body.textContent.slice(-1600)})`));throw error}
finally{browser.close();await server.close()}
