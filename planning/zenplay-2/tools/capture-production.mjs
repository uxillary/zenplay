import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { openBrowser, pause } from './browser.mjs'
const dir=resolve('planning/zenplay-2/evidence')
await mkdir(dir,{recursive:true})
const b=await openBrowser(), report={date:'2026-12-09',browser:b.version,scope:'Read-only public pages, fresh disposable profile; run outside restricted network sandbox.',pages:[],discovery:[]}
try{
 for(const id of ['home','solitaire','sudoku','pairs','word-search','noughts-crosses','fifteen','mahjong','flags']){
  const path=id==='home'?'/':`/games/${id}/`
  await b.viewport(390,844);await b.navigate('https://playadfree.games'+path);await pause(1600)
  await b.screenshot(resolve(dir,`live-${id}-390.png`))
  if(['home','solitaire'].includes(id)){await b.viewport(1440,1000);await b.screenshot(resolve(dir,`live-${id}-1440.png`))}
  const page=await b.evaluate(`({url:location.href,title:document.title,heading:document.querySelector('h1')?.textContent,indexing:document.documentElement.dataset.indexing,robots:document.querySelector('meta[name=robots]')?.content,canonical:document.querySelector('link[rel=canonical]')?.href,manifest:document.querySelector('link[rel=manifest]')?.getAttribute('href'),workspace:!!document.querySelector('.zen-game-shell'),icons:!!document.querySelector('.zen-game-card__artwork'),text:document.body.innerText.slice(0,14000),scripts:[...document.scripts].filter(s=>s.src).map(s=>{const u=new URL(s.src);return u.origin+u.pathname}),resources:performance.getEntriesByType('resource').map(e=>{const u=new URL(e.name);return u.origin+u.pathname})})`)
  report.pages.push({id,path,...page});console.log(`LIVE ${id} ${page.title}`)
 }
 for(const path of ['/robots.txt','/sitemap.xml','/manifest.webmanifest','/manifests/solitaire.webmanifest']){
  const r=await fetch('https://playadfree.games'+path)
  const body=await r.text()
  report.discovery.push({path,status:r.status,headers:Object.fromEntries([...r.headers].filter(([k])=>/content-type|x-robots|cache-control/i.test(k))),body:body.slice(0,6000)})
 }
 report.responses=b.events.filter(e=>e.method==='Network.responseReceived').map(e=>({url:(()=>{const u=new URL(e.params.response.url);return u.origin+u.pathname})(),status:e.params.response.status,headers:Object.fromEntries(Object.entries(e.params.response.headers).filter(([k])=>/content-type|x-robots|cache-control/i.test(k)))}))
 report.errors=b.events.filter(e=>e.method==='Runtime.exceptionThrown')
}finally{await writeFile(resolve(dir,'production.json'),JSON.stringify(report,null,2));b.close()}
