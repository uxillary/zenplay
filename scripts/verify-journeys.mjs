import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { JOURNEY_START, journeyRouteDefinitions, isJourneyTrail, sceneForWeek, journeyTrails, journeyProgress } from '../src/journeys/catalogue.ts'
import { keepsakeSvg } from '../src/journeys/artwork.ts'
import { dailyDefinitions } from '../src/daily/catalogue.ts'
import { generateDailyState } from '../src/daily/generation.ts'
import { findSudokuPuzzle } from '../src/games/sudoku/model/puzzles.ts'
import { findWordSearchPuzzle } from '../src/games/wordSearch/model/puzzles.ts'
import { seededRandom } from '../src/progression/challenges.ts'
import { createSolvedFifteenState, moveFifteenTile, isFifteenSolved, getFifteenManhattanDistance } from '../src/games/fifteen/model/engine.ts'
import { applyGameplayEvent, emptyProgression } from '../src/progression/model.ts'

const output = new URL(process.env.ZENPLAY_JOURNEY_EVIDENCE || '../planning/zenplay-2/evidence/weekly-journeys-20261214/', import.meta.url)
await mkdir(output,{recursive:true})
const server=await preview({build:{outDir:process.env.ZENPLAY_TEST_BUILD_DIR || 'dist'},preview:{host:'127.0.0.1',port:0}})
const origin=`http://127.0.0.1:${server.httpServer.address().port}`
const browser=await openBrowser()
const capture = (...args) => process.env.ZENPLAY_TEST_CAPTURES === '0' ? Promise.resolve() : browser.screenshot(...args)
const {evaluate,navigate,viewport,waitFor,click,clickText,send}=browser
const trail=process.argv.find(argument=>argument.startsWith('--trail='))?.slice(8)||'classic'
assert.ok(isJourneyTrail(trail),'Known journey route required')
const week=JOURNEY_START, definitions=journeyRouteDefinitions(week,trail), layouts=[]
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__journeyNow='2026-12-14T18:00:00Z';window.__JourneyDate=Date;window.Date=class extends window.__JourneyDate{constructor(...args){super(...(args.length?args:[window.__journeyNow]))}static now(){return new window.__JourneyDate(window.__journeyNow).getTime()}}`})
const get=(store,key)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();done(q.result)};t.onabort=()=>fail(t.error)}})`)
const put=(store,key,value)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)},'readwrite');t.objectStore(${JSON.stringify(store)}).put(${JSON.stringify(value)}${key===null?'':','+JSON.stringify(key)});t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}})`)
const progress=()=>get('progression','local')
const saved=definition=>get('challengeSaves',definition.id)
const link=step=>`${origin}/journeys/?week=${week}${step===undefined?'':`&step=${step}`}${trail==='classic'?'':`&trail=${trail}`}`
const ready=()=>waitFor(`document.querySelectorAll('[data-journey-step]').length===4 && !document.querySelector('.zp-weekly-progress').textContent.includes('Opening')`)
const dismiss=async()=>{for(let i=0;i<8&&await evaluate(`!!document.querySelector('[aria-label="Dismiss achievement"]')`);i++)await click('[aria-label="Dismiss achievement"]',true)}
const returnFromWin=async()=>{await clickText('Back to journey',true);await ready();await dismiss()}
const done=definition=>waitFor(async()=>!!(await progress())?.challenges[definition.id])
const reverseFifteen=definition=>{
  const random=seededRandom(definition.seed), path=[];let state=createSolvedFifteenState(),previous=-1
  const step=index=>{const empty=state.tiles.indexOf(null);path.push(empty);state=moveFifteenTile(state,index);previous=empty}
  for(let i=0;i<(definition.difficulty==='gentle'?20:40);i++) {const empty=state.tiles.indexOf(null),candidates=state.tiles.flatMap((tile,index)=>tile!==null&&Math.abs(Math.floor(index/4)-Math.floor(empty/4))+Math.abs(index%4-empty%4)===1&&index!==previous?[index]:[]);step(candidates[Math.floor(random()*candidates.length)])}
  while(isFifteenSolved(state)){const empty=state.tiles.indexOf(null);step(state.tiles.findIndex((tile,index)=>tile!==null&&Math.abs(Math.floor(index/4)-Math.floor(empty/4))+Math.abs(index%4-empty%4)===1&&index!==previous))}
  if(getFifteenManhattanDistance(state.tiles)<3){state=createSolvedFifteenState();path.length=0;for(const index of [14,13,9])step(index)}
  assert.deepEqual(state.tiles,generateDailyState(definition).tiles)
  return path.reverse()
}
try {
  if(process.argv.includes('--review-gallery')) {
    assert.equal(trail,'classic','The historical gallery fixture is for the original route')
    await navigate(origin);await waitFor(`document.querySelectorAll('.zp-favourite').length===9`)
    const record=definitions.reduce((record,definition)=>{
      const result=definition.gameId==='word-search'?{gameId:'word-search',outcome:'solved',puzzleId:definition.contentId,theme:'Garden',wordsFound:6}:definition.gameId==='sudoku'?{gameId:'sudoku',outcome:'solved',puzzleId:definition.contentId,difficulty:'easy'}:definition.gameId==='pairs'?{gameId:'pairs',outcome:'won',boardSize:'easy',turns:12}:{gameId:'fifteen',outcome:'solved',moves:20}
      return applyGameplayEvent(record,{type:'game-completed',...result,sessionId:`visual-${definition.id}`,challenge:definition},'2026-12-14T18:00:00Z').record
    },emptyProgression('journey-visual-fixture','2026-12-14T18:00:00Z'))
    await put('progression','local',record)
    await navigate(origin+'/collections/');await waitFor(`document.querySelector('.zp-weekly-collection')?.textContent.includes('The garden gate')`)
    await viewport(1440,1000);await evaluate(`document.querySelector('.zp-weekly-collection').scrollIntoView({block:'center'})`)
    const cardWidth=await evaluate(`document.querySelector('.zp-weekly-collection .zp-journey-art').getBoundingClientRect().width`)
    assert.ok(cardWidth>=200&&cardWidth<=400,`postcard shelf width: ${cardWidth}`)
    await capture(new URL('keepsake-collections-1440.png',output))
    await navigate(link());await ready();await viewport(390,1000)
    const saveLayout=await evaluate(`(()=>{const button=document.querySelector('.zp-weekly-keepsake-actions button'),icon=button.querySelector('svg').getBoundingClientRect(),text=[...button.childNodes].find(node=>node.nodeType===3&&node.textContent.includes('Save keepsake')),range=document.createRange();range.selectNodeContents(text);const label=range.getBoundingClientRect();return {verticalOffset:Math.abs((icon.top+icon.bottom-label.top-label.bottom)/2),iconRight:icon.right,textLeft:label.left}})()`)
    assert.ok(saveLayout.verticalOffset<8&&saveLayout.textLeft>=saveLayout.iconRight-1,JSON.stringify(saveLayout))
    await capture(new URL('journey-complete-390.png',output),true)
    await writeFile(new URL('gallery-review.json',output),JSON.stringify({passed:true,cardWidth,source:'seeded completion fixture for final layout review; real four-engine qualification retained in checks.json',saveControl:'inline icon and label'},null,2))
    console.log('PASS final journey layout: compact postcard shelf and inline save control.')
  } else {
  await navigate(origin);await waitFor(`document.querySelectorAll('.zp-favourite').length===9`)
  const ordinary={},daily=dailyDefinitions(week).find(item=>item.gameId==='pairs')
  for(const definition of definitions){const save={schemaVersion:1,gameId:definition.gameId,sessionId:`ordinary-${definition.gameId}`,createdAt:'2026-12-14T10:00:00Z',updatedAt:'2026-12-14T10:00:00Z',state:generateDailyState(definition)};ordinary[definition.gameId]=save;await put('gameSaves',null,save)}
  const dailySave={schemaVersion:1,gameId:daily.gameId,definition:daily,sessionId:'daily-preserved',createdAt:'2026-12-14T10:00:00Z',updatedAt:'2026-12-14T10:00:00Z',state:generateDailyState(daily)}
  await put('challengeSaves',daily.id,dailySave)
  await navigate(link());await ready()
  assert.equal(await evaluate(`document.querySelectorAll('[data-journey-trail]').length`),4)
  if(trail!=='classic') {
    for(const option of journeyTrails) {
      await dismiss();await click(`[data-journey-trail="${option}"]`,true);await ready()
      assert.equal(await evaluate(`document.querySelector('[data-journey-trail][aria-current="page"]').dataset.journeyTrail`),option)
      assert.ok((await evaluate(`document.querySelector('h1').textContent`)).includes(sceneForWeek(week,option).name))
    }
    await click('[data-journey-step="1"] a',true);await waitFor(`!!document.querySelector('.pairs-grid')`)
    assert.equal(await evaluate(`document.querySelectorAll('.pairs-card').length`),24,'Starlight has twelve real pairs')
    await click('a[aria-label="Back to journey"]',true);await ready()
    assert.equal(await evaluate(`new URL(location.href).searchParams.get('trail')`),'starlight')
    await click(`[data-journey-trail="${trail}"]`,true);await ready()
  }
  assert.equal(await evaluate(`document.querySelectorAll('[data-journey-step] a').length`),4)
  assert.equal(await evaluate(`!!document.querySelector('button') && [...document.querySelectorAll('button')].some(e=>e.textContent==='Save keepsake')`),false)
  for(const width of [1440,768,430,390,360,320]){
    await viewport(width,1000)
    const layout=await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,small:[...document.querySelectorAll('.zp-weekly a,.zp-weekly button,.zp-weekly input,.zp-weekly summary')].filter(e=>e.checkVisibility()&&(e.getBoundingClientRect().height<43||e.scrollWidth>e.clientWidth+2)).map(e=>e.textContent)})`)
    assert.ok(layout.scroll<=width+1,JSON.stringify(layout));assert.deepEqual(layout.small,[]);layouts.push(layout)
    if(width===1440||width===390)await capture(new URL(`journey-${width}.png`,output),true)
  }
  await viewport(390,844)
  for(const mode of ['dark','high-contrast','simple-mode']){await evaluate(`document.documentElement.classList.add('${mode}')`);assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`));await evaluate(`document.documentElement.classList.remove('${mode}')`)}
  for(const scale of [2,4]){await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`);assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))}
  await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
  console.log('Journey: all four stops open, responsive layout and display modes passed')

  // Begin with stop two to prove there is no sequential or day-based lock.
  const pairs=definitions[1]
  await click('[data-journey-step="1"] a',true);await waitFor(`!!document.querySelector('.pairs-grid')`)
  await waitFor(async()=>!!await saved(pairs))
  assert.equal(await evaluate(`document.querySelector('a[aria-label="Back to journey"]').textContent`),'Journey')
  await click('.pairs-card',true);await waitFor(async()=>(await saved(pairs))?.state.revealedCardIds.length===1)
  const partial=await saved(pairs)
  await click('a[aria-label="Back to journey"]',true);await ready()
  assert.match(await evaluate(`document.querySelector('[data-journey-step="1"] a').textContent`),/^Resume/)
  await click('[data-journey-step="1"] a',true);await waitFor(`!!document.querySelector('.pairs-grid')`)
  assert.deepEqual((await saved(pairs)).state,partial.state)
  assert.equal((await saved(pairs)).sessionId,partial.sessionId)
  const pairState=generateDailyState(pairs), firstPair=pairState.cards[0].pairId
  await click(`.pairs-card:nth-child(${pairState.cards.findIndex((card,i)=>i!==0&&card.pairId===firstPair)+1})`,true)
  for(const pair of [...new Set(pairState.cards.map(card=>card.pairId))].filter(pair=>pair!==firstPair))for(const card of pairState.cards.filter(card=>card.pairId===pair))await click(`.pairs-card:nth-child(${pairState.cards.indexOf(card)+1})`,true)
  await done(pairs);await returnFromWin()
  assert.match(await evaluate(`document.querySelector('.zp-weekly-progress').textContent`),/1 of 4/)
  const sudoku=definitions[2]
  await click('[data-journey-step="2"] a',true);await waitFor(`!!document.querySelector('.sudoku-board')`)
  const blanks=findSudokuPuzzle(sudoku.contentId).givens.filter(value=>value===0).length
  for(let i=0;i<blanks;i++){await clickText('Hint',true);if(i<blanks-1)await waitFor(async()=>(await saved(sudoku))?.state.values.filter(value=>value===0).length===blanks-i-1)}
  await done(sudoku);await returnFromWin()
  const words=definitions[0];await click('[data-journey-step="0"] a',true);await waitFor(`!!document.querySelector('.word-search-grid')`)
  for(const target of findWordSearchPuzzle(words.contentId).words)for(const cell of [target.cells[0],target.cells.at(-1)])await click(`[data-word-cell="${cell.row*8+cell.column}"]`,true)
  await done(words);await returnFromWin()
  assert.equal(await evaluate(`!!document.querySelector('.zp-weekly-keepsake.is-collected')`),false)
  const fifteen=definitions[3];await click('[data-journey-step="3"] a',true);await waitFor(`!!document.querySelector('.fifteen-board')`)
  for(const index of reverseFifteen(fifteen))await click(`[data-position="${index}"]`,true)
  await done(fifteen);await returnFromWin()
  await waitFor(`!!document.querySelector('.zp-weekly-keepsake.is-collected')`)
  assert.deepEqual((await progress()).tables,{})
  assert.equal((await progress()).achievements['daily-first']?.unlockedAt,undefined)
  assert.deepEqual((await progress()).bests,{})
  for(const [game,save] of Object.entries(ordinary))assert.deepEqual(await get('gameSaves',game),save)
  assert.deepEqual(await saved(daily),dailySave)
  await capture(new URL('journey-complete-390.png',output),true)
  await send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:fileURLToPath(output)})
  await clickText('Save keepsake',true)
  const exported=new URL(`zenplay-journey-${week}${trail==='classic'?'':`-${trail}`}.svg`,output)
  await waitFor(async()=>!!await readFile(exported,'utf8').catch(()=>null))
  assert.equal(await readFile(exported,'utf8'),keepsakeSvg(await progress(),week,trail))
  if(trail!=='classic')assert.equal(journeyProgress(await progress(),week).finished,false,'Extra route must not complete the original journey')
  await navigate(origin+'/collections/');await waitFor(`document.querySelector('.zp-weekly-collection')?.textContent.includes(${JSON.stringify(sceneForWeek(week,trail).keepsake)})`)
  await viewport(1440,1000);await evaluate(`document.querySelector('.zp-weekly-collection').scrollIntoView({block:'center'})`)
  await capture(new URL('keepsake-collections-1440.png',output))
  console.log('Journey: four real completions, dated export, collection and unchanged Daily/ordinary saves passed')

  await navigate(link(1));await waitFor(`!!document.querySelector('.pairs-grid')`);await waitFor(async()=>!!await saved(pairs))
  const replay=await saved(pairs);assert.notEqual(replay.sessionId,partial.sessionId);assert.deepEqual(replay.state,generateDailyState(pairs))
  await click('a[aria-label="Back to journey"]',true);await ready()
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await navigate(link());await ready();assert.ok(await evaluate(`!!document.querySelector('.zp-weekly-keepsake.is-collected')`))
  await navigate(link(1));await waitFor(`!!document.querySelector('.pairs-grid')`);assert.equal((await saved(pairs)).sessionId,replay.sessionId)
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  await navigate(origin+'/journeys/?week=2026-12-21');await waitFor(`document.querySelector('h1')?.textContent.includes('isn’t available')`)
  await navigate(origin+'/journeys/'+(trail==='classic'?'':`?trail=${trail}`));await ready()
  await evaluate(`window.__journeyNow='2027-01-04T12:00:00Z';window.dispatchEvent(new Event('focus'))`)
  await waitFor(`document.querySelector('.zp-weekly-meta time')?.getAttribute('datetime')==='2027-01-04'`)
  await click(`.zp-weekly-archive a[href="${new URL(link()).pathname+new URL(link()).search}"]`,true);await ready()
  assert.ok(await evaluate(`!!document.querySelector('.zp-weekly-keepsake.is-collected')`))
  const future={...replay,schemaVersion:99};await put('challengeSaves',pairs.id,future)
  await navigate(link(1));await waitFor(`document.querySelector('.zp-daily-unavailable')?.textContent.includes('saved attempt')`)
  assert.deepEqual(await saved(pairs),future)
  await navigate(origin+'/settings/');await waitFor(`!!document.querySelector('.zp-local-data')`)
  await clickText('Clear Daily & journey saves',true)
  await waitFor(`!!document.querySelector('dialog[open]')`)
  assert.match(await evaluate(`document.querySelector('dialog[open]').textContent`),/weekly journey attempts/)
  await click('dialog[open] button:last-child',true)
  await waitFor(async()=>!await saved(pairs)&&!await saved(daily))
  for(const [game,save] of Object.entries(ordinary))assert.deepEqual(await get('gameSaves',game),save)
  await navigate(origin+'/collections/');await waitFor(`document.querySelector('.zp-weekly-collection')?.textContent.includes(${JSON.stringify(sceneForWeek(week,trail).keepsake)})`)
  assert.deepEqual(browser.events.filter(event=>event.method==='Runtime.exceptionThrown'),[])
  await writeFile(new URL('checks.json',output),JSON.stringify({passed:true,layouts,checks:['all four stops open in any order; 320–1440 and enlarged text','exact separate save/resume and identical replay','four real engine completions earn one dated keepsake','real SVG download and Collections visibility','no Daily milestone/personal-best contamination or ordinary-save changes','production offline journey/replay reopening','future blocked; old completed journey retained after week rollover','unknown saved format preserved; no runtime exceptions','confirmed challenge-save clearing discloses both kinds and retains earned keepsakes/ordinary saves']},null,2))
  console.log('PASS weekly journeys: play, keepsake, save isolation, offline, archive and recovery.')
  }
} catch(error){console.error(await evaluate(`({url:location.href,body:document.body.innerText.slice(-1800)})`).catch(()=>null));await capture(new URL('diagnostic.png',output)).catch(()=>{});throw error}
finally{await browser.close();await server.close()}
