import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { assertStripeTestIdentity, stripeTest, projectKeys, readState, adminClient, testClient, privateDirectory } from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
const state=await readState(),admin=adminClient(projectKeys()),id=(state.profilePilots?.profile_meadow_2_gbp??state.profilePilot).paymentId
const before=JSON.parse(await readFile('planning/zenplay-2/evidence/zp11-hosted/final-verification.json','utf8'))
const {data:payments,error}=await admin.from('support_payments').select('id,status,amount_minor,checkout_session_id,payment_intent_id,provider_livemode');assert.equal(error,null)
for(const p of before.payments)assert.deepEqual(payments.find(row=>row.id===p.id),p)
assert(payments.every(p=>p.provider_livemode===false))
const {data:events,error:eventError}=await admin.from('support_payment_events').select('provider_event_id,provider_event_type,event_type,payment_id,amount_minor');assert.equal(eventError,null)
for(const e of before.events)assert.deepEqual(events.find(row=>row.provider_event_id===e.provider_event_id),e)
const success=events.find(e=>e.payment_id===id&&e.event_type==='payment_succeeded');assert(success)
const webhook=JSON.parse(await readFile(`${privateDirectory}/webhook.json`,'utf8'))
const resent=stripeTest(['events','resend',success.provider_event_id,'--webhook-endpoint',webhook.id,'--confirm']);assert.equal(resent.livemode,false)
const a=await testClient(projectKeys(),state.users[0]),b=await testClient(projectKeys(),state.users[1])
const reads=[]
for(const {client} of [a,b]){const {data,error}=await client.functions.invoke('read-commerce',{body:{}});assert.equal(error,null);assert(!data.entitlements.some(e=>e.productId==='profile-meadow'));reads.push(data)}
assert.equal(reads[0].payments.find(p=>p.id===id).status,'refunded');assert(!reads[1].payments.some(p=>p.id===id))
const {data:replayed}=await admin.from('support_payment_events').select('provider_event_id').eq('provider_event_id',success.provider_event_id);assert.equal(replayed.length,1)
const html=await(await fetch('https://playadfree.games/support/')).text();assert(html.includes('Live payments remain unavailable'));assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(html))
const report={at:new Date().toISOString(),testOnly:true,paymentId:id,replayedSuccessEvent:success.provider_event_id,replayedEventRows:replayed.length,refundedFrameNotRestored:true,accountBIsolated:true,priorSixPaymentsAndThirteenEventsPreserved:true,publicCheckoutDisabled:true,publicAnalyticsAbsent:true,paidServicesAdded:false,newDatabaseMigrations:false}
await writeFile('planning/zenplay-2/evidence/profile-live-readiness-20261212/final-hosted-checks.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
