// Real isolated Edge, volatile loopback handlers only; never a provider charge.
import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile,readdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {startCommercePreview} from './commerce-preview-server.mjs'
import {openBrowser,pause} from '../planning/zenplay-2/tools/browser.mjs'
const output=resolve(process.env.ZENPLAY_CONFIRMATION_EVIDENCE || 'planning/zenplay-2/evidence/star-confirmation-20261214')
const downloads=resolve('node_modules/.cache/star-confirmation-downloads-'+crypto.randomUUID())
await mkdir(output,{recursive:true});await mkdir(downloads,{recursive:true})
const fixture=await startCommercePreview({stars:true,hotReload:false,cacheDir:'node_modules/.vite-star-confirmation'})
const browser=await openBrowser(),checks=[]
const login=async email=>{
 await browser.waitFor(`!!document.querySelector('#account-email')`);await browser.click('#account-email');await browser.send('Input.insertText',{text:email});await browser.clickText('Email me a sign-in code')
 await browser.waitFor(`!!document.querySelector('#account-code')`);await browser.click('#account-code');await browser.send('Input.insertText',{text:'123456'});await browser.clickText('Verify code and sign in')
 await browser.waitFor(`document.querySelector('[data-star-total]')?.dataset.starTotal==='0'`)
 await browser.waitFor(`document.querySelector('.zp-stars-checkout fieldset')?.disabled===false`)
}
try{
 await browser.viewport(390,1050,true)
 await browser.navigate(fixture.origin+'/profile-stars/terms/')
 await browser.waitFor(`!!document.querySelector('#star-policy-title')`)
 const policy=await browser.evaluate('document.body.textContent')
 for(const text of ['1–25','£2 each','£2–£50 total','profile-stars-live-gbp2-20261214-v2','14 calendar days','support@adamj.link','Adam Johnston','Live checkout is disabled','five working days','Celestial 100'])assert(policy.includes(text),text)
 assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)
 await browser.screenshot(resolve(output,'policy-phone.png'));checks.push('390px policy has seller, price, full contract, delivery, refund/support, disabled-sales disclosure and no overflow')
 await browser.navigate(fixture.origin+'/profile/');await login('confirmation@example.test')
 await browser.click('.zp-stars-checkout summary');for(const id of ['star-adult','star-uk','star-consent'])await browser.click('#'+id)
 await browser.clickText('Buy one star · £2 simulated');await browser.waitFor(`document.body.textContent.includes('Local checkout simulation')`)
 await browser.clickText('Simulate payment success');await browser.waitFor(`!!document.querySelector('[data-star-confirmation]')`)
 const payment=[...fixture.payments.values()][0],frozen=payment.confirmation.confirmation_text
 assert.equal(await browser.evaluate("document.querySelector('[data-star-total]').dataset.starTotal"),'1')
 assert.equal(await browser.evaluate("document.querySelector('[data-star-confirmation] pre').textContent"),frozen)
 await browser.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads})
 await browser.clickText('Save complete confirmation')
 let files=[];for(let i=0;i<50;i++){files=(await readdir(downloads)).filter(x=>x.endsWith('.txt'));if(files.length)break;await pause(100)}
 assert.equal(files.length,1);assert.equal(await readFile(resolve(downloads,files[0]),'utf8'),frozen)
 await browser.click('[data-star-confirmation] summary')
 await browser.evaluate("document.querySelector('[data-star-confirmation]').scrollIntoView({block:'start'})")
 assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)
 await browser.screenshot(resolve(output,'confirmation-phone.png'))
 checks.push('Successful simulated payment shows complete confirmation automatically with one star; real download matches frozen text byte for byte')
 await fixture.deliver({id:'evt_confirmation_browser_refund',type:'charge.refunded',created:Math.floor(Date.now()/1000),livemode:false,data:{object:{id:'ch_confirmation',payment_intent:payment.payment_intent_id,amount:200,amount_refunded:200,currency:'gbp'}}})
 await browser.clickText('Restore / check stars');await browser.waitFor(`document.querySelector('[data-star-total]')?.dataset.starTotal==='0'`)
 assert.equal(await browser.evaluate("document.querySelector('[data-star-confirmation] pre').textContent"),frozen)
 assert((await browser.evaluate("document.querySelector('[data-star-confirmation]').textContent")).includes('refunded'))
 await browser.clickText('Find an older confirmation');await browser.click('.zp-stars-terms form input');await browser.send('Input.insertText',{text:payment.id});await browser.clickText('Find my confirmation')
 await browser.waitFor(`!document.body.textContent.includes('Checking your order…')`)
 assert.equal(await browser.evaluate("document.querySelector('[data-star-confirmation] pre').textContent"),frozen)
 checks.push('Refund removes ownership while retaining exact original confirmation and current refunded status; older-reference lookup works')
 await browser.clickText('Sign out');await browser.waitFor(`!document.querySelector('[data-star-confirmation]')`)
 await login('other-confirmation@example.test');assert.equal(await browser.evaluate("!!document.querySelector('[data-star-confirmation]')"),false)
 const result=await browser.evaluate(`import('/src/commerce/browser.ts').then(async m=>{try{await m.readProfileStarConfirmation(false,${JSON.stringify(payment.id)});return 'leaked'}catch{return 'denied'}})`)
 assert.equal(result,'denied');checks.push('Sign-out clears the full copy; a different account cannot display or retrieve it')
 assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 await writeFile(resolve(output,'browser.json'),JSON.stringify({at:new Date().toISOString(),checks,screenshots:2,providerCalls:0,localFixtureOnly:true},null,2)+'\n')
 console.log(JSON.stringify({passed:checks.length,screenshots:2,realProviderCalls:0}))
}finally{await browser.close();await fixture.close()}
