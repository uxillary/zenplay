// One approved GBP 10 TEST order; resumable operations and cumulative refunds.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { projectKeys, adminClient, readState, testClient, stripeTest, assertStripeTestIdentity, privateDirectory, setServerSecrets } from './hosted-payment-tools.mjs'
const action=process.argv[2],expected=Number(process.argv[3])
assert(['start','check','partial','refund','replay','finish','close'].includes(action))
assertStripeTestIdentity()
const output='planning/zenplay-2/evidence/star-collection-hosted-20261214'
await mkdir(output,{recursive:true})
const manifest=JSON.parse(await readFile('planning/zenplay-2/evidence/star-sales-preparation-20261214/rollout-candidate.json','utf8'))
// Node cannot strip TypeScript inside node_modules; verify current pure modules
// against the approved snapshot before importing their workspace copies.
for(const name of ['profileStarTerms','paymentEligibility']){
 const path='supabase/functions/_shared/'+name+'.ts'
 assert.equal(createHash('sha256').update(await readFile(path)).digest('hex'),manifest.sourceSha256[path])
}
const terms=await import(pathToFileURL(resolve('supabase/functions/_shared/profileStarTerms.ts')))
const {paymentEligibilityVersion}=await import(pathToFileURL(resolve('supabase/functions/_shared/paymentEligibility.ts')))
const offerId='profile_star_2_gbp',keys=projectKeys(),admin=adminClient(keys)
const stateFile=privateDirectory+'/star-collection-20261214.json'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const rows=async table=>{const r=await admin.from(table).select('*');assert.equal(r.error,null,'Hosted read failed: '+table);return r.data}
const close=async()=>{
 const r=await admin.from('profile_star_control').update({test_checkout_enabled:false}).eq('singleton',true);assert.equal(r.error,null)
 await setServerSecrets({ZENPLAY_STAR_TEST_ENABLED:'false'})
}
const controls=async()=>{
 const global=await rows('commerce_live_control'),star=await rows('profile_star_control'),offers=await rows('commerce_offers'),payments=await rows('support_payments')
 assert.equal(global.length,1);for(const name of ['checkout_enabled','policies_ready','contract_delivery_ready'])assert.equal(global[0][name],false)
 assert.equal(star[0].live_checkout_enabled,false);assert(!offers.some(o=>o.live_qualified));assert(!payments.some(p=>p.provider_livemode))
 assert.equal(star[0].test_terms_version,terms.starTestTermsVersion);assert.equal(star[0].test_terms_text,terms.testStarPurchaseTerms)
 return {globalOff:true,liveOff:true,testEnabled:star[0].test_checkout_enabled,livePaymentRows:0,payments:payments.length}
}
if(action==='close'){
 await close();console.log(JSON.stringify({action,...await controls()}));process.exit(0)
}
let run
try{run=JSON.parse(await readFile(stateFile,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
const save=()=>writeFile(stateFile,JSON.stringify(run),{mode:0o600})
const read=async client=>{const r=await client.functions.invoke('read-commerce',{body:{}});assert.equal(r.error,null);assert.equal(r.data.mode,'test');return r.data}
const saveReport=async snapshot=>{
 const report={at:new Date().toISOString(),action,paymentId:run.paymentId??null,sessionId:run.sessionId??null,checks:run.checks,
 starCount:snapshot.starCount,starCheckoutAvailable:snapshot.starCheckoutAvailable,...await controls(),
 newOrders:run.paymentId?1:0,realMoneyMoved:false,publicFrontendDeployed:false,paidServicesAdded:false}
 await writeFile(output+'/'+action+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,checks:run.checks.length}))
}
try{
 await controls()
 const users=(await readState()).users
 assert.equal(users.length,2)
 const a=await testClient(keys,users[0]),b=await testClient(keys,users[1])
 if(!run){
  assert.equal(action,'start','Start this scoped verification first')
  run={checks:[],old:{}}
  for(const table of ['support_payments','support_payment_events','profile_star_order_contracts','profile_star_purchase_confirmations'])run.old[table]=await rows(table)
  const before=await read(a.client);assert.equal(before.starCount,0)
  assert(!run.old.support_payments.some(p=>p.offer_id===offerId&&['initiated','failed'].includes(p.status)))
  await save()
 }
 assert(run.old&&Array.isArray(run.checks))
 const body={offerId,quantity:5,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true},purchaseConsent:{version:terms.starTestTermsVersion,immediateDelivery:true}}
 if(action==='start'){
  assert(!run.complete,'Completed/refunded verification cannot create another order')
  if(run.sessionId){
   const previous=stripeTest(['checkout','sessions','retrieve',run.sessionId])
   assert.equal(previous.livemode,false);assert.equal(previous.status,'open','Existing order already completed: use check/refund, never start again')
   assert.equal(previous.payment_status,'unpaid')
  }
  const deployed=JSON.parse(await readFile(output+'/functions-deployed.json','utf8'));assert(deployed.completed);assert.equal(deployed.snapshotSha256,manifest.snapshotSha256)
  const old=JSON.parse(await readFile('planning/zenplay-2/evidence/profile-stars-hosted-20261214/hosted-setup.json','utf8'))
  const price=stripeTest(['prices','retrieve',old.stripePriceId]);assert.equal(price.livemode,false);assert.equal(price.unit_amount,200);assert.equal(price.type,'one_time');assert.equal(price.active,true);assert.equal(price.currency,'gbp')
  const r=await admin.from('profile_star_control').update({test_checkout_enabled:true}).eq('singleton',true);assert.equal(r.error,null)
  await setServerSecrets({ZENPLAY_STAR_TEST_ENABLED:'true'})
  const invoke=()=>a.client.functions.invoke('create-support-checkout',{body})
  const results=await Promise.all(Array.from({length:3},invoke))
  for(let i=0;i<results.length;i++){
   if(results[i].error?.context?.status===502){run.checks.push('Concurrent transient HTTP 502 retried against the same reservation');results[i]=await invoke()}
   if(results[i].error)throw Error('Hosted collection checkout failed with HTTP '+results[i].error.context?.status)
  }
  const url=results[0].data.checkoutUrl
  for(const result of results)assert.equal(result.data.checkoutUrl,url)
  const pending=(await rows('support_payments')).filter(p=>p.offer_id===offerId&&p.account_id===users[0].id&&p.status==='initiated')
  assert.equal(pending.length,1);const p=pending[0]
  if(run.paymentId)assert.equal(p.id,run.paymentId,'Never replace an existing verification order')
  run.paymentId=p.id;run.sessionId=p.checkout_session_id;run.checkoutUrl=url;await save()
  const session=stripeTest(['checkout','sessions','retrieve',run.sessionId]);assert.equal(session.livemode,false);assert.equal(session.amount_total,1000);assert.equal(session.currency,'gbp');assert.equal(session.metadata.zenplay_terms_version,terms.starTestTermsVersion)
  const lines=stripeTest(['checkout','sessions','list_line_items',run.sessionId]);assert.equal(lines.data.length,1);assert.equal(lines.data[0].quantity,5);assert.equal(lines.data[0].price.id,price.id)
  const contract=(await rows('profile_star_order_contracts')).find(c=>c.payment_id===run.paymentId);assert.equal(contract.quantity,5);assert.equal(contract.terms_text,terms.testStarPurchaseTerms)
  const wrongQuantity=await a.client.functions.invoke('create-support-checkout',{body:{...body,quantity:4}});assert.equal(wrongQuantity.error?.context?.status,409)
  run.checks.push('Three concurrent requests resume one five-star GBP 10 TEST session; different quantity requires review; exact frozen v2 contract')
  console.log('CHECKOUT_URL='+url)
 }
 assert(run.paymentId&&run.sessionId)
 const session=stripeTest(['checkout','sessions','retrieve',run.sessionId]);assert.equal(session.livemode,false);assert.equal(session.amount_total,1000)
 if(['partial','refund','finish'].includes(action)){
  assert(session.payment_intent);const intent=stripeTest(['payment_intents','retrieve',session.payment_intent]);assert.equal(intent.livemode,false);assert.equal(intent.amount,1000)
  const charge=stripeTest(['charges','retrieve',intent.latest_charge]);assert.equal(charge.livemode,false);assert.equal(charge.captured,true)
  if(action==='partial'||action==='refund'){
   const desired=action==='partial'?200:1000,previous=action==='partial'?0:200
   if(charge.amount_refunded===previous){const refund=stripeTest(['refunds','create','--payment-intent',intent.id,'--amount',String(desired-previous),'--idempotency',`zenplay-collection-${run.paymentId}-${action}-v2`,'--confirm']);assert.equal(refund.status,'succeeded');assert.equal(refund.amount,desired-previous)}
   else assert.equal(charge.amount_refunded,desired,'Unexpected cumulative refund; do not send another')
   run.checks.push(`TEST cumulative refund GBP ${desired/100} verified with idempotent provider action`)
  }
  if(action==='finish'){
   assert.equal(intent.status,'succeeded');assert.equal(intent.amount_received,1000);assert.equal(charge.amount_refunded,1000)
   assert.equal(charge.billing_details.address.country,'GB');assert.equal(charge.payment_method_details.card.country,'GB')
   run.provider={amountMinor:1000,refundedMinor:1000,currency:'gbp',captured:true,livemode:false,billingCountry:'GB',cardCountry:'GB',uncapturedAuthorisation:false}
  }
 }
 if(action==='replay'){
  const facts=(await rows('support_payment_events')).filter(e=>e.payment_id===run.paymentId&&e.event_type==='payment_succeeded');assert.equal(facts.length,1)
  const hook=JSON.parse(await readFile(privateDirectory+'/webhook.json','utf8'))
  const replay=stripeTest(['events','resend',facts[0].provider_event_id,'--webhook-endpoint',hook.id,'--confirm']);assert.equal(replay.livemode,false)
  run.checks.push('Original real-provider signed success event resent after full refund')
 }
 let snapshot=await read(a.client)
 const desired=action==='partial'?4:action==='refund'||action==='replay'||action==='finish'?0:action==='check'?expected:undefined
 if(desired!==undefined){
  assert(Number.isSafeInteger(desired))
  for(let i=0;i<40&&snapshot.starCount!==desired;i++){await new Promise(r=>setTimeout(r,1000));snapshot=await read(a.client)}
  assert.equal(snapshot.starCount,desired)
  run.checks.push(`Fresh hosted TEST ownership confirms ${desired} stars`)
 }
 const order=snapshot.starOrders.find(o=>o.id===run.paymentId);assert(order)
 assert.equal(order.terms_text,terms.testStarPurchaseTerms);assert.equal(order.terms_sha256,sha(terms.testStarPurchaseTerms))
 if(action!=='start'){
  assert.equal(order.confirmation_kind,'at_payment');assert(order.confirmation_text);assert.equal(order.confirmation_sha256,sha(order.confirmation_text))
  assert(order.confirmation_text.includes('Quantity: 5 stars'));assert(order.confirmation_text.includes('Total paid: GBP 10.00'));assert(order.confirmation_text.endsWith(terms.testStarPurchaseTerms))
  if(run.confirmationSha256)assert.equal(order.confirmation_sha256,run.confirmationSha256);else run.confirmationSha256=order.confirmation_sha256
  await writeFile(output+'/test-order-confirmation.txt',order.confirmation_text)
  const exact=await a.client.functions.invoke('read-commerce',{body:{orderId:run.paymentId}});assert.equal(exact.error,null);assert.deepEqual(exact.data.starOrder,order)
  const other=await b.client.functions.invoke('read-commerce',{body:{orderId:run.paymentId}});assert.equal(other.error?.context?.status,404)
  const live=await a.client.functions.invoke('read-profile-commerce',{body:{orderId:run.paymentId}});assert.equal(live.error?.context?.status,404)
 }
 const other=await read(b.client);assert.equal(other.starCount,0);assert(!other.starOrders.some(o=>o.id===run.paymentId))
 const live=await a.client.functions.invoke('read-profile-commerce',{body:{}});assert.equal(live.error,null);assert.equal(live.data.starCount,0);assert.equal(live.data.starCheckoutAvailable,false)
 const disabled=await a.client.functions.invoke('create-profile-checkout',{body});assert.equal(disabled.error?.context?.status,503)
 if(action==='finish'){
  await close();snapshot=await read(a.client);assert.equal(snapshot.starCheckoutAvailable,false);assert.equal(snapshot.starCount,0)
  for(const [table,oldRows] of Object.entries(run.old)){
   const current=await rows(table),key=table==='profile_star_order_contracts'||table==='profile_star_purchase_confirmations'?'payment_id':'id'
   for(const row of oldRows)assert.deepEqual(current.find(item=>item[key]===row[key]),row,'Historical facts changed in '+table)
  }
  const payments=await rows('support_payments'),events=await rows('support_payment_events')
  assert.equal(payments.length,run.old.support_payments.length+1)
  assert.equal(new Set(events.map(e=>e.provider_event_id)).size,events.length)
  assert.equal(order.status,'refunded')
  const denied=await a.client.from('profile_star_purchase_confirmations').select('payment_id');assert(denied.error)
  run.complete=true;run.checks.push('Every historical row preserved; one new fully refunded TEST order retained; new TEST sales closed; live checkout HTTP 503 and ownership empty')
  await writeFile(output+'/provider-reconciliation.json',JSON.stringify({at:new Date().toISOString(),paymentId:run.paymentId,sessionId:run.sessionId,...run.provider,priorPaymentsPreserved:run.old.support_payments.length,priorEventsPreserved:run.old.support_payment_events.length,totalPayments:payments.length,totalEvents:events.length,discrepancies:0},null,2)+'\n')
 }
 await save();await saveReport(snapshot)
}catch(error){
 try{await close()}catch{console.error('TEST close failed: run the close action immediately; live settings were not changed')}
 if(run)await save()
 throw error
}
