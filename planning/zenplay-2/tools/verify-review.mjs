import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { createReviewServer } from './serve.mjs'
import { openBrowser, pause } from './browser.mjs'
const root=resolve('planning/zenplay-2'),server=await createReviewServer(0),origin=`http://127.0.0.1:${server.address().port}`
const result={date:'2026-12-09',links:0,broken:[],pages:[],interactions:[],errors:[]}
const html=[]
for(const dir of ['', 'reports','directions'])for(const name of await readdir(resolve(root,dir)))if(name.endsWith('.html'))html.push(resolve(root,dir,name))
for(const file of html){const body=(await readFile(file,'utf8')).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');for(const [,url]of body.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)){
 if(/^(https?:|data:)/.test(url))continue
 const path=resolve(dirname(file),decodeURIComponent(url.split(/[?#]/)[0])).replaceAll('\\','/')
 if(!path.startsWith(resolve('.').replaceAll('\\','/')+'/')){result.broken.push({file,url});continue}
 const request=await fetch(origin+'/'+path.slice(resolve('.').length+1));result.links++;if(!request.ok)result.broken.push({file,url,status:request.status})
}}
const b=await openBrowser()
try{
 for(const [path,width,height]of [['index.html',1440,1000],['index.html',320,700],['gallery.html',390,844],['reports/roadmap.html',390,844]]){
  await b.viewport(width,height);await b.navigate(origin+'/planning/zenplay-2/'+path);await pause(200)
  const metrics=await b.evaluate(`({width:innerWidth,documentWidth:document.documentElement.scrollWidth,h1:document.querySelector('h1')?.textContent,brokenImages:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)})`)
  result.pages.push({path,width,...metrics});await b.screenshot(resolve(root,'evidence',`review-${path.split('/').at(-1).replace('.html','')}-${width}.png`))
 }
 await b.navigate(origin+'/planning/zenplay-2/gallery.html')
 await b.evaluate(`document.getElementById('group').value='Live production';document.getElementById('group').dispatchEvent(new Event('input'))`)
 result.interactions.push({id:'gallery-filter',text:await b.evaluate(`document.getElementById('count').textContent`)})
 for(const dir of ['classic-premium','modern-calm','cosy-arcade']){
  await b.viewport(390,844);await b.navigate(origin+'/planning/zenplay-2/directions/'+dir+'.html?scene=settings&clean=1')
  await b.click('button[aria-label="Gentle sounds"]',true)
  result.interactions.push({id:dir+'-toggle',on:await b.evaluate(`document.querySelector('button[aria-label="Gentle sounds"]').getAttribute('aria-checked')`)})
  await b.navigate(origin+'/planning/zenplay-2/directions/'+dir+'.html?scene=sudoku&clean=1')
  const metrics=await b.evaluate(`({documentWidth:document.documentElement.scrollWidth,padWidths:[...document.querySelectorAll('.button.number')].map(e=>Math.round(e.getBoundingClientRect().width))})`)
  result.pages.push({path:dir+'-sudoku-final',width:390,...metrics})
 }
 result.errors=b.events.filter(e=>e.method==='Runtime.exceptionThrown')
}finally{b.close();await new Promise(r=>server.close(r));await writeFile(resolve(root,'evidence/review-verification.json'),JSON.stringify(result,null,2))}
console.log(JSON.stringify(result,null,2))
if(result.broken.length||result.errors.length||result.pages.some(p=>p.documentWidth>p.width||p.brokenImages?.length))process.exitCode=1
