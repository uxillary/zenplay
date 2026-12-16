// Future static artifacts only: guest preview, no real checkout or accounts.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {preview} from 'vite'
import {openBrowser} from '../planning/zenplay-2/tools/browser.mjs'
const output='planning/zenplay-2/evidence/star-activation-preparation-20261214'
const c=JSON.parse(await readFile(output+'/candidate.json','utf8'))
assert(c.buildPassed);assert.equal(c.buildEnvironment.VITE_PROFILE_REVIEW_ONLY,'false');assert.equal(c.deployed,false)
const server=await preview({root:c.stage,configFile:join(c.stage,'vite.config.ts'),preview:{host:'127.0.0.1',port:0}})
const browser=await openBrowser(),origin=`http://127.0.0.1:${server.httpServer.address().port}`,checks=[]
try{
 await browser.send('Network.enable');await browser.viewport(390,1000,true)
 await browser.navigate(origin+'/profile/');await browser.waitFor("!!document.querySelector('.zp-stars')")
 assert.equal(await browser.evaluate("!!document.querySelector('#profile-showcase')"),true)
 await browser.clickText('See all 20 stars');assert.equal(await browser.evaluate("document.querySelectorAll('[data-star-stage]').length"),20)
 assert.equal(await browser.evaluate("!!document.querySelector('[data-profile-star]')"),false)
 checks.push('Future candidate retains the accepted collection hub, sharing controls and all 20 previews; guest receives no owned star')
 await browser.navigate(origin+'/profile-stars/terms/');await browser.waitFor("!!document.querySelector('#star-policy-title')")
 const text=await browser.evaluate('document.body.textContent')
 for(const value of ['Check Profile for purchase availability','Previewing a star costs nothing','£2 each','£2–£50 total','14 calendar days','profile-stars-live-gbp2-20261214-v2'])assert(text.includes(value),value)
 assert(!text.includes('Live checkout is disabled'))
 const terms=await browser.evaluate("document.querySelector('#star-policy-contract pre').textContent")
 assert.equal(terms,await readFile('planning/zenplay-2/evidence/profile-policy-review-20261214/downloads/zenplay-profile-star-purchase-terms.txt','utf8'))
 for(const width of [320,390,768,1440]){await browser.viewport(width,1000,width<768);assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)}
 await browser.viewport(390,1000,true);await browser.screenshot(resolve(output,'activation-policy-phone.png'))
 checks.push('Only the availability notice changes; full accepted v2 contract is identical and policy reflows at four widths')
 const checkoutRequests=browser.events.filter(e=>e.method==='Network.requestWillBeSent'&&/create-(?:profile|support)-checkout/.test(e.params.request.url)).length
 assert.equal(checkoutRequests,0);assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 await writeFile(output+'/browser.json',JSON.stringify({at:new Date().toISOString(),candidateSha256:c.candidateSha256,checks,checkoutRequests,screenshots:1,publiclyDeployed:false,accountsUsed:0,physicalPhoneTest:false},null,2)+'\n')
 console.log(JSON.stringify({checks:checks.length,checkoutRequests,screenshots:1,publiclyDeployed:false}))
}finally{await browser.close();await server.httpServer.close()}
