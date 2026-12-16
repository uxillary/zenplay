// Real isolated Edge, production worker and a separate memory-only DEV inspector.
import assert from 'node:assert/strict'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { preview, createServer } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { emptyProgression, applyGameplayEvent } from '../src/progression/model.ts'
import { dailyDefinitions } from '../src/daily/catalogue.ts'
import { generateDailyState } from '../src/daily/generation.ts'
import { createInitialState } from '../src/games/solitaire/model/deal.ts'
import { createSudokuState } from '../src/games/sudoku/model/engine.ts'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'
import { rewards } from '../src/rewards/catalogue.ts'

const buildDir=process.env.ZENPLAY_TEST_BUILD_DIR || 'dist'
const server=await preview({build:{outDir:buildDir},preview:{host:'127.0.0.1',port:0}}),origin=`http://127.0.0.1:${server.httpServer.address().port}`
const browser=await openBrowser(),{navigate,evaluate,waitFor,click,clickText,viewport,send}=browser
const output=new URL(process.env.ZENPLAY_EVIDENCE_DIR ?? '../planning/zenplay-2/evidence/zp07d/',import.meta.url);await mkdir(output,{recursive:true})
const checks=[],layouts=[],captures=[];let dev
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__RealDate=Date;window.Date=class extends window.__RealDate{constructor(...args){super(...(args.length?args:['2026-12-14T12:00:00Z']))}static now(){return new window.__RealDate('2026-12-14T12:00:00Z').getTime()}}`})
const get=(store,key)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();done(q.result)};t.onabort=()=>fail(t.error)}})`)
const put=(store,key,value)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)},'readwrite');t.objectStore(${JSON.stringify(store)}).put(${JSON.stringify(value)}${key===null?'':','+JSON.stringify(key)});t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}})`)
const progress=()=>get('progression','local')
const ready=()=>waitFor(`document.querySelector('.zp-personal-count') && !document.querySelector('.zp-personal-count').textContent.includes('Opening')`)
const frame=()=>evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`)
const escape=async()=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await frame()}
const capture=async(name,full=false)=>{const requested=process.env.ZENPLAY_REWARD_CAPTURES;if(requested==='0'||requested&&requested!=='all'&&!requested.split(',').includes(name))return;await browser.screenshot(new URL(name,output),full);captures.push(name)}
const equipment=async(slot,id)=>waitFor(async()=>((await progress())?.equipment[slot]?.rewardId??null)===id)
const layout=async(width,scale=1)=>{
  await viewport(width,1000);await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`);await frame()
  const result=await evaluate(`({width:${width},scale:${scale},scroll:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('.zp-rewards button,.zp-rewards a')].filter(e=>e.getClientRects().length&&!e.closest('dialog')&&e.scrollWidth>e.clientWidth+3).map(e=>({text:e.textContent.slice(0,60),width:e.clientWidth,scroll:e.scrollWidth}))})`)
  if(result.scroll>width+1)result.overflow=await evaluate(`[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>${width}+1||e.scrollWidth>e.clientWidth+3).slice(0,12).map(e=>({tag:e.tagName,cls:e.className,width:e.clientWidth,scroll:e.scrollWidth,text:e.textContent.slice(0,50)}))`)
  assert.ok(result.scroll<=width+1,JSON.stringify(result));assert.deepEqual(result.clipped,[],JSON.stringify(result));layouts.push(result)
}
try {
  await viewport(1440,1000);await navigate(`${origin}/collections/?fixture=equipped`);await ready()
  // Finish the first offline install before this suite deliberately blocks artwork.
  // The production worker does not claim an already-open document.
  await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`)
  await navigate(`${origin}/collections/?fixture=equipped`);await ready()
  await waitFor(`!!navigator.serviceWorker.controller`)
  assert.match(await evaluate(`document.querySelector('.zp-personal-count').textContent`),/0 of 8/)
  assert.equal(await progress(),undefined,'production query cannot seed rewards')
  assert.equal(await evaluate(`document.querySelectorAll('[data-equip-reward]:disabled').length`),8)
  assert.equal(await evaluate(`document.querySelectorAll('.cg-current-item').length`),4)
  assert.equal(await evaluate(`document.querySelectorAll('[data-collection-state="locked"]').length`),8)
  await click('.zp-cabinet-tools button:nth-child(2)')
  await waitFor(`!!document.querySelector('.cg-empty-art')`)
  assert.equal(await evaluate(`document.querySelectorAll('[data-reward-object]').length`),0)
  await click('.cg-empty button')
  assert.equal(await evaluate(`document.querySelectorAll('[data-reward-object]').length`),8)
  assert.equal(await evaluate(`document.querySelector('meta[name="robots"]').content`),'noindex,follow')
  assert.equal(await evaluate(`!!document.querySelector('#zenplay-structured-data')`),false)
  checks.push('Fresh production collection: eight real accessories, locked equips, no fabricated player record, no query fixture bypass, private utility metadata')

  let fixture=emptyProgression('previous-player','2026-12-10T10:00:00Z')
  const event=value=>{fixture=applyGameplayEvent(fixture,value,'2026-12-11T10:00:00Z').record}
  for(const gameId of ['solitaire','sudoku','mahjong'])event({type:'game-started',gameId,sessionId:`old-${gameId}`,context:{}})
  event({type:'game-completed',sessionId:'old-solitaire',gameId:'solitaire',outcome:'won',moves:100})
  event({type:'game-completed',sessionId:'old-sudoku',gameId:'sudoku',outcome:'solved',puzzleId:'easy-1',difficulty:'easy'})
  event({type:'game-completed',sessionId:'old-mahjong',gameId:'mahjong',outcome:'won',layout:'turtle',moves:72})
  const definition=dailyDefinitions('2026-12-10')[0]
  event({type:'game-completed',sessionId:'old-daily',gameId:'sudoku',outcome:'solved',puzzleId:definition.contentId,difficulty:definition.difficulty,challenge:definition})
  for(const reward of rewards)delete fixture.entitlements[reward.id]
  const old={...fixture,schemaVersion:3};delete old.equipment
  const now='2026-12-10T09:00:00Z',solitaire={schemaVersion:1,gameId:'solitaire',sessionId:'kept-hand',state:{gameState:createInitialState(),drawMode:'one'},createdAt:now,updatedAt:now},sudoku={schemaVersion:1,gameId:'sudoku',sessionId:'kept-sudoku',state:createSudokuState('hard-1'),createdAt:now,updatedAt:now}
  const challenge=dailyDefinitions('2026-12-12').find(item=>item.gameId==='pairs'),challengeSave={schemaVersion:1,gameId:'pairs',sessionId:'kept-challenge',state:generateDailyState(challenge),definition:challenge,createdAt:now,updatedAt:now}
  const stats={schemaVersion:1,gameId:'pairs',gamesStarted:14,gamesCompleted:7,totalMoves:80,bestMoves:8,lastCompletedSessionId:'legacy',completionBreakdown:{easy:7}}
  await navigate(`${origin}/robots.txt`);await put('progression','local',old);await put('gameSaves',null,solitaire);await put('gameSaves',null,sudoku);await put('challengeSaves',challenge.id,challengeSave);await put('statistics',null,stats)
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,solitaireCollection:'heritage',solitaireTableTheme:'midnight-blue'}))});localStorage.setItem('zenplay-mahjong-appearance',JSON.stringify({pack:'traditional',surface:'indigo'}))`)
  await navigate(`${origin}/collections/`);await ready()
  const migrated=await progress();assert.equal(migrated.schemaVersion,4)
  for(const key of ['history','receipts','games','bests','achievements','tables','challenges'])assert.deepEqual(migrated[key],old[key])
  assert.deepEqual(migrated.entitlements['first-finish-mark'],old.entitlements['first-finish-mark'])
  assert.equal(rewards.filter(reward=>migrated.entitlements[reward.id]).length,5)
  assert.equal(migrated.entitlements['laurel-back'].recognisedFromHistory,true)
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false,'historical recognition is silent')
  await click('[data-equip-reward="laurel-back"]',true);await equipment('solitaire-back','laurel-back')
  await click('[data-equip-reward="botanical-paper"]',true);await equipment('puzzle-paper','botanical-paper')
  await navigate(`${origin}/collections/`);await ready();assert.equal((await progress()).equipment['solitaire-back'].rewardId,'laurel-back')
  await capture('collections-desktop.png',true)
  const beforeFilters=await progress()
  assert.equal(await evaluate(`document.querySelector('[data-reward-object="laurel-back"]').dataset.collectionState`),'equipped')
  assert.equal(await evaluate(`!!document.querySelector('.cg-current-item [data-reward-id="laurel-back"]')`),true)
  await click('.zp-cabinet-tools button:nth-child(4)')
  assert.equal(await evaluate(`document.querySelectorAll('[data-reward-object]').length`),Object.keys(beforeFilters.equipment).length)
  await click('.zp-cabinet-tools button:nth-child(3)')
  assert.equal(await evaluate(`document.querySelectorAll('[data-collection-state="locked"]').length`),3)
  await click('.zp-cabinet-tools button:nth-child(1)')
  assert.deepEqual(await progress(),beforeFilters,'gallery filters and live appearance summary do not modify ownership or equipment')
  checks.push('Visual gallery: eight real status seals, four honest current appearances, illustrated empty collection, equipped/discover filters and exact records while browsing')
  for(const width of [320,390,768,1440])await layout(width)
  await viewport(390,844);await capture('collections-phone.png',true)
  for(const scale of [1.25,2,4])await layout(320,scale)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
  await evaluate(`document.querySelector('[data-reward-object="laurel-back"] .zp-reward-inspect').focus()`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:'\r'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13})
  await waitFor(`!!document.querySelector('dialog:modal')`);assert.equal(await evaluate(`document.querySelector('dialog:modal').contains(document.activeElement)`),true)
  await escape();assert.equal(await evaluate(`document.activeElement.closest('[data-reward-object]')?.dataset.rewardObject`),'laurel-back')
  checks.push('V3→V4 migration preserves all facts and legacy entitlements; five supported historical rewards recognised silently with actual availability dates; equipment reloads, native details/focus and 320–1440/400% reflow')

  await navigate(`${origin}/games/solitaire/`);await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await waitFor(async()=>Boolean((await get('gameSaves','solitaire'))?.sessionId))
  assert.equal((await get('gameSaves','solitaire')).sessionId,solitaire.sessionId)
  const handBefore=await get('gameSaves','solitaire')
  await clickText('Appearance');await waitFor(`!!document.querySelector('.zen-appearance-panel')`)
  assert.match(await evaluate(`getComputedStyle(document.querySelector('.zen-appearance-preview .zen-card-back')).backgroundImage`),/laurel-back/)
  await clickText('Classic blue');await equipment('solitaire-back',null)
  await click('.zp-reward-choices>summary')
  await click('[data-reward-choice="compass-back"]');await equipment('solitaire-back','compass-back')
  const facesBeforeEquip=await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCardFaces`)
  await click('[aria-label="Heritage deck"]')
  await clickText('Close Appearance')
  const handAfter=await get('gameSaves','solitaire');assert.equal(handAfter.sessionId,handBefore.sessionId);assert.deepEqual(handAfter.state,handBefore.state)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCardFaces`),facesBeforeEquip)
  // Both explicit face modes survive actual reward equipment and collection UI.
  for(const faces of ['traditional','simplified']) {
    await clickText('Appearance')
    await evaluate(`(()=>{const input=[...document.querySelectorAll('label')].find(e=>e.textContent.includes('Simplified faces')).querySelector('input');if(input.checked!==${faces==='simplified'})input.click()})()`)
    await clickText('Classic blue');await equipment('solitaire-back',null)
    if(!await evaluate(`document.querySelector('.zp-reward-choices').open`))await click('.zp-reward-choices>summary')
    await click('[data-reward-choice="compass-back"]');await equipment('solitaire-back','compass-back')
    await click('[aria-label="Classic deck"]');await click('[aria-label="Heritage deck"]')
    await clickText('Close Appearance')
    assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCardFaces`),faces)
    assert.deepEqual((await get('gameSaves','solitaire')).state,handBefore.state)
  }
  assert.match(await evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`),/compass-back/)
  await send('Network.setBypassServiceWorker',{bypass:true});await send('Network.setBlockedURLs',{urls:['*rewards/compass-back.svg*']});await send('Network.setCacheDisabled',{cacheDisabled:true})
  await navigate(`${origin}/games/solitaire/`);await waitFor(`!!document.querySelector('.zen-card-back')`)
  assert.match(await evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`),/repeating-linear-gradient/)
  assert.equal((await get('gameSaves','solitaire')).sessionId,handBefore.sessionId)
  await send('Network.setBlockedURLs',{urls:[]});await send('Network.setCacheDisabled',{cacheDisabled:false});await send('Network.setBypassServiceWorker',{bypass:false})
  checks.push('In-game Solitaire preview/equip and free choices preserve exact hand/session; Heritage remains free; blocked artwork retains CSS fallback and playable cards')

  await navigate(`${origin}/games/mahjong/`);await waitFor(`!!document.querySelector('.mahjong-screen .mahjong-tile')`)
  const mahjongBefore=await get('gameSaves','mahjong')
  await clickText('Appearance');await waitFor(`!!document.querySelector('[data-reward-choice="bamboo-table"]')`)
  await click('.zp-reward-choices>summary')
  await click('[data-reward-choice="bamboo-table"]');await equipment('mahjong-surface','bamboo-table')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('main')).getPropertyValue('--mj-felt').trim()`),'#364d32')
  await clickText('Midnight cloth');await equipment('mahjong-surface',null)
  const mahjongAfter=await get('gameSaves','mahjong');assert.equal(mahjongAfter.sessionId,mahjongBefore.sessionId);assert.deepEqual(mahjongAfter.state,mahjongBefore.state)
  await escape()
  await navigate(`${origin}/games/sudoku/`);await waitFor(`!!document.querySelector('.sudoku-board')`)
  const puzzleBefore=await get('gameSaves','sudoku')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.puzzle-workspace')).getPropertyValue('--puzzle-paper').trim()`),'#f3efdc')
  await click('[aria-label="Display and accessibility preferences"]');await waitFor(`!!document.querySelector('[data-reward-choice="botanical-paper"]')`)
  await click('.zp-reward-choices>summary')
  assert.equal(await evaluate(`document.querySelector('[data-reward-choice="blueprint-paper"]').disabled`),true)
  await clickText('Use default paper');await equipment('puzzle-paper',null)
  await click('[data-reward-choice="botanical-paper"]');await equipment('puzzle-paper','botanical-paper')
  await clickText('Dark')
  await evaluate(`(()=>{const label=[...document.querySelectorAll('dialog label')].find(label=>label.querySelector('span')?.textContent==='High contrast');label.querySelector('input').setAttribute('data-reward-contrast','true')})()`)
  await click('[data-reward-contrast]');await waitFor(`!document.querySelector('main').hasAttribute('data-reward-puzzle-paper')`)
  assert.equal((await progress()).equipment['puzzle-paper'].rewardId,'botanical-paper','high contrast keeps ownership and selection')
  await click('[data-reward-contrast]');await waitFor(`document.querySelector('main').getAttribute('data-reward-puzzle-paper')==='botanical-paper'`)
  await escape()
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.puzzle-workspace')).getPropertyValue('--puzzle-paper').trim()`),'#2a3d31')
  assert.deepEqual((await get('gameSaves','sudoku')).state,puzzleBefore.state)
  await navigate(`${origin}/collections/`);await ready();await viewport(390,844)
  await click('[data-reward-object="blueprint-paper"] .zp-reward-inspect',true);await waitFor(`!!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`document.querySelector('dialog:modal button').disabled`),true)
  await capture('collections-phone-detail.png');await escape()
  await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'},{name:'prefers-reduced-motion',value:'reduce'}]});await frame()
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-reward-preview')).forcedColorAdjust`),'none')
  await send('Emulation.setEmulatedMedia',{features:[]})
  checks.push('Mahjong and puzzle appearance controls equip real materials without changing saved boards; locked item stays disabled; dark palette, native phone detail, forced colours and reduced-motion preferences')

  await navigate(`${origin}/robots.txt`)
  const near={schemaVersion:1,gameId:'fifteen',sessionId:'zp07d-real-finish',createdAt:now,updatedAt:now,state:{tiles:[1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15],moves:20}}
  await put('gameSaves',null,near);await navigate(`${origin}/games/fifteen/`);await waitFor(`document.querySelector('[data-tile="14"]')?.getAttribute('aria-disabled')==='false'`)
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await click('[data-tile="14"]',true);await click('[data-tile="15"]',true)
  await waitFor(async()=>Boolean((await progress()).entitlements['wine-velvet']))
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false,'unlocks wait for completion modal')
  await click('dialog.zen-dialog--completion button',true);await waitFor(`!!document.querySelector('.zp-achievement [data-reward-id="wine-velvet"]')`)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-achievement').length`),1,'achievement and reward share one notice')
  assert.equal(await evaluate(`document.querySelector('.zp-achievement').contains(document.activeElement)`),false)
  await click('.zp-achievement a[href="/collections/"]',true);await ready()
  const ownership=(await progress()).entitlements
  await click('[data-equip-reward="wine-velvet"]',true);await equipment('solitaire-surface','wine-velvet')
  await navigate(`${origin}/games/solitaire/`);await waitFor(`!!document.querySelector('.zen-solitaire-table')`);await viewport(1440,1000)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zen-solitaire-table')).getPropertyValue('--zen-felt').trim()`),'#542d40')
  await capture('solitaire-equipped.png')
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  await navigate(`${origin}/robots.txt`);await put('gameSaves',null,near);await navigate(`${origin}/games/fifteen/`);await waitFor(`document.querySelector('[data-tile="14"]')?.getAttribute('aria-disabled')==='false'`)
  await click('[data-tile="14"]',true);await click('[data-tile="15"]',true);await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
  await click('dialog.zen-dialog--completion button',true);await frame()
  assert.deepEqual((await progress()).entitlements,ownership);assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false)
  checks.push('Real offline fifth finish earns Claret through cumulative evidence; simultaneous achievement/reward uses one non-interrupting notice; equip changes actual table offline; repeated terminal session gives no duplicate ownership or feedback')

  await navigate(`${origin}/collections/`);await ready();await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`)
  await navigate(`${origin}/collections/`);await ready();await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await click('[data-equip-reward="twilight-felt"]');await equipment('solitaire-surface','twilight-felt')
  await navigate(`${origin}/collections/`);await ready();assert.equal((await progress()).equipment['solitaire-surface'].rewardId,'twilight-felt')
  await navigate(`${origin}/games/solitaire/`);await waitFor(`!!document.querySelector('.zen-card-back')`);assert.match(await evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`),/compass-back/)
  assert.equal((await get('gameSaves','solitaire')).sessionId,solitaire.sessionId)
  await navigate(`${origin}/`);await waitFor(`!!document.querySelector('.zp-personal-entry a[href="/collections/"]')`)
  await navigate(`${origin}/journal/`);await ready();assert.match(await evaluate(`document.querySelector('.zp-journal-pages').textContent`),/Fifteen Puzzle/)
  assert.deepEqual(await get('challengeSaves',challenge.id),challengeSave);assert.deepEqual(await get('statistics','pairs'),stats)
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  checks.push('Offline equipment/reload, real game artwork and saved session work through production worker; Home and Journal integrate collections; separate challenge save and older statistics remain exact')

  await navigate(`${origin}/collections/`);await ready();await clickText('Restore appearance defaults');await waitFor(async()=>Object.keys((await progress()).equipment).length===0)
  assert.deepEqual((await progress()).entitlements,ownership)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCardBack`),'classic-blue')
  await navigate(`${origin}/settings/`);await waitFor(`!![...document.querySelectorAll('button')].find(button=>button.textContent==='Reset progression')`)
  const receipts=(await progress()).receipts
  await clickText('Reset progression');await waitFor(`!!document.querySelector('dialog:modal')`);assert.match(await evaluate(`document.querySelector('dialog:modal').textContent`),/earned accessories and equipped collectibles/)
  await click('dialog:modal button:last-child');await waitFor(async()=>Object.keys((await progress()).entitlements).length===0)
  assert.deepEqual((await progress()).equipment,{});assert.deepEqual((await progress()).receipts,receipts)
  await send('Storage.clearDataForOrigin',{origin,storageTypes:'all'});await navigate(`${origin}/collections/`);await ready();assert.match(await evaluate(`document.querySelector('.zp-personal-count').textContent`),/0 of 8/)
  assert.equal(await progress(),undefined)
  checks.push('Restore defaults retains ownership; explicit progression reset removes ownership/equipment and keeps receipt tombstones; full site-data deletion returns to an honest fresh collection')

  for(const file of await readdir(new URL(`../${buildDir}/assets/`,import.meta.url)))if(file.endsWith('.js'))assert.doesNotMatch(await readFile(new URL(`../${buildDir}/assets/${file}`,import.meta.url),'utf8'),/development-only-memory|Development inspection · memory only|DevelopmentRewards/)
  const blocked=await fetch(`${origin}/dev/rewards/`);assert.equal(blocked.status,404)
  // preview() sets this process's NODE_ENV to production. The separate DEV server
  // must have the same environment as `npm run dev`, rather than a production transform.
  process.env.NODE_ENV='development'
  dev=await createServer({mode:'development',server:{host:'127.0.0.1',port:0},optimizeDeps:{entries:['index.html']}});await dev.listen();const devOrigin=`http://127.0.0.1:${dev.httpServer.address().port}`
  await navigate(`${devOrigin}/rewards/laurel-back.svg`);await evaluate(`localStorage.setItem('inspection-sentinel','keep')`)
  const databases=await evaluate(`indexedDB.databases()`),storage=await evaluate(`JSON.stringify({...localStorage})`)
  await navigate(`${devOrigin}/dev/rewards/`);await waitFor(`!!document.querySelector('.zp-dev-rewards')`)
  for(const state of ['locked','owned','equipped']){await clickText(state);await ready();assert.match(await evaluate(`document.querySelector('.zp-personal-count').textContent`),state==='locked'?/0 of 8/:/8 of 8/)}
  assert.deepEqual(await evaluate(`indexedDB.databases()`),databases);assert.equal(await evaluate(`JSON.stringify({...localStorage})`),storage)
  checks.push('DEV locked/owned/equipped inspector changes memory only: no IndexedDB or localStorage writes; fixture module absent from production chunks and production route returns 404')
  const errors=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,layouts,captures,errors,rewards:rewards.map(reward=>reward.id)},null,2))
  console.log(`PASS ZP07D: ${checks.length} checks, ${layouts.length} layouts, 8 usable rewards, persistence, atomic equip, deduplication, offline and DEV isolation. ${captures.length} captures.`)
}catch(error){console.error('Reward check failed',error);console.error('Reward state',await evaluate(`({url:location.href,body:document.body.textContent.slice(-1800)})`));throw error}
finally{browser.close();await server.close();await dev?.close()}
