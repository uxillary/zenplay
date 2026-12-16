import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import config from './vite.config.mjs'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'
const output=new URL('../../planning/zenplay-2/evidence/profile-concise-v2-20261216/',import.meta.url)
await mkdir(output,{recursive:true})
const server=await createServer({...config,configFile:false,server:{host:'127.0.0.1',port:0,hmr:false,watch:null}})
await server.listen()
const origin=`http://127.0.0.1:${server.httpServer.address().port}`
const b=await openBrowser(),layouts=[]
try{
 await b.navigate(origin+'/previews/profile-concise-v2/')
 await b.waitFor(`!!document.querySelector('.empty-collection')&&[...document.images].every(x=>x.complete&&x.naturalWidth>0)`)
 for(const width of [320,390,1280]){
  await b.viewport(width,844)
  for(const tab of ['collection','showcase','account']){
   await b.click('#tab-'+tab)
   assert.ok(await b.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
   assert.equal(await b.evaluate('document.querySelectorAll("[role=tabpanel]").length'),1)
   layouts.push({width,tab,height:await b.evaluate('document.documentElement.scrollHeight')})
  }
 }
 await b.click('#tab-collection');await b.viewport(390,844)
 await b.evaluate('scrollTo(0,0)');await b.screenshot(new URL('first-visit-phone.png',output),true)
 await b.click('.explore-row');await b.waitFor('document.querySelector("dialog").open')
 const forms=[]
 for(let chapter=1;chapter<=4;chapter++){
  await b.click(`.chapter-tabs button:nth-child(${chapter})`)
  assert.equal(await b.evaluate('document.querySelectorAll(".star-grid button").length'),5)
  forms.push(...await b.evaluate('[...document.querySelectorAll(".star-grid button")].map(x=>x.getAttribute("aria-label"))'))
 }
 assert.equal(new Set(forms).size,20)
 await b.click('.chapter-tabs button:first-child')
 await b.screenshot(new URL('star-browser-phone.png',output),true)
 await b.click('.chapter-tabs button:last-child')
 await b.click('.star-grid button:last-child')
 assert.match(await b.evaluate('document.querySelector(".star-inspector").textContent'),/100 stars · £200 total/)
 await b.send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
 await b.send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
 assert.equal(await b.evaluate('document.querySelector("dialog").open'),false)
 assert.equal(await b.evaluate('document.activeElement.className'),'explore-row')
 await b.click('.sample-toggle')
 await b.waitFor(`document.querySelectorAll('.owned-stars button').length===3&&[...document.images].every(x=>x.complete&&x.naturalWidth>0)`)
 await b.click('.owned-stars button:first-child')
 assert.equal(await b.evaluate('document.querySelector(".owned-stars button").getAttribute("aria-pressed")'),'true')
 await b.viewport(1280,844);await b.screenshot(new URL('collected-desktop.png',output),true)
 await b.click('#tab-showcase');await b.click('.wide');await b.waitFor('document.querySelector("dialog").open')
 assert.equal(await b.evaluate('document.querySelector(".consent input").checked'),false)
 assert.equal(await b.evaluate('document.querySelector("dialog .primary").disabled'),true)
 await b.evaluate(`document.querySelector('dialog').close()`)
 await b.click('.study-bar button:last-child');await b.viewport(320,844)
 assert.ok(await b.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
 assert.equal(await b.evaluate('localStorage.length+sessionStorage.length'),0)
 assert.equal(await b.evaluate('indexedDB.databases().then(x=>x.length)'),0)
 assert.equal(await b.evaluate('navigator.serviceWorker.getRegistrations().then(x=>x.length)'),0)
 assert.deepEqual(b.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 const requests=b.events.filter(e=>e.method==='Network.requestWillBeSent').map(e=>e.params.request.url)
 assert.ok(requests.every(url=>url.startsWith(origin)||url.startsWith('data:')))
 await writeFile(new URL('checks.json',output),JSON.stringify({at:new Date().toISOString(),layouts,checks:['Single active view; no overflow at 320/390/1280','20 unique star forms in four five-form chapters and exact total cost','Dialog Escape and focus return','Sample wear interaction','Unchecked consent and disabled publish preview','Light theme phone reflow','No persistent storage, external requests, service worker or runtime exceptions']},null,2))
 console.log('PASS profile preview: 9 layouts, dialogs, sample states, consent, isolated storage/network')
}finally{await b.close();await server.close()}

