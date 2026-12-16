// Read-only existing orders; no Checkout, Stripe API call or new payment event.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {projectKeys,adminClient,readState,testClient} from './hosted-payment-tools.mjs'
const output='planning/zenplay-2/evidence/star-confirmation-20261214/'
const keys=projectKeys(),admin=adminClient(keys),users=(await readState()).users,checks=[]
const a=await testClient(keys,users[0]),b=await testClient(keys,users[1])
const inventory=async()=>{const global=await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').single(),stars=await admin.from('profile_star_control').select('test_checkout_enabled,live_checkout_enabled').single(),payments=await admin.from('support_payments').select('id,provider_livemode',{count:'exact'}),events=await admin.from('support_payment_events').select('id',{count:'exact',head:true});for(const q of [global,stars,payments,events])assert.equal(q.error,null);return{global:global.data,stars:stars.data,payments:payments.count,events:events.count,livePayments:payments.data.filter(x=>x.provider_livemode).length}}
const before=await inventory();assert.deepEqual(before.global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false});assert.deepEqual(before.stars,{test_checkout_enabled:false,live_checkout_enabled:false});assert.equal(before.livePayments,0)
const result=await a.client.functions.invoke('read-commerce',{body:{}});assert.equal(result.error,null);assert.equal(result.data.mode,'test');assert.equal(result.data.starCount,0)
const orders=result.data.starOrders.filter(o=>o.confirmation_text);assert.equal(orders.length,3)
for(const order of orders){assert.equal(order.confirmation_kind,'historical_copy');assert(order.confirmation_text.startsWith('TEST ONLY'));assert.equal(order.confirmation_sha256,createHash('sha256').update(order.confirmation_text).digest('hex'));assert(order.confirmation_text.endsWith(order.terms_text));assert(order.confirmation_text.includes(order.id));assert(order.confirmation_text.includes('Total paid: GBP 2.00'))
 const exact=await a.client.functions.invoke('read-commerce',{body:{orderId:order.id}});assert.equal(exact.error,null);assert.deepEqual(exact.data.starOrder,order)
 const wrong=await b.client.functions.invoke('read-commerce',{body:{orderId:order.id}});assert.equal(wrong.error?.context?.status,404)
 const live=await a.client.functions.invoke('read-profile-commerce',{body:{orderId:order.id}});assert.equal(live.error?.context?.status,404)
}
checks.push('All three existing TEST star orders have complete hashed historical confirmations with original accepted terms, without pretending original-time delivery')
checks.push('Exact older-reference reads match the frozen copy; other account and live-mode readers return 404')
const forbidden=await a.client.from('profile_star_purchase_confirmations').select('payment_id');assert(forbidden.error)
checks.push('Authenticated browser credentials cannot read the confirmation table directly')
const liveRead=await a.client.functions.invoke('read-profile-commerce',{body:{}});assert.equal(liveRead.error,null);assert.equal(liveRead.data.starCount,0);assert.deepEqual(liveRead.data.starOrders,[]);assert.equal(liveRead.data.starCheckoutAvailable,false)
const after=await inventory();assert.deepEqual(after,before);checks.push('All checkout/policy/delivery controls remain OFF; zero live payments; payment/event totals unchanged')
await writeFile(output+'hosted-confirmations.json',JSON.stringify({at:new Date().toISOString(),checks,confirmationCount:orders.length,before,after,readOnly:true,providerCalls:0,paidServicesAdded:false},null,2)+'\n');console.log(JSON.stringify({passed:checks.length,confirmationCount:orders.length,liveCheckoutEnabled:false,livePayments:0}))
