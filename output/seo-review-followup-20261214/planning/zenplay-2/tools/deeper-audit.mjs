import { preview } from 'vite'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { openBrowser, pause } from './browser.mjs'
import { WORD_SEARCH_PUZZLES } from '../../../src/games/wordSearch/model/puzzles.ts'
const server=await preview({preview:{host:'127.0.0.1',port:0,strictPort:true}}),b=await openBrowser()
const origin=`http://127.0.0.1:${server.httpServer.address().port}`,results=[]
async function run(id,fn){try{results.push({id,result:await fn()});console.log(id)}catch(e){results.push({id,error:String(e)})}}
try{
 await b.viewport(390,844)
 await b.navigate(origin+'/games/fifteen/');await b.waitFor(`!!document.querySelector('.fifteen-board')`)
 await run('fifteen-adjacent-slide',async()=>{
  const before=await b.evaluate(`document.querySelector('.fifteen-board').innerText`)
  await b.evaluate(`(()=>{const a=[...document.querySelectorAll('.fifteen-board button')];const i=a.findIndex(e=>e.dataset.tile==='');const j=i%4>0?i-1:i+1;a[j].dataset.zp01Adjacent='true'})()`)
  await b.click('[data-zp01-adjacent]',true);await pause(350)
  const after=await b.evaluate(`document.querySelector('.fifteen-board').innerText`)
  await b.screenshot(resolve('planning/zenplay-2/evidence/fifteen-legal-slide-390.png'))
  if(before===after)throw Error('No board movement observed')
  return {before,after}
 })
 await b.navigate(origin+'/games/word-search/');await b.waitFor(`!!document.querySelector('.word-search-grid')`)
 await run('word-search-complete-word-by-touch-endpoints',async()=>{
  const w=WORD_SEARCH_PUZZLES[0].words[0]
  await b.click(`[data-word-cell="${w.cells[0].row*8+w.cells[0].column}"]`,true)
  const end=w.cells.at(-1);await b.click(`[data-word-cell="${end.row*8+end.column}"]`,true)
  const found=await b.evaluate(`document.querySelector('.word-search-word--found')?.textContent`)
  if(!found)throw Error('No found word observed')
  await b.screenshot(resolve('planning/zenplay-2/evidence/word-search-found-390.png'))
  return {word:w.word,found}
 })
 await b.navigate(origin+'/games/mahjong/');await b.waitFor(`!!document.querySelector('.mahjong-board')`)
 await run('mahjong-remove-pair-undo',async()=>{
  const matches=await b.evaluate(`(()=>{const a=[...document.querySelectorAll('.mahjong-board button[aria-disabled=false]')];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i].getAttribute('aria-label').split(',')[0]===a[j].getAttribute('aria-label').split(',')[0]){a[i].dataset.zp01A='1';a[j].dataset.zp01B='1';return [a[i].getAttribute('aria-label'),a[j].getAttribute('aria-label')]};return null})()`)
  if(!matches)throw Error('No exact free pair in random deal')
  const before=await b.evaluate(`document.querySelectorAll('.mahjong-board button').length`)
  await b.click('[data-zp01-a]',true);await b.click('[data-zp01-b]',true);await pause(300)
  const after=await b.evaluate(`document.querySelectorAll('.mahjong-board button').length`)
  await b.clickText('Undo',true);await pause(300)
  const undo=await b.evaluate(`document.querySelectorAll('.mahjong-board button').length`)
  return {matches,before,after,undo}
 })
 await b.navigate(origin+'/games/flags/');await b.waitFor(`!!document.querySelector('.flags-setup')`)
 await run('flags-complete-ten-question-round',async()=>{
  await b.clickText('Start game',true)
  for(let i=0;i<10;i++){
   await b.click('[aria-label="Country choices"] button',true)
   await b.evaluate(`(()=>{const e=[...document.querySelectorAll('button')].find(e=>/Next flag|See results/.test(e.textContent));if(!e)throw Error('No next button');e.dataset.zp01Next='true'})()`)
   await b.click('[data-zp01-next]',true)
  }
  const text=await b.evaluate('document.body.innerText')
  await b.screenshot(resolve('planning/zenplay-2/evidence/flags-results-390.png'))
  return text
 })
}finally{await writeFile(resolve('planning/zenplay-2/evidence/deeper-interactions.json'),JSON.stringify(results,null,2));b.close();await new Promise(r=>server.httpServer.close(r))}
