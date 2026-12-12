import test from 'node:test'
import assert from 'node:assert/strict'
import {createLiveProfileCheckoutHandler} from './handler.ts'
import {liveCheckoutAllowed,liveProfileTermsVersion} from '../_shared/liveCommerce.ts'
import {paymentEligibilityVersion} from '../_shared/paymentEligibility.ts'
const request=(patch:Record<string,unknown>={},origin='https://playadfree.games')=>new Request('https://project/functions/v1/create-profile-checkout',{method:'POST',headers:{Origin:origin},body:JSON.stringify({offerId:'profile_meadow_2_gbp',eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,paymentAuthorised:true,residenceCountry:'GB'},purchaseConsent:{version:liveProfileTermsVersion,immediateDelivery:true},...patch})})
test('both activation switches and publication/delivery readiness are mandatory',()=>{
  for(const environment of [undefined,'false','true'])for(const checkout of [false,true])for(const policies of [false,true])for(const delivery of [false,true])assert.equal(liveCheckoutAllowed(environment,{checkout_enabled:checkout,policies_ready:policies,contract_delivery_ready:delivery}),environment==='true'&&checkout&&policies&&delivery)
  assert.equal(liveCheckoutAllowed('true',null),false)
})
test('disabled live checkout performs no authentication, reservation or Stripe operation',async()=>{
  const handler=createLiveProfileCheckoutHandler({enabled:async()=>false,authenticate:async()=>assert.fail(),reserve:async()=>assert.fail(),updatePayment:async()=>assert.fail(),secret:()=>assert.fail(),stripeFetch:async()=>assert.fail()})
  assert.equal((await handler(request())).status,503)
  assert.equal((await handler(request({},'http://localhost:5173'))).status,403)
})
const fixture=(scenario='valid')=>{
  const calls:Array<{url:string;form:string}>=[]
  let reserved=0
  const handler=createLiveProfileCheckoutHandler({enabled:async()=>true,authenticate:async()=>({id:'account-a',email:'verified@example.test'}),
    reserve:async()=>{reserved++;return {state:'available',payment:{id:'aabbccdd-0000-4000-8000-000000000001',account_id:'account-a',offer_id:'profile_meadow_2_gbp',amount_minor:200,currency:'GBP',created_at:new Date().toISOString()}}},updatePayment:async()=>{},
    secret:name=>({STRIPE_LIVE_SECRET_KEY:scenario==='test-key'?'rk_test_wrong':'rk_live_fixture',STRIPE_LIVE_PRICE_PROFILE_MEADOW_2_GBP:'price_live_fixture',STRIPE_LIVE_CHECKOUT_SUCCESS_URL:scenario==='local-return'?'http://localhost:5173/profile/':'https://playadfree.games/profile/?checkout=success&session_id={CHECKOUT_SESSION_ID}',STRIPE_LIVE_CHECKOUT_CANCEL_URL:'https://playadfree.games/profile/?checkout=cancelled'} as Record<string,string>)[name],
    stripeFetch:async(url,init)=>{calls.push({url:String(url),form:String(init?.body??'')});return String(url).includes('/prices/')?Response.json({active:true,type:'one_time',livemode:scenario!=='test-price',currency:'gbp',unit_amount:200}):Response.json({id:scenario==='test-session'?'cs_test_wrong':'cs_live_fixture',livemode:scenario!=='test-session',url:'https://checkout.stripe.com/c/pay/cs_live_fixture'})},
  })
  return {handler,calls,reserved:()=>reserved}
}
test('live-only provider configuration, public returns and canonical offer reject test contamination',async()=>{
  for(const scenario of ['test-key','test-price','local-return','test-session']){
    const f=fixture(scenario);assert.equal((await f.handler(request())).status,scenario==='test-session'?502:503)
    if(scenario!=='test-session')assert.equal(f.reserved(),0)
  }
  const f=fixture();for(const patch of [{offerId:'support_2_gbp'},{offerId:'garden_bundle_gbp'},{provider_livemode:false},{purchaseConsent:{version:'test-version',immediateDelivery:true}}])assert.equal((await f.handler(request(patch))).status,400)
  assert.equal(f.calls.length,0)
})
test('approved live configuration uses server identity, GBP 2 and explicit receipt email without waiving cancellation',async()=>{
  const f=fixture();assert.equal((await f.handler(request())).status,200)
  const form=new URLSearchParams(f.calls[1].form)
  assert.equal(form.get('customer_email'),'verified@example.test');assert.equal(form.get('payment_intent_data[receipt_email]'),'verified@example.test')
  assert.equal(form.get('metadata[zenplay_terms_version]'),liveProfileTermsVersion);assert.equal(form.get('metadata[zenplay_cancellation_waived]'),'false')
  assert.equal(form.get('payment_intent_data[capture_method]'),'manual');assert.equal(form.has('payment_method_types[0]'),false)
})
