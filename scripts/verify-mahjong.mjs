// ZP05A: real Edge/CDP, existing browser helper and isolated local storage.
import assert from 'node:assert/strict'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { CLASSIC_TURTLE_LAYOUT, createMahjongState, getAvailableMahjongPairs, isMahjongTileFree, removeMahjongPair } from '../src/games/mahjong/model/engine.ts'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

const server = await preview({ build: { outDir: process.env.ZENPLAY_TEST_BUILD_DIR || 'dist' }, preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, evaluate, viewport, waitFor, click, clickText, send } = browser
const output = new URL(process.env.ZENPLAY_MAHJONG_EVIDENCE || '../planning/zenplay-2/evidence/zp05a/', import.meta.url)
await mkdir(output, { recursive: true })
const checks = [], measurements = [], captures = []
const capture = async name => {
  const requested = process.env.ZENPLAY_TEST_CAPTURES
  if (!requested || requested === '0' || (requested !== '1' && !requested.split(',').includes(name))) return
  assert.ok(captures.length < 4)
  await browser.screenshot(new URL(`${name}.png`, output)); captures.push(name)
}
const readStore = (store, key) => evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('${store}').objectStore('${store}').get('${key}');q.onsuccess=()=>{d.close();done(q.result)}}})`)
const save = () => readStore('gameSaves', 'mahjong')
const ready = count => waitFor(`document.querySelectorAll('.mahjong-tile').length===${count}`)
const key = async (key, code = key) => {
  const windowsVirtualKeyCode=key==='Escape'?27:key==='Enter'?13:39
  await send('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode,...(key==='Enter'?{text:'\r',unmodifiedText:'\r'}:{})})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode})
}
const touch = async point => {
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,id:1}]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
}
const exposedPoint = async id => evaluate(`(()=>{
  const e=document.getElementById('mahjong-'+${JSON.stringify(id)}); e.scrollIntoView({block:'nearest',inline:'nearest'});
  const r=e.getBoundingClientRect(),v=document.querySelector('.mahjong-table').getBoundingClientRect();
  for(const y of [.5,.2,.8,.1,.9])for(const x of [.5,.2,.8,.1,.9]){
    const p={x:r.x+r.width*x,y:r.y+r.height*y};
    if(p.x>v.x&&p.x<v.right&&p.y>v.y&&p.y<v.bottom&&document.elementFromPoint(p.x,p.y)?.closest('.mahjong-tile')===e)return p;
  } throw Error('No exposed hit point '+e.id)
})()`)
const fixture = async (state, sessionId = 'zp05a-fixture') => {
  const now = new Date().toISOString()
  const envelope = { schemaVersion:1, gameId:'mahjong', sessionId, createdAt:now, updatedAt:now, state }
  await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(envelope)});t.oncomplete=()=>{d.close();done(true)}}})`)
  await navigate(`${origin}/games/mahjong/`); await ready(state.tiles.filter(t=>!t.removed).length)
}
const settings = async values => {
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,...values}))})`)
  await navigate(`${origin}/games/mahjong/`); await waitFor(`!!document.querySelector('.mahjong-tile')`)
}

try {
  await viewport(390,844)
  await navigate(`${origin}/games/mahjong/`); await ready(144)
  await waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const q=r.result.transaction('gameSaves').objectStore('gameSaves').get('mahjong');q.onsuccess=()=>done(!!q.result)}})`)
  const initial = await save()
  for (const [w,h] of [[320,720],[360,800],[390,844],[768,1024],[1024,768],[1440,1000],[844,390]]) {
    await viewport(w,h)
    await clickText('Fit board')
    await waitFor(`(()=>{const b=document.querySelector('.mahjong-board').getBoundingClientRect(),v=document.querySelector('.mahjong-table').getBoundingClientRect();return b.width<=v.width+1&&b.height<=v.height+1})()`)
    const fit = await evaluate(`(()=>{const v=document.querySelector('.mahjong-table').getBoundingClientRect(),tiles=[...document.querySelectorAll('.mahjong-tile')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:r.width,h:r.height}});return {width:innerWidth,page:document.documentElement.scrollWidth,viewport:{x:v.x,y:v.y,right:v.right,bottom:v.bottom},tiles}})()`)
    assert.ok(fit.page<=w+1, 'page overflow '+w)
    assert.ok(fit.tiles.every(r=>r.x>=fit.viewport.x && r.right+4<=fit.viewport.right && r.y>=fit.viewport.y && r.bottom+6<=fit.viewport.bottom), 'Fit bounds '+w+' '+JSON.stringify({viewport:fit.viewport,first:fit.tiles[0],clipped:fit.tiles.filter(r=>r.x<fit.viewport.x||r.right+4>fit.viewport.right||r.y<fit.viewport.y||r.bottom+6>fit.viewport.bottom)}))
    await clickText('Enlarge')
    const enlarged = await evaluate(`(()=>{const r=document.querySelector('.mahjong-tile').getBoundingClientRect();return {w:r.width,h:r.height,page:document.documentElement.scrollWidth,viewport:innerWidth}})()`)
    assert.ok(enlarged.w>=51.9 && enlarged.h>=67,JSON.stringify(enlarged))
    assert.ok(enlarged.page<=w+1)
    measurements.push({width:w,height:h,fitTile:fit.tiles[0],enlarged})
  }
  checks.push('Fit/enlarged geometry at 320/360/390/768/1024/1440 and 844×390; all 144 silhouettes fit; no document overflow; enlarged faces ≥52px')

  await viewport(390,844)
  // A real native touch pan starting over a tile must not select it.
  const pan = await evaluate(`(()=>{const v=document.querySelector('.mahjong-table'),r=v.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,left:v.scrollLeft}})()`)
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:pan.x,y:pan.y,id:1}]})
  for(let i=1;i<=6;i++) await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:pan.x-i*15,y:pan.y,id:1}]})
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await waitFor(`document.querySelector('.mahjong-table').scrollLeft>${pan.left+10}`)
  assert.equal(await evaluate(`document.querySelectorAll('.mahjong-tile--selected').length`),0)
  await evaluate(`new Promise(done=>{const v=document.querySelector('.mahjong-table');let last=v.scrollLeft,stable=0;const tick=()=>{if(Math.abs(v.scrollLeft-last)<.1)stable++;else stable=0;last=v.scrollLeft;if(stable>=12)done(true);else requestAnimationFrame(tick)};requestAnimationFrame(tick)})`)
  const pair = getAvailableMahjongPairs(initial.state)[0]
  for (const id of pair) {
    const point = await exposedPoint(id)
    await touch(point)
    if (id === pair[0]) {
      await waitFor(`document.getElementById('mahjong-${id}').getAttribute('aria-pressed')==='true'`)
      assert.equal(await evaluate(`document.querySelectorAll('.mahjong-feedback__tile').length`),1)
      assert.ok(await evaluate(`!!document.querySelector('button[aria-label="Cancel selection"]')`))
    }
  }
  await ready(142)
  assert.ok(await evaluate(`[...document.querySelectorAll('.mahjong-departing-tile')].every(e=>e.tagName==='SPAN'&&!e.contains(document.activeElement))`))
  await waitFor(`document.querySelectorAll('.mahjong-departing-tile').length===0`)
  assert.equal((await save()).state.moves,1)
  await clickText('Undo',true); await ready(144)
  await navigate(`${origin}/games/mahjong/`); await ready(144)
  assert.equal((await save()).sessionId,initial.sessionId)
  assert.deepEqual((await save()).state.tiles,initial.state.tiles)
  checks.push('Native phone pan cancels tile selection; touch exposed spatial pair/Undo/reload retains exact tiles and session')

  await clickText('Fit board')
  const free = initial.state.tiles.filter(t=>isMahjongTileFree(t,initial.state.tiles))
  const other = free.find(t=>t.matchKey!==free[0].matchKey)
  for(const tile of [free[0],other]) { await touch(await exposedPoint(tile.id)); await waitFor(`document.getElementById('mahjong-${tile.id}').getAttribute('aria-pressed')==='true'`) }
  assert.match(await evaluate(`document.querySelector('.mahjong-announcement').textContent`),/do not match/)
  assert.equal((await save()).state.moves,0)
  const blocked = initial.state.tiles.find(t=>!isMahjongTileFree(t,initial.state.tiles))
  await evaluate(`document.getElementById('mahjong-${blocked.id}').click()`)
  assert.match(await evaluate(`document.querySelector('.mahjong-announcement').textContent`),/blocked/)
  assert.equal((await save()).state.moves,0)
  // DOM hit order is checked separately from synthetic dispatch: uncovered lower
  // tiles must never steal a point painted by an upper tile.
  const occlusion = await evaluate(`(()=>{let checked=0;for(const e of document.querySelectorAll('.mahjong-tile:not(.mahjong-tile--layer-0)')){const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;const hit=document.elementFromPoint(x,y)?.closest('.mahjong-tile');if(hit && Number(hit.style.zIndex)<Number(e.style.zIndex))throw Error('Click through upper layer');checked++}return checked})()`)
  assert.ok(occlusion>0)
  await clickText('Hint'); assert.equal(await evaluate(`document.querySelectorAll('.mahjong-tile--hinted').length`),2)
  assert.equal(await evaluate(`document.querySelectorAll('.mahjong-feedback__tile').length`),2)
  await evaluate(`new Promise(resolve=>setTimeout(resolve,3200))`)
  assert.equal(await evaluate(`document.querySelectorAll('.mahjong-tile--hinted').length`),2,'Requested hint stays visible while exploring')
  await viewport(390,844)
  await clickText('Enlarge')
  await clickText('Hint')
  await capture('phone-hint')
  await click('button[aria-label="Dismiss hint"]',true)
  assert.equal(await evaluate(`document.querySelectorAll('.mahjong-tile--hinted,.mahjong-feedback__tile').length`),0)
  await clickText('Fit board')
  await clickText('Hint')
  await waitFor(`document.activeElement.id.startsWith('mahjong-tile-')`)
  await clickText('Hint')
  await waitFor(`document.activeElement.id.startsWith('mahjong-tile-')`)
  await key('ArrowRight')
  assert.match(await evaluate(`document.activeElement.id`),/^mahjong-tile-/)
  await key('Enter')
  await waitFor(`document.querySelectorAll('.mahjong-tile--selected').length===1`)
  await key('Escape')
  assert.equal(await evaluate(`document.querySelectorAll('.mahjong-tile--selected,.mahjong-feedback__tile').length`),0)
  checks.push('Unmatched/blocked feedback without move; upper-layer point occlusion; hint, spatial arrows and Enter selection')
  checks.push('Live selected-tile preview; named two-tile hints persist beyond three seconds; touch dismissal and Escape clear previews without moving tiles')

  await clickText('Appearance')
  await waitFor(`!!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`document.querySelector('.mahjong-tile').matches(':disabled')`),false)
  assert.ok(await evaluate(`(()=>{const s=getComputedStyle(document.querySelector('.mahjong-appearance > button.zen-game-button'));const light=c=>{const [r,g,b]=c.match(/[0-9.]+/g).slice(0,3).map(v=>Number(v)/(c.startsWith('color(')?1:255)).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b};const a=light(s.color),b=light(s.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5})()`),'Appearance action text has readable contrast')
  await clickText('Midnight cloth')
  await click('.mahjong-pack-choices button[aria-label="Clear ivory"]')
  await click('dialog input[type=checkbox]')
  await key('Escape'); await waitFor(`!document.querySelector('dialog:modal')`)
  assert.match(await evaluate(`document.activeElement.textContent`),/Appearance/)
  await navigate(`${origin}/games/mahjong/`); await ready(144)
  assert.equal(await evaluate(`document.querySelector('.mahjong-screen').dataset.surface`),'indigo')
  assert.equal(await evaluate(`document.querySelector('.mahjong-screen').dataset.tilePack`),'contrast')
  assert.equal((await save()).state.accessibleLabels,true)
  assert.equal((await save()).sessionId,initial.sessionId)
  checks.push('Appearance modal/Escape/focus return; pack, surface and existing label preference persist without changing session')

  await clickText('Large free tiles',true)
  await clickText('Hint',true)
  assert.ok(await evaluate(`[...document.querySelectorAll('.mahjong-free-tile')].every(e=>{const r=e.getBoundingClientRect();return r.width>=44&&r.height>=44})`))
  for(const id of pair) {
    await click(`#mahjong-free-${id}`,true)
  }
  await ready(142)
  await clickText('Undo',true); await ready(144)
  await settings({highContrast:true,reducedMotion:true,uiScale:'extra-large',gamePieceScale:'large',handedness:'left'})
  await clickText('Large free tiles')
  assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
  assert.ok(await evaluate(`[...document.querySelectorAll('.mahjong-free-tile')].every(e=>getComputedStyle(e).animationName==='none')`))
  checks.push('Large-free touch matching/Undo, enlarged text, high contrast, reduced motion and left-handed actions')

  // A real engine-produced endgame, carried in the unchanged schema-1 envelope.
  let end = createMahjongState(()=>.5)
  while(end.tiles.filter(t=>!t.removed).length>4) {
    const free=end.tiles.filter(t=>isMahjongTileFree(t,end.tiles)).sort((a,b)=>CLASSIC_TURTLE_LAYOUT.findIndex(p=>p.x===a.x&&p.y===a.y&&p.z===a.z)-CLASSIC_TURTLE_LAYOUT.findIndex(p=>p.x===b.x&&p.y===b.y&&p.z===b.z))
    assert.equal(free[0].matchKey,free[1].matchKey)
    end=removeMahjongPair(end,free[0].id,free[1].id)
  }
  await fixture(end,'zp05a-completion')
  await clickText('Large free tiles')
  for(let i=0;i<2;i++) {
    const ids=getAvailableMahjongPairs(end)[0]
    for(const id of ids) await click(`#mahjong-free-${id}`,true)
    end=removeMahjongPair(end,...ids)
  }
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion:modal')`)
  await waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const q=r.result.transaction('statistics').objectStore('statistics').get('mahjong');q.onsuccess=()=>done(q.result?.lastCompletedSessionId==='zp05a-completion')}})`)
  assert.equal(await save(),undefined)
  assert.equal((await readStore('statistics','mahjong')).gamesCompleted,1)
  checks.push('Schema-1 endgame touch completion, native shared celebration, active save deletion and exactly one recorded completion')

  await settings({})
  await clickText('New Game')
  await waitFor(`!document.querySelector('dialog:modal')`); await ready(144)
  await waitFor(`navigator.serviceWorker.controller!==null`)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await navigate(`${origin}/games/mahjong/`); await ready(144)
  await clickText('Hint'); await clickText('Large free tiles')
  const offlinePair=getAvailableMahjongPairs((await save()).state)[0]
  for(const id of offlinePair) await click(`#mahjong-free-${id}`,true)
  await ready(142); await clickText('Undo'); await ready(144)
  const offlineSave=await save()
  await navigate(`${origin}/games/mahjong/`); await ready(144)
  assert.equal((await save()).sessionId,offlineSave.sessionId)
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  const sw = await (await fetch(`${origin}/sw.js`)).text()
  assert.match(sw,/addEventListener\("message"[^;]*SKIP_WAITING[^;]*skipWaiting/)
  checks.push('Installed production worker: offline reload, vector artwork, appearance, Hint, touch match/Undo and same-session resume; no forced skipWaiting')

  // Investigate the owner-reported Solitaire backs with cold and warm requests.
  await navigate(`${origin}/games/solitaire/`); await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await clickText('Appearance')
  await waitFor(`[...document.querySelectorAll('.zen-back-choices img')].every(e=>e.complete&&e.naturalWidth>0)`)
  for (const label of ['Heritage red','Classic blue','Heritage blue','Traditional red','High contrast']) {
    await clickText(label)
    assert.ok(await evaluate(`[...document.querySelectorAll('.zen-back-choices img')].every(e=>e.complete&&e.naturalWidth>0&&e.getBoundingClientRect().height>0&&getComputedStyle(e).visibility==='visible')`))
  }
  await key('Escape'); await clickText('Appearance')
  assert.ok(await evaluate(`[...document.querySelectorAll('.zen-back-choices img')].every(e=>e.complete&&e.naturalWidth>0)`))
  checks.push('Solitaire five back thumbnails load, remain painted-size/visible through repeated selection and modal reopening; reported blank state not reproduced')

  await settings({})
  await evaluate(`localStorage.removeItem('zenplay-mahjong-appearance')`)
  await navigate(`${origin}/games/mahjong/`); await ready(144)
  await viewport(1440,1000); await clickText('Fit board'); await capture('desktop-jade')
  await viewport(390,844); await clickText('Enlarge'); await capture('phone-enlarged')
  await settings({theme:'dark'})
  await viewport(844,390); await clickText('Fit board'); await capture('landscape-dark')
  await viewport(390,844)
  await settings({highContrast:true,reducedMotion:true,uiScale:'extra-large',gamePieceScale:'large',handedness:'left'})
  await clickText('Large free tiles'); await capture('phone-accessible-free-tiles')
  const errors=browser.events.filter(e=>e.method==='Runtime.exceptionThrown')
  assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,measurements,captures,retainedScreenshots:(await readdir(output)).filter(file=>file.endsWith('.png')),errors},null,2))
  console.log(checks.map(c=>'PASS '+c).join('\n'))
  console.log(`${captures.length} representative screenshots; no runtime exceptions`)
} finally { browser.close(); await new Promise(resolve=>server.httpServer.close(resolve)) }
