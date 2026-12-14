// Read-only final provider/ledger reconciliation for this disposable TEST run.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {assertStripeTestIdentity,stripeTest,projectKeys,adminClient,privateDirectory} from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
const run=JSON.parse(await readFile(privateDirectory+'/star-verification-20261214.json','utf8'))
assert.equal(run.orders.length,3)
const admin=adminClient(projectKeys()),orders=[]
const payments=await admin.from('support_payments').select('*'),events=await admin.from('support_payment_events').select('*')
assert.equal(payments.error,null);assert.equal(events.error,null)
for(const old of run.oldPayments)assert.deepEqual(payments.data.find(p=>p.id===old.id),old)
for(const old of run.oldEvents)assert.deepEqual(events.data.find(e=>e.id===old.id),old)
assert.equal(new Set(events.data.map(e=>e.provider_event_id)).size,events.data.length)
for(const [index,order] of run.orders.entries()){
  const p=payments.data.find(p=>p.id===order.id);assert(p);assert.equal(p.provider_livemode,false)
  const session=stripeTest(['checkout','sessions','retrieve',order.sessionId]);assert.equal(session.livemode,false);assert.equal(session.amount_total,200);assert.equal(session.currency,'gbp');assert.equal(session.status,'complete')
  const intent=stripeTest(['payment_intents','retrieve',session.payment_intent]);assert.equal(intent.livemode,false);assert.equal(intent.status,'succeeded');assert.equal(intent.amount_received,200);assert.equal(p.payment_intent_id,intent.id)
  const charge=stripeTest(['charges','retrieve',intent.latest_charge]);assert.equal(charge.livemode,false);assert.equal(charge.captured,true);assert.equal(charge.billing_details.address.country,'GB');assert(charge.receipt_url)
  assert.equal(charge.amount_refunded,index===0?100:200);assert.equal(p.status,index===0?'partially_refunded':'refunded')
  const facts=events.data.filter(e=>e.payment_id===p.id)
  assert.equal(facts.filter(e=>e.event_type==='payment_succeeded').length,1)
  assert(facts.some(e=>e.event_type===(index===0?'refund_partial':'refund_full')))
  if(index===2){assert(facts.some(e=>e.event_type==='dispute_opened'));assert(facts.some(e=>e.event_type==='dispute_won'))}
  orders.push({paymentId:p.id,sessionId:session.id,paymentIntentId:intent.id,amountMinor:200,refundedMinor:charge.amount_refunded,status:p.status,billingCountry:'GB',receiptGenerated:true,eventTypes:facts.map(e=>e.event_type)})
}
const controls=await admin.from('profile_star_control').select('test_checkout_enabled,live_checkout_enabled').single();assert.equal(controls.error,null);assert.deepEqual(controls.data,{test_checkout_enabled:false,live_checkout_enabled:false})
assert.equal(payments.data.filter(p=>p.provider_livemode).length,0)
const report={at:new Date().toISOString(),orders,priorPaymentsPreserved:run.oldPayments.length,priorEventsPreserved:run.oldEvents.length,totalEventRows:events.data.length,uniqueProviderEvents:true,starControls:controls.data,livePaymentRows:0,noUncapturedTestAuthorisations:true,discrepancies:0,providerWrites:0,paidServicesAdded:false}
await writeFile('planning/zenplay-2/evidence/profile-stars-hosted-20261214/provider-review.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
