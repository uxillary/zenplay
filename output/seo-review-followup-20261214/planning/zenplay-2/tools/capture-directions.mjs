import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createReviewServer } from './serve.mjs'
import { openBrowser, pause } from './browser.mjs'
const server=await createReviewServer(0), b=await openBrowser()
const origin=`http://127.0.0.1:${server.address().port}/planning/zenplay-2/`
const dir=resolve('planning/zenplay-2/evidence/directions');await mkdir(dir,{recursive:true})
const report={date:'2026-12-09',browser:b.version,captures:[],issues:[]}
try{
 for(const direction of ['classic-premium','modern-calm','cosy-arcade']){
  for(const scene of ['home','solitaire-mobile','solitaire-desktop','sudoku','settings','daily','progress']){
   const widths=scene==='solitaire-mobile'?[320,360,390]:scene==='solitaire-desktop'?[1440]:[390,1440]
   for(const w of widths){
    const h=w<768?844:1000
    await b.viewport(w,h);await b.navigate(`${origin}directions/${direction}.html?scene=${scene}&clean=1`)
    await b.waitFor(`!!document.querySelector('.canvas main')`);await pause(180)
    const file=`${direction}-${scene}-${w}.png`;await b.screenshot(resolve(dir,file))
    if(w===390&&['home','settings','daily','progress'].includes(scene))await b.screenshot(resolve(dir,`${direction}-${scene}-${w}-full.png`),true)
    const metrics=await b.evaluate(`({width:innerWidth,documentWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,images:[...document.images].filter(e=>!e.complete||e.naturalWidth===0).map(e=>e.src),h1:document.querySelector('h1')?.textContent,buttons:[...document.querySelectorAll('button')].filter(e=>!e.textContent.trim()&&!e.getAttribute('aria-label')).length})`)
    if(metrics.documentWidth>w||metrics.images.length)report.issues.push({direction,scene,w,metrics})
    report.captures.push({direction,scene,file,w,h,...metrics});console.log(`STUDY ${file}`)
   }
  }
 }
 report.errors=b.events.filter(e=>e.method==='Runtime.exceptionThrown')
}finally{await writeFile(resolve(dir,'verification.json'),JSON.stringify(report,null,2));b.close();await new Promise(r=>server.close(r))}
