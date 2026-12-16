import test from 'node:test'
import assert from 'node:assert/strict'
import { createLiveProfileCheckoutHandler, type LiveCheckoutDependencies } from './handler.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { liveStarTermsVersion } from '../_shared/profileStarTerms.ts'
import { paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'
const body={offerId:profileStarOffer.id,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,paymentAuthorised:true,residenceCountry:'GB'},purchaseConsent:{version:liveStarTermsVersion,immediateDelivery:true}}
const request=(patch={})=>new Request('https://project/checkout',{method:'POST',headers:{Origin:'https://playadfree.games'},body:JSON.stringify({...body,...patch})})
const fixture=(enabled=true,prior=false,quantity=1)=>{
  const calls:Array<{url:string;form:string}>=[]
  let updated=0
  const metadata={zenplay_payment_id:'aabbccdd',zenplay_account_id:'owner',zenplay_offer_id:profileStarOffer.id,zenplay_terms_version:liveStarTermsVersion}
  const deps:LiveCheckoutDependencies={enabled:async()=>true,starEnabled:async()=>enabled,authenticate:async()=>({id:'owner',email:'owner@example.test'}),reserve:async(account,offer,terms)=>{
    assert.equal(account,'owner');assert.equal(offer,profileStarOffer.id);assert.equal(terms,liveStarTermsVersion)
    return {state:'available',payment:{id:'aabbccdd',account_id:'owner',offer_id:offer,amount_minor:200*quantity,star_quantity:quantity,currency:'GBP',created_at:new Date().toISOString(),checkout_session_id:prior?'cs_live_star':null}}
  },updatePayment:async()=>{updated++},secret:name=>({STRIPE_LIVE_SECRET_KEY:'rk_live_fixture',STRIPE_LIVE_PRICE_PROFILE_STAR_2_GBP:'price_star',STRIPE_LIVE_CHECKOUT_SUCCESS_URL:'https://playadfree.games/profile/?checkout=success&session_id={CHECKOUT_SESSION_ID}',STRIPE_LIVE_CHECKOUT_CANCEL_URL:'https://playadfree.games/profile/?checkout=cancelled'} as Record<string,string>)[name],stripeFetch:async(url,init)=>{
    calls.push({url:String(url),form:String(init?.body??'')})
    return String(url).includes('/prices/')?Response.json({active:true,type:'one_time',livemode:true,currency:'gbp',unit_amount:200})
      :Response.json({id:'cs_live_star',livemode:true,status:'open',payment_status:'unpaid',amount_total:200*quantity,currency:'gbp',metadata,url:'https://checkout.stripe.com/c/pay/cs_live_star'})
  }}
  return {handler:createLiveProfileCheckoutHandler(deps),calls,updates:()=>updated}
}
test('a separately disabled star product makes no provider operation despite global readiness',async()=>{
  const f=fixture(false);assert.equal((await f.handler(request())).status,503);assert.equal(f.calls.length,0)
})
test('live star checkout sells exactly one GBP 2 unit with frozen consent, verified email and star return',async()=>{
  const f=fixture();assert.equal((await f.handler(request())).status,200)
  const form=new URLSearchParams(f.calls.at(-1)!.form)
  assert.equal(form.get('line_items[0][quantity]'),'1');assert.equal(form.get('line_items[0][price]'),'price_star')
  assert.equal(form.get('metadata[zenplay_terms_version]'),liveStarTermsVersion)
  assert.equal(form.get('payment_intent_data[receipt_email]'),'owner@example.test')
  assert.match(form.get('success_url')!,/stars_checkout=success/);assert.equal(form.get('metadata[zenplay_cancellation_waived]'),'false')
  assert.equal(f.updates(),1)
})
test('unfinished live star checkout resumes its associated session; browser quantity and old consent are rejected',async()=>{
  const f=fixture(true,true);assert.equal((await f.handler(request())).status,200);assert.equal(f.updates(),0)
  assert.equal(f.calls.filter(c=>c.form).length,0)
  assert.equal((await f.handler(request({quantity:100}))).status,400)
  assert.equal((await f.handler(request({purchaseConsent:{version:'test',immediateDelivery:true}}))).status,400)
})

test('multi-star checkout reserves and charges the exact quantity at GBP 2 per unit',async()=>{
 const f=fixture(true,false,5)
 assert.equal((await f.handler(request({quantity:5}))).status,200)
 assert.equal(new URLSearchParams(f.calls.at(-1)!.form).get('line_items[0][quantity]'),'5')
 const mismatch=fixture(true,false,1)
 assert.equal((await mismatch.handler(request({quantity:5}))).status,502)
 for(const quantity of [0,26,-1,1.5,'5',null]) {
  const invalid=fixture();assert.equal((await invalid.handler(request({quantity}))).status,400)
 }
})
