// Real hosted TEST Checkout and webhook verification; no production frontend deploy.
import assert from 'node:assert/strict'
import { writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { profileFrameOffer as offer } from '../supabase/functions/_shared/supportOffers.ts'
import { profileTermsVersion } from '../supabase/functions/_shared/profileTerms.ts'
import { paymentEligibilityVersion } from '../supabase/functions/_shared/paymentEligibility.ts'
import { projectKeys, readState, statePath, testClient, adminClient, stripeTest, assertStripeTestIdentity } from './hosted-payment-tools.mjs'
const action=process.argv[2]??'inspect'
assert(['inspect','pay','verify','refund'].includes(action));assertStripeTestIdentity()
const keys=projectKeys(),state=await readState(),admin=adminClient(keys),a=await testClient(keys,state.users[0])
const output='planning/zenplay-2/evidence/profile-live-readiness-20261212/'
await mkdir(output,{recursive:true})
state.profilePilots??={}
if(!state.profilePilots[offer.id]) {
  const {data,error}=await a.client.functions.invoke('create-support-checkout',{body:{offerId:offer.id,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true},purchaseConsent:{version:profileTermsVersion,immediateDelivery:true}}})
  assert.equal(error,null)
  const {data:row,error:readError}=await admin.from('support_payments').select('id,checkout_session_id').eq('account_id',state.users[0].id).eq('offer_id',offer.id).order('created_at',{ascending:false}).limit(1).single()
  assert.equal(readError,null)
  state.profilePilots[offer.id]={paymentId:row.id,sessionId:row.checkout_session_id,checkoutUrl:data.checkoutUrl}
  await writeFile(statePath,JSON.stringify(state),{mode:0o600})
}
const pilot=state.profilePilots[offer.id]
const session=stripeTest(['checkout','sessions','retrieve',pilot.sessionId])
assert.equal(session.livemode,false);assert.equal(session.amount_total,offer.amountMinor);assert.equal(session.metadata.zenplay_offer_id,offer.id)
assert.equal(session.metadata.zenplay_terms_version,profileTermsVersion);assert.equal(session.metadata.zenplay_cancellation_waived,'false')
assert.equal(new URL(session.success_url).pathname,'/profile/');assert.equal(new URL(session.success_url).origin,'http://localhost:5173')
if(action==='pay') {
  const resumed=await Promise.all(Array.from({length:3},()=>a.client.functions.invoke('create-support-checkout',{body:{offerId:offer.id,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true},purchaseConsent:{version:profileTermsVersion,immediateDelivery:true}}})))
  for(const result of resumed){assert.equal(result.error,null);assert.equal(result.data.resumed,true);assert.equal(result.data.checkoutUrl,session.url)}
  const {count,error}=await admin.from('support_payments').select('id',{count:'exact',head:true}).eq('account_id',state.users[0].id).eq('offer_id',offer.id)
  assert.equal(error,null);assert.equal(count,1)
}
if(action==='refund') {
  assert(session.payment_intent)
  const intent=stripeTest(['payment_intents','retrieve',session.payment_intent]);assert.equal(intent.livemode,false)
  const charge=stripeTest(['charges','retrieve',intent.latest_charge]);assert.equal(charge.livemode,false)
  if(!charge.amount_refunded) {const refund=stripeTest(['refunds','create','--payment-intent',intent.id,'--amount',String(offer.amountMinor),'--idempotency',`zenplay-meadow-${pilot.paymentId}-refund`,'--confirm']);assert.equal(refund.amount,offer.amountMinor)}
}
const storageKey=`sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`
const server=await createServer({server:{host:'::1',port:5173,strictPort:true},define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(keys.url),'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify(keys.publicKey),'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE':JSON.stringify('test')},plugins:[{name:'profile-pilot-disposable-session',transformIndexHtml:{order:'pre',handler(){return [{tag:'script',injectTo:'head-prepend',children:`if(!sessionStorage.getItem('profile-pilot-seeded')){localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(a.session))});sessionStorage.setItem('profile-pilot-seeded','1')}`}]} }}]})
await server.listen()
const browser=await openBrowser()
const framed=`document.querySelector('[data-profile-avatar]')?.classList.contains('zp-profile-avatar--meadow')`
let frameSerial=0
const frameSend=async(sessionId,method,params={})=>{
  const id=++frameSerial
  await browser.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method,params})})
  let response
  await browser.waitFor(()=>{const event=browser.events.find(e=>e.method==='Target.receivedMessageFromTarget'&&e.params.sessionId===sessionId&&JSON.parse(e.params.message).id===id);if(event)response=JSON.parse(event.params.message);return !!event})
  if(response.error)throw Error('Embedded form command failed')
  return response.result
}
const formFrame=async()=>{
  const {targetInfos}=await browser.send('Target.getTargets')
  for(const target of targetInfos.filter(t=>t.type==='iframe')) {
    const {sessionId}=await browser.send('Target.attachToTarget',{targetId:target.targetId,flatten:false})
    const r=await frameSend(sessionId,'Runtime.evaluate',{returnByValue:true,expression:`document.querySelectorAll('input').length`})
    if(r.result?.value>2)return sessionId
  }
  throw Error('Stripe embedded payment fields not ready')
}
try {
  if(action==='inspect'||action==='pay') {
    assert.equal(session.status,'open')
    await browser.navigate(pilot.checkoutUrl)
    await browser.waitFor(`document.querySelectorAll('iframe').length>0`)
    if(action==='inspect') {
      await pause(2500)
      const tree=await browser.send('Page.getFrameTree')
      const frames=node=>[node.frame,...(node.childFrames??[]).flatMap(frames)]
      const result=[]
      for(const frame of frames(tree.frameTree)) {
        try {
          const {executionContextId}=await browser.send('Page.createIsolatedWorld',{frameId:frame.id,worldName:'zenplay-test-inspect'})
          const {result:r}=await browser.send('Runtime.evaluate',{contextId:executionContextId,returnByValue:true,expression:`({title:document.title,fields:[...document.querySelectorAll('input,select')].map(e=>({tag:e.tagName,id:e.id,name:e.name,type:e.type,placeholder:e.placeholder})),buttons:[...document.querySelectorAll('button')].map(e=>e.textContent.trim()).filter(Boolean)})`})
          result.push({frame:frame.name,...r.value})
        }catch{result.push({frame:frame.name,unavailable:true})}
      }
      const {targetInfos}=await browser.send('Target.getTargets')
      for(const target of targetInfos.filter(t=>t.type==='iframe')) {
        const {sessionId}=await browser.send('Target.attachToTarget',{targetId:target.targetId,flatten:false})
        const r=await frameSend(sessionId,'Runtime.evaluate',{returnByValue:true,expression:`({title:document.title,fields:[...document.querySelectorAll('input,select')].map(e=>({tag:e.tagName,id:e.id,name:e.name,type:e.type,placeholder:e.placeholder})),buttons:[...document.querySelectorAll('button')].map(e=>e.textContent.trim()).filter(Boolean)})`})
        result.push(r.result?.value)
      }
      console.log(JSON.stringify(result))
    } else {
      // Stripe test card and synthetic UK billing details only.
      await pause(1500)
      const frame=await formFrame()
      const evaluate=async expression=>(await frameSend(frame,'Runtime.evaluate',{expression,returnByValue:true})).result?.value
      const fill=async(selector,text)=>{await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`);await frameSend(frame,'Input.insertText',{text})}
      await fill('#paymentForm-emailInput',state.users[0].email)
      await fill('#payment-numberInput','4242424242424242');await fill('#payment-expiryInput','1230');await fill('#payment-cvcInput','123')
      await fill('#billingAddress-nameInput','ZenPlay Test Payer')
      await evaluate(`(()=>{const e=document.querySelector('#billingAddress-countryInput');e.value='GB';e.dispatchEvent(new Event('change',{bubbles:true}))})()`)
      await fill('#billingAddress-addressLine1Input','14 Test Street');await fill('#billingAddress-localityInput','London');await fill('#billingAddress-postalCodeInput','SW1A 1AA')
      await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Pay').click()`)
      await browser.waitFor(`location.origin==='http://localhost:5173'&&location.pathname==='/profile/'`)
      await browser.waitFor(`document.body.textContent.includes('Meadow frame verified')`)
      console.log('Real test Checkout returned to Profile and server ownership verified.')
    }
  } else {
    await browser.navigate('http://localhost:5173/profile/')
    await browser.waitFor(`!!document.querySelector('.zp-profile-customisation')`)
  }
  if(action!=='inspect') {
    for(let i=0;i<30;i++) {
      const {data,error}=await a.client.functions.invoke('read-commerce',{body:{}});assert.equal(error,null)
      const owned=data.entitlements.some(e=>e.productId===offer.productId)
      if(owned===(action!=='refund')) break
      if(i===29)throw Error('Hosted entitlement projection did not reach expected state')
      await pause(1000)
    }
    if(action==='refund') {
      await browser.evaluate(`localStorage.setItem(${JSON.stringify(`zenplay-profile-appearance/${state.users[0].id}`)},'profile-meadow')`)
      await browser.navigate('http://localhost:5173/profile/')
      await browser.waitFor(`document.body.textContent.includes('No Meadow frame purchase confirmed')`)
      assert.equal(await browser.evaluate(framed),false)
    } else {
      await browser.waitFor(`document.body.textContent.includes('Meadow frame verified')`)
      await browser.clickText('Equip Meadow frame');await browser.waitFor(framed)
      await browser.navigate('http://localhost:5173/profile/');await browser.waitFor(framed)
      const {error}=await a.client.functions.invoke('create-support-checkout',{body:{offerId:offer.id,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true},purchaseConsent:{version:profileTermsVersion,immediateDelivery:true}}})
      assert.equal(error?.context?.status,409)
    }
    await browser.viewport(390,1000);await browser.screenshot(output+`hosted-${action}-phone.png`,true)
    const fresh=stripeTest(['checkout','sessions','retrieve',pilot.sessionId]),intent=stripeTest(['payment_intents','retrieve',fresh.payment_intent])
    assert.equal(intent.livemode,false)
    const {data:payment,error}=await admin.from('support_payments').select('id,offer_id,amount_minor,status,provider_livemode').eq('id',pilot.paymentId).single();assert.equal(error,null)
    assert.equal(payment.status,action==='refund'?'refunded':'paid')
    const {data:events}=await admin.from('support_payment_events').select('provider_event_id,provider_event_type,event_type').eq('payment_id',pilot.paymentId)
    const b=await testClient(keys,state.users[1]),{data:other,error:otherError}=await b.client.functions.invoke('read-commerce',{body:{}});assert.equal(otherError,null);assert.equal(other.entitlements.length,0);assert(!other.payments.some(p=>p.id===pilot.paymentId))
    const charge=stripeTest(['charges','retrieve',intent.latest_charge]);assert.equal(charge.billing_details.address.country,'GB');assert.equal(charge.captured,true)
    const report={at:new Date().toISOString(),action,payment,events,providerStatus:intent.status,amountReceived:intent.amount_received,billingCountry:charge.billing_details.address.country,receiptGenerated:!!charge.receipt_url,accountBIsolated:true,concurrentPendingResumption:action==='pay'?3:null,termsVersion:session.metadata.zenplay_terms_version,cancellationWaived:false,duplicateOwnedPurchaseBlocked:action==='refund'?null:true,frameDisplayed:action!=='refund',liveCheckoutEnabled:false,paidServicesAdded:false,publicFrontendDeployed:false}
    await writeFile(output+`hosted-${action}.json`,JSON.stringify(report,null,2)+'\n')
    console.log(JSON.stringify(report))
  }
} catch(error) {
  if(action==='pay'||action==='inspect')console.error(JSON.stringify(await browser.evaluate(`({title:document.title,text:document.body.innerText.slice(0,1600),errors:[...document.querySelectorAll('[role=alert],.FieldError')].map(e=>e.textContent),fields:[...document.querySelectorAll('input')].map(e=>({id:e.id,type:e.type})),frames:[...document.querySelectorAll('iframe')].map(e=>({name:e.name,title:e.title}))})`)))
  throw error
} finally {await browser.close();await server.close()}
