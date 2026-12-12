import assert from 'node:assert/strict'
import test from 'node:test'
import {createSupportCheckoutHandler, type CheckoutPayment} from './handler.ts'
import {profileFrameOffer,legacyProfileFrameOffer} from '../_shared/supportOffers.ts'
import {profileTermsVersion} from '../_shared/profileTerms.ts'
import {paymentEligibilityVersion} from '../_shared/paymentEligibility.ts'
const request=(patch:Record<string,unknown>={})=>new Request('http://localhost/checkout',{method:'POST',body:JSON.stringify({offerId:profileFrameOffer.id,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true},purchaseConsent:{version:profileTermsVersion,immediateDelivery:true},...patch})})
const fixture=()=>{
  const payment:CheckoutPayment & {created_at:string}={id:'a1b2c3d4-0000-4000-8000-000000000001',account_id:'owner',offer_id:profileFrameOffer.id,amount_minor:200,currency:'GBP',created_at:new Date().toISOString(),checkout_session_id:null}
  const forms:string[]=[],keys:string[]=[],sessions=new Map<string,Record<string,unknown>>()
  let failUpdate=false,reservations=0
  const handler=createSupportCheckoutHandler({authenticate:async()=> 'owner',
    reserveCosmeticPayment:async()=>{reservations++;return {state:'available',payment:{...payment}}},
    createPayment:async()=>assert.fail('cosmetic must use the atomic reservation'),
    updatePayment:async(_id,patch)=>{if(failUpdate){failUpdate=false;throw Error('simulated ledger outage')}Object.assign(payment,patch)},
    secret:name=>({ZENPLAY_CHECKOUT_MODE:'test',STRIPE_SECRET_KEY:'rk_test_fixture',STRIPE_PRICE_PROFILE_MEADOW_2_GBP:'price_frame',STRIPE_CHECKOUT_SUCCESS_URL:'http://localhost:5173/support/?checkout=success&session_id={CHECKOUT_SESSION_ID}',STRIPE_CHECKOUT_CANCEL_URL:'http://localhost:5173/support/?checkout=cancelled'} as Record<string,string>)[name],
    stripeFetch:async(url,init)=>{
      if(String(url).includes('/prices/'))return Response.json({active:true,type:'one_time',livemode:false,currency:'gbp',unit_amount:200})
      if(init?.method!=='POST')return Response.json([...sessions.values()].find(s=>s.id===payment.checkout_session_id))
      const form=String(init.body),key=(init.headers as Record<string,string>)['Idempotency-Key'];forms.push(form);keys.push(key)
      if(!sessions.has(key))sessions.set(key,{id:'cs_test_profile',url:'https://checkout.stripe.com/c/pay/cs_test_profile',livemode:false,status:'open',payment_status:'unpaid',amount_total:200,currency:'gbp',metadata:{zenplay_payment_id:payment.id,zenplay_account_id:payment.account_id,zenplay_offer_id:payment.offer_id}})
      return Response.json(sessions.get(key))
    },
  })
  return {handler,payment,forms,keys,sessions,reservations:()=>reservations,loseFirstSave:()=>{failUpdate=true}}
}
test('concurrent requests use one reserved payment and byte-identical provider idempotency bodies',async()=>{
  const f=fixture(),responses=await Promise.all(Array.from({length:8},()=>f.handler(request())))
  assert(responses.every(r=>r.status===200));assert.equal(f.sessions.size,1);assert.equal(new Set(f.keys).size,1);assert.equal(new Set(f.forms).size,1)
  const form=new URLSearchParams(f.forms[0]);assert.equal(form.get('metadata[zenplay_terms_version]'),profileTermsVersion);assert.equal(form.get('metadata[zenplay_cancellation_waived]'),'false')
  const posts=f.forms.length,resumed=await f.handler(request());assert.equal(resumed.status,200);assert.equal((await resumed.json()).resumed,true);assert.equal(f.forms.length,posts)
})
test('lost checkout save retries the same provider operation and a completed session never starts another',async()=>{
  const f=fixture();f.loseFirstSave()
  assert.equal((await f.handler(request())).status,502);assert.equal((await f.handler(request())).status,200)
  assert.equal(f.sessions.size,1);assert.equal(new Set(f.forms).size,1)
  f.sessions.values().next().value!.status='complete'
  const posts=f.forms.length;assert.equal((await f.handler(request())).status,409);assert.equal(f.forms.length,posts)
})
test('stale orphan reservations and invalid immediate-delivery/terms consent fail safely',async()=>{
  const f=fixture();f.payment.created_at=new Date(Date.now()-24*60*60*1000).toISOString()
  assert.equal((await f.handler(request())).status,409);assert.equal(f.forms.length,0)
  for(const purchaseConsent of [undefined,{}, {version:'older',immediateDelivery:true},{version:profileTermsVersion,immediateDelivery:false},{version:profileTermsVersion,immediateDelivery:true,waiveRights:true}])assert.equal((await f.handler(request({purchaseConsent}))).status,400)
  assert.equal((await f.handler(request({offerId:legacyProfileFrameOffer.id,purchaseConsent:undefined}))).status,400)
})
