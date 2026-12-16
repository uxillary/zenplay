// Read-only public and authenticated release verification. Never invokes checkout.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {productionProject} from './profile-policy-release-tools.mjs'
import {projectKeys,readState,testClient,adminClient} from './hosted-payment-tools.mjs'
import {openBrowser} from '../planning/zenplay-2/tools/browser.mjs'
const expectedAvailable=process.argv[2]==='--checkout-open'
assert(process.argv.length===2||(process.argv.length===3&&expectedAvailable))
const output='planning/zenplay-2/evidence/star-activation-live-20261214'
const c=JSON.parse(await readFile('planning/zenplay-2/evidence/star-activation-preparation-20261214/candidate.json','utf8'))
const published=JSON.parse(await readFile(output+'/published.json','utf8'))
const p=await productionProject();assert.equal(p.canonical_deployment.id,published.deploymentId);assert.equal(p.canonical_deployment.latest_stage.status,'success')
const vars=p.deployment_configs.production.env_vars
for(const [name,value]of Object.entries({VITE_ACCOUNT_SYNC_ENABLED:'true',VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'false',VITE_PUBLIC_SHOWCASES_ENABLED:'true'}))assert.equal(vars[name]?.value,value)
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!vars[name]?.value)
assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
const sha=x=>createHash('sha256').update(x).digest('hex'),pages=[]
const results=await Promise.allSettled([['/','index.html'],['/profile/','profile/index.html'],['/profile-stars/terms/','profile-stars/terms/index.html'],['/privacy/','privacy/index.html'],['/support/','support/index.html'],['/sw.js','sw.js']].map(async([path,file])=>{
 const r=await fetch('https://playadfree.games'+path,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});assert.equal(r.status,200)
 const body=await r.text(),exact=['/privacy/','/profile-stars/terms/','/sw.js'].includes(path)
 assert.equal(sha(exact?body:body.replace(/<meta name="agent:[^"]+" content="[^"]*">/g,'')),c.artifactsSha256[file],'Public artifact mismatch: '+file)
 assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(body))
 if(path==='/')assert.match(body,/name="robots" content="index,follow"/)
 else if(path!=='/sw.js'){assert.match(body,/name="robots" content="noindex,follow"/);assert.match(r.headers.get('x-robots-tag')??'',/noindex/)}
 if(path==='/privacy/')assert(body.includes('Optional public collection showcases'))
 if(path==='/profile-stars/terms/'){assert(body.includes('£2–£50'));assert(body.includes('Check Profile for purchase availability'));assert(!body.includes('Live checkout is disabled'))}
 pages.push({path,status:200,matchesCandidate:true})
}))
for(const r of results)if(r.status==='rejected')throw r.reason
const [robots,sitemap,alias]=await Promise.all([fetch('https://playadfree.games/robots.txt').then(r=>r.text()),fetch('https://playadfree.games/sitemap.xml').then(r=>r.text()),fetch(published.deploymentUrl+'/')])
assert(robots.includes('Allow: /'));assert.equal((sitemap.match(/<loc>/g)??[]).length,21);assert(!sitemap.includes('/profile-stars/'));assert.match(alias.headers.get('x-robots-tag')??'',/noindex/)
await writeFile(output+'/public-artifacts.json',JSON.stringify({at:new Date().toISOString(),deploymentId:published.deploymentId,candidateSha256:c.candidateSha256,pages,accountSyncPreserved:true,showcasesPreserved:true,analyticsDisabled:true,indexingPreserved:true},null,2)+'\n')
const keys=projectKeys(),admin=adminClient(keys),{users}=await readState(),checks=[]
const liveCount=async()=>{const r=await admin.from('support_payments').select('id',{head:true,count:'exact'}).eq('provider_livemode',true);assert.equal(r.error,null);return r.count}
const before=await liveCount();assert.equal(before,0)
let browserSession
for(const [index,user]of users.entries()){
 const {client,session}=await testClient(keys,user);if(index===0)browserSession=session
 const live=await client.functions.invoke('read-profile-commerce',{body:{}});assert.equal(live.error,null);assert.equal(live.data.mode,'live');assert.equal(live.data.starCheckoutAvailable,expectedAvailable);assert.equal(live.data.starCount,0);assert.equal(live.data.payments.length,0);assert.equal(live.data.entitlements.length,0);assert.equal(live.data.starOrders.length,0)
 const denied=await client.from('commerce_live_control').select('*');assert(denied.error)
}
checks.push('Both existing disposable accounts read the expected star availability, see zero live/test ownership and cannot read server controls')
const invalid=await fetch(keys.url+'/functions/v1/stripe-profile-live-webhook',{method:'POST',headers:{'Content-Type':'application/json','Stripe-Signature':'t=0,v1=invalid'},body:'{}',signal:AbortSignal.timeout(15000)});assert.equal(invalid.status,400)
const browser=await openBrowser()
try{
 await browser.viewport(390,1000,true)
 await browser.send('Network.setBlockedURLs',{urls:['*create-profile-checkout*','*create-support-checkout*']})
 await browser.navigate('https://playadfree.games/profile/');await browser.waitFor("!!document.querySelector('.zp-stars')")
 assert.equal(await browser.evaluate("!!document.querySelector('[data-profile-star]')"),false)
 assert.equal(await browser.evaluate("!!document.querySelector('#profile-showcase')"),true)
 await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin==='https://playadfree.games'){localStorage.setItem(${JSON.stringify('sb-'+new URL(keys.url).hostname.split('.')[0]+'-auth-token')},${JSON.stringify(JSON.stringify(browserSession))})}`})
 await browser.navigate('https://playadfree.games/profile/');await browser.waitFor("[...document.querySelectorAll('button')].some(b=>b.textContent==='Sign out')")
 await browser.waitFor("document.querySelector('[data-star-total]')?.dataset.starTotal==='0'")
 await browser.waitFor("!!document.querySelector('.zp-stars-checkout')")
 await browser.click('.zp-stars-checkout summary')
 await browser.waitFor(expectedAvailable?"!document.body.textContent.includes('New star purchases are currently unavailable')":"document.body.textContent.includes('New star purchases are currently unavailable')")
 const disabled=()=>browser.evaluate("document.querySelector('.zp-stars-checkout button.zp-stars-buy').disabled")
 assert.equal(await disabled(),true)
 assert.equal(await browser.evaluate("document.querySelector('#star-quantity').options.length"),25)
 for(const selector of ['#star-adult','#star-uk','#star-consent'])await browser.click(selector)
 assert.equal(await disabled(),!expectedAvailable)
 await browser.evaluate("(()=>{const e=document.querySelector('#star-quantity');e.value='25';e.dispatchEvent(new Event('change',{bubbles:true}))})()")
 await browser.waitFor("document.querySelector('.zp-stars-checkout button.zp-stars-buy').textContent.includes('£50')")
 assert.equal(await browser.evaluate("document.querySelector('#star-consent').checked"),false);assert.equal(await disabled(),true)
 await browser.evaluate("(()=>{const e=document.querySelector('#star-quantity');e.value='1';e.dispatchEvent(new Event('change',{bubbles:true}))})()")
 await browser.click('#star-consent');assert.equal(await disabled(),!expectedAvailable)
 if(expectedAvailable){await browser.evaluate("document.querySelector('.zp-stars-checkout').scrollIntoView({block:'start'})");await browser.screenshot(resolve(output,'profile-checkout-phone.png'))}
 for(const selector of ['#star-adult','#star-uk','#star-consent'])await browser.click(selector)
 assert.equal(await disabled(),true)
 assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)
 checks.push('Actual public mobile Profile preserves sharing; GBP 2–50 quantity and fresh consent gate the Buy button; no purchase clicked')
 await browser.navigate('https://playadfree.games/profile-stars/terms/');await browser.waitFor("!!document.querySelector('#star-policy-title')")
 assert.equal(await browser.evaluate("document.querySelector('#star-policy-contract pre').textContent"),await readFile('planning/zenplay-2/evidence/profile-policy-review-20261214/downloads/zenplay-profile-star-purchase-terms.txt','utf8'))
 const checkoutRequests=browser.events.filter(e=>e.method==='Network.requestWillBeSent'&&/create-(?:profile|support)-checkout/.test(e.params.request.url)).length
 assert.equal(checkoutRequests,0);assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 const after=await liveCount();assert.equal(after,before)
 const report={at:new Date().toISOString(),deploymentId:published.deploymentId,candidateSha256:c.candidateSha256,checks,checkoutAvailable:expectedAvailable,checkoutRequests,checkoutEndpointsBlockedInTestBrowser:true,buyButtonClicked:false,realPurchaseMade:false,livePaymentsBefore:before,livePaymentsAfter:after,invalidWebhookStatus:invalid.status,screenshots:expectedAvailable?1:0,acceptedContractUnchanged:true}
 await writeFile(output+'/browser-'+(expectedAvailable?'open':'closed')+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
}finally{await browser.close()}
