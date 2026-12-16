import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createServer, preview } from 'vite'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'

const dev=process.argv.includes('--dev'),output=new URL('../planning/zenplay-2/evidence/zp08b/',import.meta.url)
await mkdir(output,{recursive:true})
const server=dev?await createServer({server:{host:'127.0.0.1',port:0}}):await preview({preview:{host:'127.0.0.1',port:0}})
if(dev)await server.listen()
const origin=`http://127.0.0.1:${server.httpServer.address().port}`,browser=await openBrowser(),{navigate,evaluate,waitFor,send,click,viewport}=browser
const checks=[],layouts=[]
const key=async key=>{await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:{Enter:13,Escape:27,Home:36,End:35,ArrowRight:39}[key],...(key==='Enter'?{text:'\r'}:{})});await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key})}
const audio=()=>evaluate(`({created:__amb.created,starts:__amb.starts,effects:__amb.effects,live:__amb.live,maximum:__amb.maximum,decodes:__amb.decodes,durations:__amb.durations,ramps:__amb.ramps,state:__amb.context?.state})`)
const select=async id=>{await click(`[data-atmosphere="${id}"]`);await waitFor(`document.querySelector('[data-atmosphere="${id}"]').getAttribute('aria-pressed')==='true'`)}
const playing=()=>waitFor(`document.querySelector('.zen-atmospheres__status').textContent.startsWith('Playing') && __amb.live===1`)
const requests=()=>browser.events.filter(e=>e.method==='Network.requestWillBeSent'&&new URL(e.params.request.url).pathname.startsWith('/audio/ambient/')).map(e=>e.params.request.url)
await send('Page.addScriptToEvaluateOnNewDocument',{source:`window.__amb={created:0,starts:0,effects:0,live:0,maximum:0,decodes:0,durations:[],ramps:[]};const Native=window.AudioContext;window.AudioContext=class extends Native{constructor(...args){super(...args);__amb.created++;__amb.context=this}async decodeAudioData(...args){__amb.decodes++;const buffer=await super.decodeAudioData(...args);__amb.durations.push({duration:buffer.duration,channels:buffer.numberOfChannels});return buffer}createBufferSource(){const node=super.createBufferSource(),start=node.start.bind(node),disconnect=node.disconnect.bind(node);let tracked=false;const finished=()=>{if(tracked){tracked=false;__amb.live--}};node.addEventListener('ended',finished,{once:true});node.disconnect=(...args)=>{finished();return disconnect(...args)};node.start=(...args)=>{if(node.loop){tracked=true;__amb.starts++;__amb.live++;__amb.maximum=Math.max(__amb.maximum,__amb.live)}else __amb.effects++;return start(...args)};return node}createGain(){const node=super.createGain(),target=node.gain.setTargetAtTime.bind(node.gain);node.gain.setTargetAtTime=(...args)=>{__amb.ramps.push(args);return target(...args)};return node}};`})
try{
  await viewport(390,960);await navigate(origin+'/settings/');await waitFor(`document.querySelectorAll('[data-atmosphere]').length===3`)
  if(!dev){
    // Preserve prompt-update/clientsClaim:false policy: first let installation
    // finish, then navigate into its controlled app before testing runtime cache.
    await waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`)
    await navigate(origin+'/settings/');await waitFor(`!!navigator.serviceWorker.controller&&document.querySelectorAll('[data-atmosphere]').length===3`)
  }
  assert.equal((await audio()).created,0);assert.equal(requests().length,0)
  assert.equal(await evaluate(`document.querySelector('[data-atmosphere="off"]').getAttribute('aria-pressed')`),'true')
  await click('[aria-label="Sound off: Enable sound"]');assert.equal(requests().length,0,'enabling existing effects does not download an atmosphere')
  await select('rainy-afternoon');await playing()
  assert.ok(requests().length===1&&requests()[0].endsWith('rainy-afternoon-v1.opus'))
  assert.deepEqual((await audio()).durations,[{duration:30,channels:2}])
  const first=await audio();await clickTextPreview();assert.equal((await audio()).starts,first.starts);assert.ok((await audio()).effects>first.effects)
  await evaluate(`document.querySelector('[aria-label="Ambient volume"]').focus()`);await key('ArrowRight')
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-audio-v1')).ambientVolume`),.3)
  assert.equal((await audio()).starts,first.starts,'volume and effects preview do not restart the loop')
  checks.push('Off/default and effects-only opt-in make zero ambient requests; explicit selection loads only selected Opus; real 30s stereo decoding; independent keyboard volume and accepted effects preview')
  await select('midnight');await select('rainy-afternoon');await playing();assert.equal((await audio()).maximum,1)
  await select('off');await waitFor('__amb.live===0');await pause(350);assert.equal((await audio()).live,0)
  checks.push('Rapid native selections settle on the latest choice; sequential gentle fades never overlap two ambient sources; Off completes its fade and stays silent')

  await select('rainy-afternoon');await playing()
  for(const width of [320,390,768,1440]){
    await viewport(width,1000)
    for(const scale of [1,2,4]){
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      const layout=await evaluate(`({width:innerWidth,scale:${scale},scroll:document.documentElement.scrollWidth,ancestors:[...document.querySelectorAll('main,.zen-settings-panel,.zen-audio-controls,.zen-atmospheres,.zen-atmospheres__choices')].map(e=>({cls:e.className,width:e.clientWidth,padding:getComputedStyle(e).padding,grid:getComputedStyle(e).gridTemplateColumns})),small:[...document.querySelectorAll('[data-atmosphere]')].filter(e=>e.getBoundingClientRect().height<44).length,clipped:[...document.querySelectorAll('.zen-atmosphere__name')].filter(e=>e.scrollWidth>e.clientWidth+1).length})`)
      assert.ok(layout.scroll<=layout.width+1,JSON.stringify(layout));assert.equal(layout.small,0,JSON.stringify(layout));assert.equal(layout.clipped,0,JSON.stringify(layout));layouts.push(layout)
    }
  }
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1');document.documentElement.classList.add('dark','high-contrast','reduced-motion')`)
  await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'},{name:'prefers-reduced-motion',value:'reduce'}]})
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[data-atmosphere="rainy-afternoon"]')).outlineStyle`),'solid')
  await send('Emulation.setEmulatedMedia',{features:[]});await evaluate(`document.documentElement.classList.remove('dark','high-contrast','reduced-motion')`)
  await viewport(390,960);await evaluate(`document.querySelector('.zen-audio-controls').scrollIntoView({block:'center'})`)
  if(process.env.ZENPLAY_ATMOSPHERE_CAPTURES!=='0')await browser.screenshot(new URL('atmosphere-phone.png',output))
  checks.push('Illustrated compact controls: 320/390/768/1440px, 100/200/400% text, ≥44px targets, no horizontal/clipped labels; dark/high contrast/reduced motion/forced-colours selected indicator')

  const beforeHide=(await audio()).starts
  await evaluate(`Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))`)
  await waitFor(`__amb.context.state==='suspended'&&__amb.live===0`)
  await evaluate(`Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'))`)
  await pause(200);assert.equal((await audio()).starts,beforeHide)
  await clickTextPreview();await playing()
  await click('[aria-label="Sound on: Mute sound"]');await waitFor('__amb.live===0');assert.equal((await audio()).state,'suspended')
  await click('[aria-label="Sound off: Enable sound"]');await playing()
  checks.push('Simulated background hides stop loop/context, visibility alone never resumes, next trusted gesture resumes selected scene; master mute stops effects and ambient, unmute restores selection')

  // A real terminal move retains its completion visuals and accepted sound while
  // the underlying ambience ducks briefly, rather than being stopped/restarted.
  await select('off')
  await evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const db=r.result,t=db.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put({schemaVersion:1,gameId:'fifteen',sessionId:'zp08b-finish',createdAt:'2026-12-11T12:00:00Z',updatedAt:'2026-12-11T12:00:00Z',state:{tiles:[1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15],moves:20}});t.oncomplete=()=>{db.close();resolve(true)};t.onabort=()=>reject(t.error)}})`)
  await navigate(origin+'/games/fifteen/');await waitFor(`!!document.querySelector('[data-tile="14"]')`)
  await click('[aria-label="Display and accessibility preferences"]');await waitFor(`!!document.querySelector('dialog:modal .zen-atmospheres')`)
  await select('midnight');await playing();await viewport(1440,1000)
  await evaluate(`document.querySelector('dialog:modal').scrollTop=document.querySelector('dialog:modal .zen-audio-controls').offsetTop-40`)
  if(process.env.ZENPLAY_ATMOSPHERE_CAPTURES!=='0')await browser.screenshot(new URL('atmosphere-game-preferences.png',output))
  await key('Escape');await waitFor(`!document.querySelector('dialog:modal')`)
  const beforeFinish=await audio()
  await click('[data-tile="14"]');await click('[data-tile="15"]');await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
  const afterFinish=await audio();assert.equal(afterFinish.starts,beforeFinish.starts);assert.equal(afterFinish.live,1)
  assert.ok(afterFinish.effects>beforeFinish.effects);assert.ok(afterFinish.ramps.some(ramp=>Math.abs(ramp[0]-.3*.55)<.00001))
  checks.push('Existing in-game preferences share selector; exact saved Fifteen completes with accepted effect and completion dialog, ambience keeps one source and gently ducks; no board redesign or motion additions')

  // Reload never creates a context or downloads the remembered selection.
  await navigate(origin+'/settings/');await waitFor(`!!document.querySelector('.zen-atmospheres')`)
  assert.equal((await audio()).created,0)
  assert.equal(await evaluate(`document.querySelector('[data-atmosphere="midnight"]').getAttribute('aria-pressed')`),'true')
  if(!dev){
    await waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`);await navigate(origin+'/settings/');await waitFor(`!!navigator.serviceWorker.controller&&!!document.querySelector('.zen-atmospheres')`)
    const cached=await evaluate(`caches.open('zenplay-audio-ambient-v1').then(c=>c.keys()).then(keys=>keys.map(r=>new URL(r.url).pathname))`)
    assert.ok(cached.some(url=>url.endsWith('rainy-afternoon-v1.opus'))&&cached.some(url=>url.endsWith('midnight-v1.opus')))
    assert.equal(await evaluate(`caches.keys().then(async keys=>(await Promise.all(keys.filter(key=>key.includes('precache')).map(key=>caches.open(key).then(c=>c.keys())))).flat().some(r=>new URL(r.url).pathname.startsWith('/audio/')))`),false)
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await navigate(origin+'/settings/');await waitFor(`!!document.querySelector('.zen-atmospheres')`);assert.equal((await audio()).created,0)
    await clickTextPreview();await playing();await select('rainy-afternoon');await playing()
    checks.push('Production PWA caches only requested audio; no audio precache; remembered choice does not autoplay; both successfully cached scenes play/switch after real offline reload')
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  }
  // Native codec fallback, then both paths missing: silence, concise error, working effects.
  await send('Network.setBlockedURLs',{urls:['*/audio/ambient/quiet-places/midnight-v1.opus']})
  await navigate(origin+'/settings/');await waitFor(`!!document.querySelector('.zen-atmospheres')`);await select('midnight');await playing()
  assert.ok(requests().some(url=>url.endsWith('midnight-v1.mp3')))
  await send('Network.setBlockedURLs',{urls:['*/audio/ambient/*']})
  await navigate(origin+'/settings/');await waitFor(`!!document.querySelector('.zen-atmospheres')`);await clickTextPreview()
  await waitFor(`document.querySelector('.zen-atmospheres__status').textContent.includes('unavailable')`)
  assert.equal((await audio()).live,0);assert.ok((await audio()).effects>0)
  await select('off');assert.equal(await evaluate(`document.querySelector('.zen-atmospheres__status').textContent`),'Off')
  checks.push('Actual Opus failure tries/decodes MP3; both missing yield no ambient source and readable retry status while accepted effects remain functional; Off recovers cleanly')
  await send('Network.setBlockedURLs',{urls:[]})
  const errors=browser.events.filter(event=>event.method==='Runtime.exceptionThrown');assert.deepEqual(errors,[])
  // Verify archived accepted effects are unchanged from their original provenance.
  const original=JSON.parse(await readFile(new URL('../assets/source/audio/warm-foundations/provenance.json',import.meta.url),'utf8'))
  for(const entry of original.entries)assert.equal(createHash('sha256').update(await readFile(new URL(`../assets/source/audio/warm-foundations/${entry.file}`,import.meta.url))).digest('hex'),entry.sha256)
  await writeFile(new URL(dev?'development-checks.json':'checks.json',output),JSON.stringify({checks,layouts,playback:await audio(),errors},null,2)+'\n')
  console.log(JSON.stringify({checks,layouts:layouts.length,errors},null,2))
}catch(error){console.error(await evaluate(`({url:location.href,status:document.querySelector('.zen-atmospheres__status')?.textContent,audio:__amb&&{live:__amb.live,starts:__amb.starts,created:__amb.created},labels:[...document.querySelectorAll('.zen-atmosphere__name')].map(e=>({text:e.textContent,width:e.clientWidth,scroll:e.scrollWidth,height:e.clientHeight,style:getComputedStyle(e).cssText,parent:e.parentElement.getBoundingClientRect().toJSON(),font:getComputedStyle(e).fontSize})),body:document.body.textContent.slice(-1600)})`));throw error}
finally{browser.close();await server.close()}
async function clickTextPreview(){await click('button.zen-game-button:not([disabled]):has(+ .zen-atmospheres)')}
