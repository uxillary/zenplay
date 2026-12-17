import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {startCommercePreview} from './commerce-preview-server.mjs'
import {openBrowser,pause} from '../planning/zenplay-2/tools/browser.mjs'
const before=process.argv.includes('--before')
const output=process.env.ZENPLAY_STAR_LAYOUT_EVIDENCE??'planning/zenplay-2/evidence/star-mobile-alignment-20261216'
await mkdir(output,{recursive:true})
console.log('Starting local star layout fixture')
const fixture=await startCommercePreview({stars:true,hotReload:false,cacheDir:'node_modules/.vite-star-mobile-alignment'})
console.log('Opening isolated browser at '+fixture.origin)
const browser=await openBrowser(),results=[]
const measure=()=>browser.evaluate(`(()=>{
 const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}
 const pair=document.querySelector('.zp-stars-transform-pair'),pairCircles=pair?[...pair.querySelectorAll('.zp-star-portrait')].map(box):[]
 const caption=document.querySelector('.zp-stars-jewel > span:last-child'),c=box(caption),mount=box(caption.parentElement)
 return {viewport:innerWidth,page:document.documentElement.scrollWidth,pairCentreDifference:pairCircles.length===2?Math.abs(pairCircles[0].y+pairCircles[0].height/2-pairCircles[1].y-pairCircles[1].height/2):null,captionFits:c.x>=mount.x&&c.x+c.width<=mount.x+mount.width+1,portraits:[...document.querySelectorAll('.zp-star-portrait')].filter(e=>e.getBoundingClientRect().width&&e.getBoundingClientRect().height).map(e=>{
 const img=e.querySelector('img'),p=box(e),i=box(img),parent=box(e.parentElement),style=getComputedStyle(e)
 return {stage:e.dataset.starPortrait,context:e.parentElement.className,portrait:p,image:i,parent,dx:i.x+i.width/2-p.x-p.width/2,dy:i.y+i.height/2-p.y-p.height/2,display:style.display}
 })}
})()`)
try{
 console.log('Inspecting mobile star portraits')
 await browser.viewport(390,1000,true);await browser.navigate(fixture.origin+'/profile/')
 await browser.waitFor("!!document.querySelector('.zp-stars-jewel .zp-star-portrait img')")
 await browser.waitFor("[...document.querySelectorAll('.zp-star-portrait img')].every(i=>i.complete&&i.naturalWidth>0)")
 await pause(700)
 await browser.evaluate("document.querySelector('.zp-stars-showcase').scrollIntoView({block:'start'})")
 if(before)await browser.screenshot(resolve(output,'before-390.png'))
 for(const width of [320,390,768,1280]){
  await browser.viewport(width,1000,width<768);await pause(150)
  results.push({view:'guest',...await measure()})
 }
 await browser.viewport(390,1000,true);await browser.clickText('See all 20 stars')
 await browser.click('[data-star-stage="celestial"]');await pause(700)
 results.push({view:'celestial-preview',...await measure()})
 await browser.click('#account-email');await browser.send('Input.insertText',{text:'mobile-alignment@example.test'});await browser.clickText('Email me a sign-in code')
 await browser.waitFor("!!document.querySelector('#account-code')");await browser.click('#account-code');await browser.send('Input.insertText',{text:'123456'});await browser.clickText('Verify code and sign in')
 await browser.waitFor("[...document.querySelectorAll('button')].some(b=>b.textContent==='Sign out')")
 const account=fixture.controls.users.get('mobile-alignment@example.test')
 const id=crypto.randomUUID();fixture.payments.set(id,{id,account_id:account.id,offer_id:'profile_star_2_gbp',amount_minor:1000,currency:'GBP',star_quantity:5,provider_livemode:false,status:'paid',created_at:new Date().toISOString()})
 await browser.navigate(fixture.origin+'/profile/');await browser.waitFor("document.querySelector('[data-star-total]')?.dataset.starTotal==='5'");await pause(700)
 for(const width of [320,390,768,1280]){
  await browser.viewport(width,1000,width<768);await pause(150)
  results.push({view:'owned',...await measure()})
 }
 await browser.viewport(390,1000,true)
 if(before){await browser.evaluate("document.querySelector('.zp-hub-identity').scrollIntoView({block:'start'})");await browser.screenshot(resolve(output,'before-owned-390.png'))}
 if(!before){
  for(const result of results){assert(result.page<=result.viewport+1,'Page overflow at '+result.viewport);assert(result.captionFits,'Caption clips');if(result.pairCentreDifference!==null)assert(result.pairCentreDifference<=1,'Current and next circles misalign');for(const p of result.portraits){assert(Math.abs(p.dx)<=1&&Math.abs(p.dy)<=1,'Off-centre portrait: '+JSON.stringify(p));assert(Math.abs(p.image.width-p.image.height)<=1,'Stretched artwork: '+JSON.stringify(p));assert(p.image.width<=p.portrait.width+1,'Artwork overflows circle');if(p.context.includes('zp-stars-jewel'))assert(Math.abs(p.portrait.x+p.portrait.width/2-p.parent.x-p.parent.width/2)<=1,'Portrait is off-centre in its mount')}}
  await browser.evaluate("document.querySelector('.zp-stars-showcase').scrollIntoView({block:'start'})")
  await browser.screenshot(resolve(output,'after-390.png'))
  await browser.evaluate("document.querySelector('.zp-stars-transformation').scrollIntoView({block:'start'})")
  await browser.screenshot(resolve(output,'after-journey-390.png'))
  if(process.env.ZENPLAY_STAR_STUDIO_REVIEW==='1'){
   assert.equal(await browser.evaluate("document.querySelectorAll('[data-chapter-reward]').length"),4)
   await browser.click('[data-stars-view="style"]');await browser.waitFor("!document.querySelector('#star-panel-style').hidden")
   await browser.click('[data-star-setting="velvet"]');await browser.waitFor("document.querySelector('.zp-stars-showcase').dataset.starDisplay==='velvet'")
   assert.equal(await browser.evaluate("document.querySelector('[data-profile-star]').dataset.profileStar"),'emerald')
   await browser.click('[data-stars-view="looks"]');await browser.waitFor("!document.querySelector('#star-panel-looks').hidden")
   await browser.click('[data-stars-view="jewels"]');await browser.waitFor("!document.querySelector('#star-panel-jewels').hidden")
   await browser.clickText('See all 20 stars');assert.equal(await browser.evaluate("document.querySelectorAll('[data-star-stage]').length"),20)
   await browser.viewport(1280,1000,false);await browser.evaluate("document.querySelector('.zp-stars').scrollIntoView({block:'start'})")
   await browser.waitFor("[...document.querySelectorAll('.zp-star-portrait img')].every(i=>i.complete&&i.naturalWidth>0)")
   await browser.evaluate("Promise.all([...document.querySelectorAll('.zp-star-portrait img')].map(i=>i.decode()))");await pause(600)
   await browser.screenshot(resolve(output,'studio-desktop.png'))
   await browser.viewport(390,1000,true);await browser.evaluate("document.documentElement.classList.add('dark');document.querySelector('.zp-stars').scrollIntoView({block:'start'})")
   assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)
   await browser.screenshot(resolve(output,'studio-dark-phone.png'))
   await browser.evaluate("document.documentElement.classList.remove('dark');document.documentElement.classList.add('high-contrast')")
   assert.equal(await browser.evaluate("getComputedStyle(document.querySelector('.zp-stars-showcase')).color"),'rgb(0, 0, 0)')
   assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)
   await browser.evaluate("document.documentElement.classList.remove('high-contrast')")
  }
 }
 assert.equal(fixture.calls.length,0)
 assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 const studioReview=process.env.ZENPLAY_STAR_STUDIO_REVIEW==='1'?{allTwentyForms:true,workspaceTabs:true,settingPreviewPreservesOwnership:true,darkMode:true,highContrast:true}:undefined
 await writeFile(output+'/'+(before?'before':'after')+'.json',JSON.stringify({results,studioReview,providerCalls:0,hostedChanges:0},null,2)+'\n')
 console.log(JSON.stringify({checks:results.length,widths:[320,390,768,1280],providerCalls:fixture.calls.length,passed:true}))
}finally{await browser.close();await fixture.close()}
