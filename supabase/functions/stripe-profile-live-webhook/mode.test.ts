import test from 'node:test'
import assert from 'node:assert/strict'
import {createStripeSupportWebhookHandler} from '../stripe-support-webhook/handler.ts'
import {settleEligibleSupportAuthorization} from '../stripe-support-webhook/captureEligibility.ts'
import {paymentEligibilityVersion} from '../_shared/paymentEligibility.ts'
const secret='whsec_live_fixture',now=1800000000
const signed=async(body:string)=>{const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const mac=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${now}.${body}`)));return `t=${now},v1=${[...mac].map(n=>n.toString(16).padStart(2,'0')).join('')}`}
test('signed test events cannot enter the live handler; live refund facts remain processable with checkout off',async()=>{
  for(const live of [false,true]){
    let records=0
    const body=JSON.stringify({id:'evt_refund',type:'charge.refunded',created:now,livemode:live,data:{object:{id:'ch_live',livemode:live,payment_intent:'pi_live',amount:200,amount_refunded:200,currency:'gbp'}}})
    const handler=createStripeSupportWebhookHandler({mode:'live',secret,nowSeconds:()=>now,lookupPayment:async()=>({id:'live-payment',account_id:'a',offer_id:'profile_meadow_2_gbp',amount_minor:200,currency:'GBP',payment_intent_id:'pi_live'}),recordEvent:async()=>{records++}})
    const result=await handler(new Request('https://project/webhook',{method:'POST',headers:{'Stripe-Signature':await signed(body)},body}))
    assert.equal(result.status,live?200:400);assert.equal(records,live?1:0)
  }
})
test('unrelated shared-account events are acknowledged without granting ownership',async()=>{
  const body=JSON.stringify({id:'evt_other_product',type:'payment_intent.succeeded',created:now,livemode:true,data:{object:{id:'pi_other',livemode:true,amount_received:200,currency:'gbp'}}})
  const handler=createStripeSupportWebhookHandler({mode:'live',ignoreUnrelatedEvents:true,secret,nowSeconds:()=>now,lookupPayment:async()=>null,recordEvent:async()=>assert.fail()})
  const r=await handler(new Request('https://project/webhook',{method:'POST',headers:{'Stripe-Signature':await signed(body)},body}));assert.equal(r.status,200);assert.equal((await r.json()).ignored,true)
})
test('live capture requires a fresh enabled switch and GB card billing; switching off cancels authorization',async()=>{
  for(const enabled of [false,true])for(const country of ['GB','US']){
    let operation=''
    const payment={id:'p',account_id:'a',offer_id:'profile_meadow_2_gbp',amount_minor:200,currency:'GBP'}
    const result=await settleEligibleSupportAuthorization({mode:'live',secret:'rk_live_fixture',captureEnabled:async()=>enabled,
      stripeFetch:async(url)=>{
        if(String(url).includes('?expand'))return Response.json({id:'pi_live',livemode:true,status:'requires_capture',capture_method:'manual',amount:200,amount_capturable:200,currency:'gbp',metadata:{zenplay_payment_id:'p',zenplay_account_id:'a',zenplay_offer_id:payment.offer_id,zenplay_eligibility_policy:paymentEligibilityVersion,zenplay_adult_payer:'true',zenplay_residence_country:'GB',zenplay_payment_authorised:'true'},latest_charge:{id:'ch_live',livemode:true,payment_intent:'pi_live',payment_method_details:{type:'card'},billing_details:{address:{country}}}})
        operation=String(url).split('/').at(-1)!
        return Response.json({id:'pi_live',livemode:true,status:operation==='capture'?'succeeded':'canceled',amount_received:operation==='capture'?200:0})
      },
    },payment,'pi_live')
    assert.equal(operation,enabled&&country==='GB'?'capture':'cancel');assert.equal(result,operation==='capture'?'captured':'cancelled')
  }
})
