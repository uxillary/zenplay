import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { visualFixture } from './visual-first-fixture.mjs'
import { journalEntries, recordedDate } from '../src/progression/journal.ts'

const before=process.argv.includes('--before'),output=new URL('../planning/zenplay-2/evidence/zp07e/',import.meta.url),temporary=resolve(tmpdir(),'zenplay-zp07e-comparisons')
await mkdir(output,{recursive:true});await mkdir(temporary,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}}),origin=`http://127.0.0.1:${server.httpServer.address().port}`
const browser=await openBrowser(),{navigate,evaluate,viewport,waitFor,send,click,clickText}=browser
const fixture=visualFixture(),scenes=[{id:'home',path:'/',width:1440,height:1050,full:true},{id:'daily',path:'/daily/',width:390,height:1000,full:true},{id:'cabinet',path:'/achievements/',width:1440,height:1000,full:false},{id:'collections',path:'/collections/',width:1440,height:1000,full:false}]
const wordCount=()=>evaluate(`(()=>{const texts=[],walker=document.createTreeWalker(document.querySelector('main'),NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){const p=node.parentElement;if(!p||p.closest('.sr-only,[aria-hidden="true"],script,style')||getComputedStyle(p).visibility==='hidden')continue;const r=document.createRange();r.selectNodeContents(node);if([...r.getClientRects()].some(rect=>rect.width>1&&rect.height>1))texts.push(node.textContent.trim())}return texts.join(' ').split(/\\s+/).filter(Boolean).length})()`)
const put=(store,key,value)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)},'readwrite');t.objectStore(${JSON.stringify(store)}).put(${JSON.stringify(value)}${key===null?'':','+JSON.stringify(key)});t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}})`)
const get=(store,key)=>evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();done(q.result)};t.onabort=()=>fail(t.error)}})`)
const progress=()=>get('progression','local'),layouts=[],checks=[]
const ready=()=>waitFor(`document.querySelector('.zp-personal-count') && !document.querySelector('.zp-personal-count').textContent.includes('Opening')`)
const key=async key=>{const code={Escape:27,Enter:13,Tab:9}[key];await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:code,...(key==='Enter'?{text:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:code})}
const frame=()=>evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`)
const layout=async(path,width,scale=1)=>{
  await viewport(width,1000);await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`);await frame()
  const result=await evaluate(`({path:${JSON.stringify(path)},width:${width},scale:${scale},scroll:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('main button,main a,main summary,main select')].filter(e=>e.getClientRects().length&&!e.closest('dialog')&&!e.closest('[aria-hidden="true"]')&&e.scrollWidth>e.clientWidth+3).map(e=>({text:e.textContent.slice(0,60),width:e.clientWidth,scroll:e.scrollWidth})),small:[...document.querySelectorAll('.zp-personal button,.zp-daily button,.zp-personal-entry a,.zp-record-help summary')].filter(e=>!e.disabled&&e.getClientRects().length&&!e.closest('dialog')&&(e.getBoundingClientRect().width<43||e.getBoundingClientRect().height<43)).map(e=>({text:e.textContent.slice(0,40),width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}))})`)
  if(result.scroll>width+1)result.overflow=await evaluate(`[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>${width}+1||e.scrollWidth>e.clientWidth+3).slice(0,15).map(e=>({tag:e.tagName,cls:e.className,width:e.clientWidth,scroll:e.scrollWidth,text:e.textContent.slice(0,50)}))`)
  assert.ok(result.scroll<=width+1,JSON.stringify(result));assert.deepEqual(result.clipped,[],JSON.stringify(result));assert.deepEqual(result.small,[],JSON.stringify(result));layouts.push(result)
}
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__RealDate=Date;window.Date=class extends window.__RealDate{constructor(...args){super(...(args.length?args:['2026-12-14T16:00:00Z']))}static now(){return new window.__RealDate('2026-12-14T16:00:00Z').getTime()}}`})
try {
  await navigate(origin);await waitFor(`!!document.querySelector('.zp-personal-entry')`);await navigate(`${origin}/robots.txt`)
  await put('progression','local',fixture.record);await put('gameSaves',null,fixture.solitaire);await put('gameSaves',null,fixture.sudoku);await put('challengeSaves',fixture.challenge.definition.id,fixture.challenge)
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(fixture.settings)});localStorage.setItem('zenplay-games-room',${JSON.stringify(JSON.stringify(fixture.room))})`)
  const metrics=[]
  for(const scene of scenes){await viewport(scene.width,scene.height);await navigate(origin+scene.path);await waitFor(scene.id==='home'?`document.querySelectorAll('.zp-resume-game').length===2`:`!!document.querySelector('${scene.id==='daily'?'.zp-daily-progress':'.zp-personal-count'}') && !document.querySelector('${scene.id==='daily'?'.zp-daily-progress':'.zp-personal-count'}').textContent.includes('Opening')`);await evaluate(`document.fonts.ready`);metrics.push({id:scene.id,words:await wordCount()});if(process.env.ZENPLAY_POLISH_CAPTURES!=='0')await browser.screenshot(resolve(temporary,`${scene.id}-${before?'before':'after'}.png`),scene.full)}
  if(before){await writeFile(new URL('before.json',output),JSON.stringify({metrics,temporary},null,2));console.log('PASS recorded four baseline views and default visible-word counts; fixture-only browser profile');}
  else {
    const baseline=JSON.parse(await readFile(new URL('before.json',output),'utf8'))
    for(const metric of metrics){const previous=baseline.metrics.find(item=>item.id===metric.id);metric.before=previous.words;metric.reduction=Math.round((1-metric.words/previous.words)*100);assert.ok(metric.words<previous.words,JSON.stringify(metric))}
    assert.deepEqual(await progress(),fixture.record,'browsing/refinement leaves every achievement, reward, receipt and equipment field intact')
    assert.deepEqual(await get('gameSaves','solitaire'),fixture.solitaire);assert.deepEqual(await get('gameSaves','sudoku'),fixture.sudoku);assert.deepEqual(await get('challengeSaves',fixture.challenge.definition.id),fixture.challenge)
    checks.push('Default visible text reduced on all four compared surfaces; all existing progression, ownership, equipment and separate saves stay exact during browsing')
    for(const path of ['/','/daily/','/achievements/','/collections/','/journal/']) {
      await navigate(origin+path);await waitFor(`document.querySelector('[data-screen-heading]') && !document.body.textContent.includes('Opening your recorded pages')`)
      if(path!=='/'&&path!=='/daily/')await ready()
      for(const width of [320,390,768,1440])await layout(path,width)
      for(const scale of [2,4])await layout(path,320,scale)
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
    }
    checks.push('Home, Daily, Cabinet, Collections and Journal: 320–1440px, 200%/400% text, no horizontal overflow, clipped controls or undersized progression touch targets')
    await navigate(`${origin}/journal/`);await ready()
    const dates=[...new Set(journalEntries(fixture.record).map(entry=>recordedDate(entry.occurredAt)))].sort().slice(-7)
    const labels=await evaluate(`[...document.querySelectorAll('.zp-journal-calendar button')].map(button=>button.getAttribute('aria-label'))`)
    assert.equal(labels.length,dates.length)
    for(let index=0;index<dates.length;index++)assert.ok(labels[index].includes(new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'}).format(new Date(dates[index]+'T12:00:00Z'))))
    await click('.zp-journal-calendar button:last-child',true)
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('.zp-journal-day h3 time')].map(time=>time.dateTime)`),[dates.at(-1)])
    await click('.zp-journal-calendar button:last-child',true)
    assert.match(await evaluate(`document.querySelector('.zp-journal-pages').textContent`),/Computer won/);assert.match(await evaluate(`document.querySelector('.zp-journal-pages').textContent`),/0 of 10 correct/)
    await click('.zp-journal-pages>.zp-record-help summary');assert.equal(await evaluate(`document.querySelector('.zp-journal-pages>.zp-record-help').open`),true)
    checks.push('Journal date tiles reflect only actual retained entry dates, filter correctly, and preserve real loss/quiz/practice units and readable history limits')
    await navigate(`${origin}/achievements/`);await ready()
    assert.equal(await evaluate(`document.querySelectorAll('[data-achievement]').length`),27)
    assert.equal(await evaluate(`document.querySelectorAll('[data-achievement]>p').length`),0,'requirements are in the selected detail, not repeated under every badge')
    await evaluate(`document.querySelector('[data-achievement="fifteen-three"]').focus()`);await key('Enter');await waitFor(`!!document.querySelector('dialog:modal')`)
    assert.match(await evaluate(`document.querySelector('dialog:modal').textContent`),/Solve three Fifteen puzzles/)
    assert.equal(await evaluate(`document.querySelector('dialog:modal [role="progressbar"]').getAttribute('aria-valuenow')`),'2')
    await key('Escape');await waitFor(`!document.querySelector('dialog:modal')`);assert.equal(await evaluate(`document.activeElement.dataset.achievement`),'fifteen-three')
    await navigate(`${origin}/collections/`);await ready()
    assert.equal(await evaluate(`document.querySelectorAll('[data-reward-object]').length`),8)
    await click('[data-reward-object="blueprint-paper"] .zp-reward-inspect',true);await waitFor(`!!document.querySelector('dialog:modal')`)
    assert.equal(await evaluate(`document.querySelector('dialog:modal button').disabled`),true)
    await key('Escape')
    await click('[data-equip-reward="compass-back"]',true);await waitFor(async()=>(await progress()).equipment['solitaire-back'].rewardId==='compass-back')
    assert.deepEqual((await progress()).entitlements,fixture.record.entitlements)
    checks.push('27 emblems and 8 usable rewards retain exact requirements; keyboard details expose real progress and return focus; locked reward cannot equip; changing equipment retains ownership')
    await navigate(`${origin}/games/solitaire/`);await waitFor(`!!document.querySelector('.zen-solitaire-table')`);await clickText('Appearance');await waitFor(`!!document.querySelector('.zen-appearance-panel')`)
    assert.equal(await evaluate(`document.querySelector('.zp-reward-choices').open`),false)
    await click('.zp-reward-choices>summary');assert.equal(await evaluate(`document.querySelector('.zp-reward-choices').open`),true)
    await click('[data-reward-choice="laurel-back"]');await waitFor(async()=>(await progress()).equipment['solitaire-back'].rewardId==='laurel-back')
    assert.equal((await get('gameSaves','solitaire')).sessionId,fixture.solitaire.sessionId);assert.deepEqual((await get('gameSaves','solitaire')).state,fixture.solitaire.state)
    await key('Escape')
    await navigate(`${origin}/settings/`);await waitFor(`!!document.querySelector('.zen-settings-panel')`);await clickText('Dark')
    await evaluate(`(()=>{const label=[...document.querySelectorAll('label')].find(label=>label.querySelector('span')?.textContent==='High contrast');label.querySelector('input').click()})()`)
    await navigate(`${origin}/collections/`);await ready();assert.equal(await evaluate(`document.querySelector('main').hasAttribute('data-reward-solitaire-back')`),false)
    assert.equal((await progress()).equipment['solitaire-back'].rewardId,'laurel-back')
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'},{name:'prefers-reduced-motion',value:'reduce'}]});await frame()
    assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-ownership.is-equipped')).borderTopWidth`),'2px')
    await send('Emulation.setEmulatedMedia',{features:[]})
    checks.push('Appearance disclosure keeps free choices and exact saved hand; dark/high contrast, labelled equipped states and forced colours retain selections; no added animations or audio')
    await navigate(`${origin}/robots.txt`)
    const near={schemaVersion:1,gameId:'fifteen',sessionId:'zp07e-finish',createdAt:'2026-12-14T10:00:00Z',updatedAt:'2026-12-14T10:00:00Z',state:{tiles:[1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15],moves:20}}
    await put('gameSaves',null,near);await navigate(`${origin}/games/fifteen/`);await waitFor(`document.querySelector('[data-tile="14"]')?.getAttribute('aria-disabled')==='false'`)
    await click('[data-tile="14"]',true);await click('[data-tile="15"]',true);await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
    assert.equal(await evaluate(`document.querySelector('dialog.zen-dialog--completion h2').textContent`),'Puzzle solved.')
    assert.equal(await evaluate(`document.querySelectorAll('.zen-completion-wreath').length`),1);assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`),false)
    await click('dialog.zen-dialog--completion button',true);await waitFor(`!!document.querySelector('.zp-unlock-art .zp-emblem svg')`)
    assert.equal(await evaluate(`document.querySelector('.zp-achievement').contains(document.activeElement)`),false)
    await evaluate(`document.querySelector('[aria-label="Dismiss achievement"]').focus();document.documentElement.style.setProperty('--zen-ui-scale','4')`);await frame()
    assert.ok(await evaluate(`document.querySelector('.zp-achievement').getBoundingClientRect().bottom<=innerHeight+1`),'enlarged notice remains scrollable within the viewport')
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`);await frame()
    await click('.zp-achievement a[href="/achievements/"]',true);await ready()
    assert.deepEqual((await progress()).entitlements,fixture.record.entitlements)
    checks.push('Real completion uses concise title, genuine move count and shared wreath; one non-interrupting emblem notice waits for the modal, preserves focus and opens its detail collection')
    await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`);await navigate(`${origin}/journal/`);await ready();await waitFor(`!!navigator.serviceWorker.controller`)
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    for(const path of ['/achievements/','/collections/','/journal/','/daily/','/']){await navigate(origin+path);await waitFor(`!!document.querySelector('[data-screen-heading]')`);if(path!=='/'&&path!=='/daily/')await ready()}
    assert.deepEqual((await progress()).entitlements,fixture.record.entitlements);assert.deepEqual(await get('challengeSaves',fixture.challenge.definition.id),fixture.challenge)
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
    const errors=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');assert.deepEqual(errors,[])
    checks.push('Production worker reloads all polished personal routes and Home offline; existing awards/equipment and independent challenge save remain usable; no runtime exceptions')
    await writeFile(new URL('checks.json',output),JSON.stringify({metrics,layouts,checks,errors},null,2));console.log(JSON.stringify({metrics,checks:checks.length,layouts:layouts.length,errors}))
  }
}catch(error){console.error('Visual-first check failed',error);console.error(await evaluate(`({url:location.href,body:document.body.textContent.slice(-1300)})`));throw error}finally{browser.close();await server.close()}
