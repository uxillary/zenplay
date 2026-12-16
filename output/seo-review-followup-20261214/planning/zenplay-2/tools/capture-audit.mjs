import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { openBrowser, pause } from './browser.mjs'
import { gameCases } from '../../../scripts/seoCases.mjs'

const dir=resolve('planning/zenplay-2/evidence')
await mkdir(dir,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0,strictPort:true}})
const origin=`http://127.0.0.1:${server.httpServer.address().port}`
const b=await openBrowser()
const report={date:'2026-12-09',commit:'223ed52',origin,browser:b.version,method:'Fresh production build; real headless Edge; disposable profile; CSS viewport and touch emulation, not physical devices.',captures:[],interactions:[],production:[]}
const measures=`(()=>{
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)}};
 const board=document.querySelector('.zen-solitaire-table,.sudoku-board,.pairs-grid,.word-search-grid,.noughts-board,.fifteen-board,.mahjong-board,.flags-screen');
 const targets=board?[...board.querySelectorAll('button')].map(e=>({label:e.getAttribute('aria-label')||e.textContent.trim(),...rect(e)})):[];
 return {url:location.href,title:document.title,heading:document.querySelector('h1')?.textContent,viewport:{width:innerWidth,height:innerHeight},document:{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight},board:rect(board),targets:targets.slice(0,180),numberPad:rect(document.querySelector('[aria-label="Number pad"]')),words:rect(document.querySelector('.word-search-words')),text:document.body.innerText,resources:performance.getEntriesByType('resource').map(e=>({name:e.name,duration:Math.round(e.duration),transferSize:e.transferSize})),navigation:performance.getEntriesByType('navigation').map(e=>({duration:e.duration,domContentLoaded:e.domContentLoadedEventEnd,transferSize:e.transferSize})),unnamedButtons:[...document.querySelectorAll('button')].filter(e=>!e.getAttribute('aria-label')&&!e.textContent.trim()).length};
})()`
async function capture(id,width,height,full=false){
 await b.viewport(width,height)
 await b.evaluate('scrollTo(0,0)'); await pause(160)
 const file=`${id}-${width}${full?'-full':''}.png`
 await b.screenshot(resolve(dir,file),full)
 report.captures.push({id,file,...await b.evaluate(measures)})
 console.log(`CAPTURE ${file}`)
}
async function action(id,fn){try{const data=await fn();report.interactions.push({id,status:'observed',data});console.log(`ACTION ${id}`)}catch(e){report.interactions.push({id,status:'failed',error:String(e)});console.log(`ACTION FAILED ${id}: ${e.message}`)}}
try {
 for(const page of [{id:'home',path:'/',selector:'.zen-game-card'},...gameCases]){
   await b.navigate(origin+page.path);await b.waitFor(`!!document.querySelector(${JSON.stringify(page.selector)}) && !document.body.innerText.includes('Loading game')`)
   for(const [w,h] of [[320,700],[360,800],[390,844],[768,1024],[1440,1000]])await capture(page.id,w,h)
   if(['home','sudoku','pairs','word-search','mahjong'].includes(page.id))await capture(page.id,390,844,true)
 }
 for(const id of ['settings','profile','install','support']){
   await b.navigate(`${origin}/${id}/`);await b.waitFor(`!!document.querySelector('h1') && !document.body.innerText.includes('Loading ${id}')`)
   await capture(id,390,844);await capture(id,1440,1000);await capture(id,390,844,true)
 }
 await b.viewport(390,844)
 await b.navigate(origin+'/games/solitaire/');await b.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
 await action('solitaire-stock-touch-and-undo',async()=>{
   const before=await b.evaluate(`document.querySelector('button[aria-label^="Stock,"]').getAttribute('aria-label')`)
   await b.click('button[aria-label^="Stock,"]',true);await pause(400)
   const after=await b.evaluate(`document.querySelector('button[aria-label^="Stock,"]').getAttribute('aria-label')`)
   await capture('solitaire-dealt',390,844)
   await b.clickText('Undo',true);await pause(350)
   return {before,after,undo:await b.evaluate(`document.querySelector('button[aria-label^="Stock,"]').getAttribute('aria-label')`)}
 })
 await action('solitaire-hint-help-preferences',async()=>{
   await b.clickText('Hint',true);await capture('solitaire-hint',390,844)
   await b.click('summary[aria-label="Help and rules"]',true);await capture('help',390,844,true)
   await b.clickText('Close Help',true)
   await b.click('button[aria-label="Accessibility preferences"]',true);await capture('display-dialog',390,844)
   await b.clickText('Return to game',true)
   await b.clickText('Menu',true);await capture('solitaire-menu',390,844)
   await b.clickText('Appearance',true);await capture('solitaire-appearance',390,844)
   return await b.evaluate('document.body.innerText')
 })
 await b.navigate(origin+'/games/sudoku/');await b.waitFor(`!!document.querySelector('.sudoku-board')`)
 await action('sudoku-touch-enter-notes-undo',async()=>{
   await b.click('.sudoku-cell[aria-label*="empty"]',true)
   const selected=await b.evaluate(`document.querySelector('.sudoku-selected-cell')?.getAttribute('aria-label')`)
   await b.click('button[aria-label="Enter 1"]',true)
   const entered=await b.evaluate(`document.querySelector('.sudoku-selected-cell')?.getAttribute('aria-label')`)
   await b.clickText('Undo',true);await b.clickText('Notes',true)
   await b.click('button[aria-label="Toggle note 2"]',true);await capture('sudoku-notes',390,844,true)
   return {selected,entered,notes:await b.evaluate(`document.querySelector('.sudoku-selected-cell')?.getAttribute('aria-label')`)}
 })
 await b.navigate(origin+'/games/pairs/');await b.waitFor(`!!document.querySelector('.pairs-grid')`)
 await action('pairs-touch-reveal',async()=>{
   await b.click('.pairs-grid button',true);await capture('pairs-revealed',390,844)
   return await b.evaluate(`document.querySelector('.pairs-grid').innerText`)
 })
 await b.navigate(origin+'/games/word-search/');await b.waitFor(`!!document.querySelector('.word-search-grid')`)
 await action('word-search-touch-and-hint',async()=>{
   await b.click('[data-word-cell="0"]',true);await b.click('[data-word-cell="1"]',true)
   await b.clickText('Hint',true);await capture('word-search-hint',390,844,true)
   return await b.evaluate(`document.querySelector('.word-search-paper [role=status]').textContent`)
 })
 await b.navigate(origin+'/games/noughts-crosses/');await b.waitFor(`!!document.querySelector('.noughts-board')`)
 await action('noughts-two-player-complete-round',async()=>{
   for(const n of [0,3,1,4,2])await b.click(`.noughts-board button:nth-child(${n+1})`,true)
   await capture('noughts-win',390,844)
   return await b.evaluate('document.body.innerText')
 })
 await b.navigate(origin+'/games/fifteen/');await b.waitFor(`!!document.querySelector('.fifteen-board')`)
 await action('fifteen-touch-legal-slide',async()=>{
   const before=await b.evaluate(`document.querySelector('.fifteen-board').innerText`)
   await b.click('.fifteen-board button[aria-disabled="false"]',true)
   const after=await b.evaluate(`document.querySelector('.fifteen-board').innerText`)
   await capture('fifteen-moved',390,844);return {before,after}
 })
 await b.navigate(origin+'/games/mahjong/');await b.waitFor(`!!document.querySelector('.mahjong-board')`)
 await action('mahjong-touch-select-and-hint',async()=>{
   await b.click('.mahjong-board button[aria-disabled="false"]',true)
   const selected=await b.evaluate(`document.querySelector('.mahjong-board button[aria-pressed=true]')?.getAttribute('aria-label')`)
   await b.click('button[aria-label^="Hint"]',true);await capture('mahjong-hint',390,844)
   return {selected,text:await b.evaluate('document.body.innerText')}
 })
 await b.navigate(origin+'/games/flags/');await b.waitFor(`!!document.querySelector('.flags-setup')`)
 await action('flags-touch-start-answer-feedback',async()=>{
   await b.clickText('Start game',true)
   for(const [w,h] of [[320,700],[360,800],[390,844],[768,1024],[1440,1000]])await capture('flags-question',w,h)
   await b.viewport(390,844);await b.click('[aria-label="Country choices"] button',true)
   await capture('flags-feedback',390,844,true)
   return await b.evaluate('document.body.innerText')
 })
 // Read-only public production observation, never authenticate or change settings.
 for(const path of ['/','/games/solitaire/','/games/sudoku/','/robots.txt','/sitemap.xml']){
   await action(`production${path}`,async()=>{
     await b.navigate('https://playadfree.games'+path)
     const snapshot=await b.evaluate(`({url:location.href,title:document.title,h1:document.querySelector('h1')?.textContent,text:document.body.innerText.slice(0,16000),scripts:[...document.scripts].map(s=>s.src),canonical:document.querySelector('link[rel=canonical]')?.href,robots:document.querySelector('meta[name=robots]')?.content,gameWorkspace:!!document.querySelector('.zen-game-shell'),navigation:performance.getEntriesByType('navigation').map(e=>({responseStatus:e.responseStatus,transferSize:e.transferSize}))})`)
     report.production.push({path,...snapshot})
     if(path==='/'){await b.viewport(1440,1000);await b.screenshot(resolve(dir,'production-home-1440.png'));await b.viewport(390,844);await b.screenshot(resolve(dir,'production-home-390.png'))}
     if(path==='/games/solitaire/')await b.screenshot(resolve(dir,'production-solitaire-390.png'))
     return snapshot
   })
 }
 report.errors=b.events.filter(e=>e.method==='Runtime.exceptionThrown'||e.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(e.params.type))
 report.responses=b.events.filter(e=>e.method==='Network.responseReceived').map(e=>({url:e.params.response.url,status:e.params.response.status,mimeType:e.params.response.mimeType,headers:Object.fromEntries(Object.entries(e.params.response.headers).filter(([k])=>/content-type|x-robots|cache-control|location|server/i.test(k)))}))
} finally {
 await writeFile(resolve(dir,'audit.json'),JSON.stringify(report,null,2))
 b.close();await new Promise(r=>server.httpServer.close(r))
 console.log(`Saved ${report.captures.length} captures and ${report.interactions.length} interactions`)
}
