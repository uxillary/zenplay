import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {openBrowser} from '../planning/zenplay-2/tools/browser.mjs'
import {projectKeys,readState,testClient} from './hosted-payment-tools.mjs'
const keys=projectKeys(),state=await readState(),{session}=await testClient(keys,state.users[0])
const browser=await openBrowser(),folder='planning/zenplay-2/evidence/live-mode-disabled-20261212/'
try {
  await browser.navigate('https://playadfree.games/profile/')
  await browser.waitFor(`!!document.querySelector('[data-screen-heading]')`)
  // Isolated test browser; only a disposable user's token is sent directly to
  // the approved Supabase endpoint. Nothing is installed in the user's browser.
  const result=await browser.evaluate(`(async()=>{const headers={'Authorization':${JSON.stringify('Bearer '+session.access_token)},'apikey':${JSON.stringify(keys.publicKey)},'Content-Type':'application/json'};const call=name=>fetch(${JSON.stringify(keys.url)}+'/functions/v1/'+name,{method:'POST',headers,body:'{}'});const response=await call('read-profile-commerce'),read=await response.json(),disabled=await call('create-profile-checkout');return {mode:read.mode,payments:read.payments?.length,entitlements:read.entitlements?.length,readError:!response.ok,checkoutStatus:disabled.status}})()`)
  assert.deepEqual(result,{mode:'live',payments:0,entitlements:0,readError:false,checkoutStatus:503})
  await browser.viewport(390,900);await browser.navigate('https://playadfree.games/support/')
  await browser.waitFor(`!!document.querySelector('.zp-support')`)
  assert(await browser.evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Continue with')).disabled`))
  await browser.screenshot(folder+'public-checkout-disabled-phone.png',true)
  const report={at:new Date().toISOString(),browserLiveReadAndDisabledCheckout:result,publicCheckoutDisabled:true,screenshots:1,realStripeSessionsCreated:0}
  await writeFile(folder+'browser.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
} finally {await browser.close()}
