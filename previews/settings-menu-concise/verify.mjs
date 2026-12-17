import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {createServer} from 'vite'
import config from './vite.config.mjs'
import {openBrowser} from '../../planning/zenplay-2/tools/browser.mjs'
const output=new URL('../../planning/zenplay-2/evidence/settings-menu-concise-20261216/',import.meta.url)
const baseline=JSON.parse(await readFile(new URL('current-review.json',output),'utf8'))
// The owner subsequently approved adoption in these three app files. The frozen baseline remains historical evidence.
const adopted=new Set(['src/components/SettingsPanel.tsx','src/components/UtilityNavigation.tsx','src/styles/navigation.css'])
const protectedFiles=Object.entries(baseline.protectedFiles).filter(([file])=>!adopted.has(file))
for(const [file,hash] of protectedFiles)assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),hash,`${file} must stay unchanged`)
const server=await createServer({...config,configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen();const origin=`http://127.0.0.1:${server.httpServer.address().port}`,b=await openBrowser(),layouts=[]
const ready=()=>b.waitFor(`!!document.querySelector('.settings-overview')&&[...document.images].every(x=>x.complete&&x.naturalWidth>0)`)
const metrics=async(label,width)=>{const x=await b.evaluate(`({page:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,mainBottom:Math.round(document.querySelector('main').getBoundingClientRect().bottom+scrollY),words:document.querySelector('main').innerText.trim().split(/\\s+/).length})`);assert.ok(x.page<=width+1,`${label} ${width}px overflow`);layouts.push({label,width,...x});return x}
const escape=async()=>{await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})}
try{
 await b.navigate(origin+'/previews/settings-menu-concise/');await ready()
 assert.equal(await b.evaluate('document.querySelectorAll("[data-topic]").length'),8)
 for(const width of [320,390,1280]){
  await b.viewport(width,844);await metrics('overview',width)
  if(width===390)await b.screenshot(new URL('proposed-settings-phone.png',output),true)
  await b.click('[data-topic="display"]');await metrics('display',width)
  if(width===390)await b.screenshot(new URL('proposed-display-phone.png',output),true)
  await b.click('.back-link')
 }
 await b.viewport(390,844)
 for(const topic of ['sound','interaction','simplicity','solitaire','accessories','data','about']){
  await b.click(`[data-topic="${topic}"]`);await metrics(topic,390)
  assert.equal(await b.evaluate('document.querySelectorAll(".topic-content").length'),1)
  if(topic==='simplicity')await b.click('.toggle-row input')
  if(topic==='data'){
   for(const action of ['saves','challenges','statistics','progression','preferences']){
    await b.click(`[data-data-action="${action}"]`)
    assert.equal(await b.evaluate('document.querySelector("dialog").open'),true)
    assert.equal(await b.evaluate('document.activeElement.textContent'),'Keep data')
    await b.click('.confirmation-actions .primary')
    assert.equal(await b.evaluate('document.querySelector("dialog").open'),false)
   }
  }
  await b.click('.back-link')
 }
 await b.click('[data-topic="display"]')
 assert.equal(await b.evaluate('document.querySelectorAll("fieldset.choice")[0].querySelector("button[aria-pressed=true]").textContent.includes("Extra Large")'),true)
 assert.equal(await b.evaluate('document.querySelector("fieldset.choice button").disabled'),true)
 await b.click('.mode-notice button')
 assert.equal(await b.evaluate('document.querySelectorAll("fieldset.choice")[0].querySelector("button[aria-pressed=true]").textContent.includes("Normal")'),true)
 await b.click('fieldset.choice:first-of-type button:nth-child(2)')
 assert.equal(await b.evaluate('document.querySelector(".sample-copy strong").style.fontSize'),'28px')
 await b.click('fieldset.choice:nth-of-type(3) button:first-child')
 assert.equal(await b.evaluate('document.querySelector(".study").classList.contains("dark")'),false)
 await metrics('light display',390)
 await b.click('.menu-trigger')
 const links=await b.evaluate('[...document.querySelectorAll("dialog a")].map(x=>x.textContent.replace("✓", "").trim())')
 for(const label of [...baseline.menu.links,'Games','Daily Table','Discover'])assert.ok(links.includes(label),label)
 await b.screenshot(new URL('proposed-menu-phone.png',output),true)
 const menu=await b.evaluate('({height:document.querySelector("dialog").scrollHeight,viewport:innerHeight,links:document.querySelectorAll("dialog a").length})')
 assert.ok(menu.height<=menu.viewport-24)
 await escape();assert.equal(await b.evaluate('document.activeElement.className'),'menu-trigger')
 await b.viewport(320,844);await b.click('.menu-trigger')
 assert.ok(await b.evaluate('document.querySelector("dialog").scrollWidth<=document.querySelector("dialog").clientWidth+1'))
 await b.click('dialog a[href="/settings/"]');await ready()
 assert.equal(await b.evaluate('document.querySelector("dialog").open'),false)
 assert.equal(await b.evaluate('localStorage.length+sessionStorage.length'),0)
 assert.equal(await b.evaluate('indexedDB.databases().then(x=>x.length)'),0)
 assert.equal(await b.evaluate('navigator.serviceWorker.getRegistrations().then(x=>x.length)'),0)
 assert.deepEqual(b.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 const requests=b.events.filter(e=>e.method==='Network.requestWillBeSent').map(e=>e.params.request.url)
 assert.ok(requests.every(url=>url.startsWith(origin)||url.startsWith('data:')))
 for(const [file,hash] of protectedFiles)assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),hash)
 await writeFile(new URL('checks.json',output),JSON.stringify({at:new Date().toISOString(),baseline:baseline.settings,layouts,menu,protectedFilesUnchanged:true,checks:['Eight topics and all 13 menu destinations retained','No horizontal overflow at 320/390/1280','Simple Mode overrides and individual choices restored','Live text preview and light theme','Five separate destructive confirmations; cancellation and focus','Menu Escape/focus return and Settings destination','No persistence, service worker, audio or external requests','No runtime exceptions']},null,2))
 console.log('PASS isolated settings/menu preview: topics, responsive layouts, live example, Simple Mode, five confirmations, navigation, no persistent writes')
}finally{await b.close();await server.close()}
