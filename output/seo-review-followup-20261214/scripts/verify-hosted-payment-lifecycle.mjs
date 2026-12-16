// Explicitly scoped, repeat-safe provider actions for the approved test workflow.
import {readFile,writeFile} from 'node:fs/promises'
import {strict as assert} from 'node:assert'
import {projectKeys,readState,adminClient,testClient,stripeTest,assertStripeTestIdentity,privateDirectory} from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
const action=process.argv[2]
assert(['inspect','partial-refund','full-refund','dispute-won','replay','expire'].includes(action))
const state=await readState(),admin=adminClient(projectKeys())
async function facts(){
 const {data:payments,error}=await admin.from('support_payments').select('id,status,amount_minor,checkout_session_id,payment_intent_id,provider_livemode').eq('account_id',state.users[0].id).order('created_at')
 assert.equal(error,null);assert(payments.every(p=>p.provider_livemode===false))
 const {data:events,error:eventError}=await admin.from('support_payment_events').select('provider_event_id,provider_event_type,event_type,payment_id,amount_minor').eq('account_id',state.users[0].id).order('ingested_at')
 assert.equal(eventError,null);return {payments,events}
}
const before=await facts(),success=before.payments.find(p=>p.id===state.checkouts.find(c=>c.label==='success').paymentId)
const provider=stripeTest(['payment_intents','retrieve',success.payment_intent_id])
assert.equal(provider.livemode,false);assert.equal(provider.metadata.zenplay_payment_id,success.id)
const charge=stripeTest(['charges','retrieve',provider.latest_charge]);assert.equal(charge.livemode,false)
let result={action,receiptAvailable:!!charge.receipt_url}
if(action==='partial-refund'||action==='full-refund'){
 const amount=action==='partial-refund'?100:success.amount_minor-100
 const expected=action==='partial-refund'?0:100
 if(charge.amount_refunded===expected){
  const refund=stripeTest(['refunds','create','--payment-intent',provider.id,'--amount',String(amount),'--idempotency',`zp11-${success.id}-${action}`,'--confirm'])
  assert.equal(refund.amount,amount);result={...result,refundId:refund.id,amountMinor:refund.amount,status:refund.status}
 }else assert.equal(charge.amount_refunded,expected+amount,'Unexpected refund state')
}
if(action==='dispute-won'){
 const payment=before.payments.find(p=>p.id===state.checkouts.find(c=>c.label==='dispute').paymentId)
 const pi=stripeTest(['payment_intents','retrieve',payment.payment_intent_id]);assert.equal(pi.livemode,false)
 const disputes=stripeTest(['disputes','list','--payment-intent',pi.id,'--limit','10']).data
 assert.equal(disputes.length,1);const dispute=disputes[0];assert.equal(dispute.livemode,false)
 if(dispute.status==='needs_response'){
  const updated=stripeTest(['disputes','update',dispute.id,'-d','evidence[uncategorized_text]=winning_evidence','--submit','true','--idempotency',`zp11-${payment.id}-win`,'--confirm'])
  result={...result,disputeId:updated.id,status:updated.status}
 }else result={...result,disputeId:dispute.id,status:dispute.status}
}
if(action==='replay'){
 const event=before.events.find(e=>e.payment_id===success.id&&e.provider_event_type==='checkout.session.completed');assert(event)
 const webhook=JSON.parse(await readFile(`${privateDirectory}/webhook.json`,'utf8'))
 const response=stripeTest(['events','resend',event.provider_event_id,'--webhook-endpoint',webhook.id,'--confirm'])
 assert.equal(response.livemode,false);result={...result,eventId:event.provider_event_id,eventRowsBefore:before.events.filter(e=>e.provider_event_id===event.provider_event_id).length}
}
if(action==='expire'){
 result.sessions=[]
 for(const payment of before.payments.filter(p=>p.status==='initiated')){
  const session=stripeTest(['checkout','sessions','retrieve',payment.checkout_session_id]);assert.equal(session.livemode,false);assert.equal(session.metadata.zenplay_payment_id,payment.id)
  if(session.status==='open'&&session.payment_status==='unpaid'){
   const expired=stripeTest(['checkout','sessions','expire',session.id,'--confirm']);assert.equal(expired.status,'expired');result.sessions.push(expired.id)
  }
 }
}
const after=await facts()
if(action==='replay'){
 result.eventRowsAfter=after.events.filter(e=>e.provider_event_id===result.eventId).length
 assert.equal(result.eventRowsAfter,1)
 assert.equal(after.payments.find(p=>p.id===success.id).status,success.status)
}
const reads=[]
const keys=projectKeys()
for(const user of state.users){const {client}=await testClient(keys,user);const {data,error}=await client.functions.invoke('read-commerce',{body:{}});assert.equal(error,null);reads.push({account:user.id,...data})}
assert.equal(reads[1].payments.length,0);assert.equal(reads[1].entitlements.length,0)
const report={at:new Date().toISOString(),...result,...after,reads}
await writeFile(`planning/zenplay-2/evidence/zp11-hosted/${action}.json`,JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({result,payments:after.payments.map(p=>({id:p.id,status:p.status})),eventTypes:after.events.map(e=>e.event_type),accountBEmpty:true}))
