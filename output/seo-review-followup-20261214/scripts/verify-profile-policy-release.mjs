// Actual built review artifact, real auth/live reads, no checkout or provider writes.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import {openBrowser} from '../planning/zenplay-2/tools/browser.mjs'
import {projectKeys,readState,testClient,adminClient} from './hosted-payment-tools.mjs'
import {output as preparedOutput} from './profile-policy-release-tools.mjs'
const output=process.env.ZENPLAY_PROFILE_POLICY_EVIDENCE||preparedOutput
await mkdir(output,{recursive:true})
const c=JSON.parse(await readFile(preparedOutput+'/candidate.json','utf8')),info=JSON.parse(await readFile(preparedOutput+'/preview.json','utf8'))
info.origin=process.env.ZENPLAY_PROFILE_POLICY_ORIGIN||'http://127.0.0.1:5173'
assert(['http://127.0.0.1:5173','https://playadfree.games'].includes(info.origin))
assert(c.reviewCheckoutLocked);assert.equal(info.candidateSha256,c.candidateSha256)
const browser=await openBrowser(),checks=[],layouts=[]
const {evaluate,navigate,click,clickText,waitFor}=browser
let checkoutRequests=0
const screenshots=process.env.ZENPLAY_PROFILE_POLICY_CAPTURES==='0'?0:2
// No request to create-profile-checkout is permitted during this review.
const keys=projectKeys(),users=(await readState()).users,admin=adminClient(keys)
const inventory=async()=>{const p=await admin.from('support_payments').select('*',{count:'exact',head:true}),e=await admin.from('support_payment_events').select('*',{count:'exact',head:true}),g=await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').single(),s=await admin.from('profile_star_control').select('test_checkout_enabled,live_checkout_enabled').single();for(const r of [p,e,g,s])assert.equal(r.error,null);assert.deepEqual(g.data,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false});assert.deepEqual(s.data,{test_checkout_enabled:false,live_checkout_enabled:false});return{payments:p.count,events:e.count,global:g.data,stars:s.data}}
const before=await inventory()
const downloads=resolve(output,'downloads-'+crypto.randomUUID())
await mkdir(downloads,{recursive:true})
try{
 await browser.send('Network.enable')
 await browser.viewport(390,1000,true);await navigate(info.origin+'/profile/')
 await waitFor("!!document.querySelector('.zp-stars')")
 assert.equal(await evaluate("!!document.querySelector('#profile-showcase')"),false)
 assert.equal(await evaluate("document.querySelectorAll('[data-star-stage]').length"),5)
 await clickText('See all 20 stars')
 assert.equal(await evaluate("document.querySelectorAll('[data-star-stage]').length"),20)
 await click('[data-star-stage="celestial"]')
 assert.match(await evaluate("document.querySelector('[data-star-stage=\"celestial\"]').textContent"),/£200/)
 for(const width of [320,390,768,1440]){
  await browser.viewport(width,1000,width<768)
  const fits=await evaluate('document.documentElement.scrollWidth<=innerWidth+1');assert(fits)
  layouts.push({width,fits})
 }
 await browser.viewport(390,1000,true);await navigate(info.origin+'/profile/');await waitFor("!!document.querySelector('.zp-stars')")
 if(screenshots)await browser.screenshot(resolve(output,'profile-phone.png'))
 checks.push('Private Profile, all 20 previews and honest GBP 200 final milestone; no public-showcase controls; reflow at four widths')
 const {session}=await testClient(keys,users[0])
 await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(info.origin)}){localStorage.setItem(${JSON.stringify('sb-'+new URL(keys.url).hostname.split('.')[0]+'-auth-token')},${JSON.stringify(JSON.stringify(session))})}`})
 await navigate(info.origin+'/profile/');await waitFor("[...document.querySelectorAll('button')].some(b=>b.textContent==='Sign out')")
 await waitFor("document.querySelector('[data-star-total]')?.dataset.starTotal==='0'")
 await click('.zp-stars-checkout summary')
 const button=await evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Buy one star'))?.disabled")
 assert.equal(button,true)
 assert.equal(await evaluate("!!document.querySelector('[data-star-confirmation]')"),false)
 assert.match(await evaluate('document.body.textContent'),/New star purchases are currently unavailable/)
 assert.match(await evaluate('document.body.textContent'),/connected|Connect this progress|last saved/i)
 checks.push('Existing disposable account signs into the exact built artifact; live ownership stays zero, test orders absent, buy disabled and existing account sync available')
 await navigate(info.origin+'/profile-stars/terms/');await waitFor("!!document.querySelector('#star-policy-title')")
 const text=await evaluate('document.body.textContent')
 for(const value of ['1–25','£2 each','£2–£50 total','14 calendar days','Live checkout is disabled','profile-stars-live-gbp2-20261214-v2'])assert(text.includes(value),value)
 assert(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
 if(screenshots)await browser.screenshot(resolve(output,'policy-phone.png'))
 await browser.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads})
 await clickText('Save complete purchase terms')
 const downloaded=resolve(downloads,'zenplay-profile-star-purchase-terms.txt')
 await waitFor(async()=>{try{await readFile(downloaded);return true}catch{return false}})
 const downloadedText=await readFile(downloaded,'utf8')
 assert.equal(downloadedText,await evaluate("document.querySelector('#star-policy-contract pre').textContent"))
 checks.push('Actual v2 policy phone render, GBP 2–50 summary, retained refund rights, disabled-sales notice and exact complete-terms download')
 await navigate(info.origin+'/privacy/');await waitFor("!!document.querySelector('#privacy-title')")
 assert.match(await evaluate('document.body.textContent'),/Signing in alone does not connect progress/)
 checks.push('Published account-sync privacy wording preserved')
 // clientsClaim is deliberately false: finish installation, then navigate into
 // a controlled document rather than expecting the initial visit to be claimed.
 await waitFor("navigator.serviceWorker.getRegistration().then(r=>r?.active?.state==='activated')")
 await navigate(info.origin+'/games/solitaire/');await waitFor("!!document.querySelector('.zen-solitaire-table')")
 await waitFor('!!navigator.serviceWorker.controller')
 await browser.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
 await browser.send('Page.reload');await waitFor("!!document.querySelector('.zen-solitaire-table')")
 await browser.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
 checks.push('Built PWA service worker reopens Solitaire offline')
 checkoutRequests=browser.events.filter(e=>e.method==='Network.requestWillBeSent'&&/create-(?:profile|support)-checkout/.test(e.params.request.url)).length
 assert.equal(checkoutRequests,0)
 assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 const after=await inventory();assert.deepEqual(after,before)
 checks.push('No checkout request, unchanged hosted ledger and all live/test switches OFF')
 await writeFile(output+'/browser.json',JSON.stringify({at:new Date().toISOString(),candidateSha256:c.candidateSha256,checks,layouts,checkoutRequests,before,after,policyDownloadSha256:createHash('sha256').update(downloadedText).digest('hex'),screenshots,physicalPhoneTest:false},null,2)+'\n')
 console.log(JSON.stringify({checks:checks.length,layouts:layouts.length,checkoutRequests,screenshots}))
}catch(error){
 await writeFile(output+'/browser-failure.json',JSON.stringify({at:new Date().toISOString(),error:String(error),page:await evaluate('({url:location.href,title:document.title,text:document.body.textContent.slice(0,1300)})').catch(()=>null),exceptions:browser.events.filter(e=>e.method==='Runtime.exceptionThrown')},null,2)+'\n')
 throw error
}finally{await browser.close()}
