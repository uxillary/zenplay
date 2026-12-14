// Actual hosted TEST sessions/events/refunds. Never accepts live CLI overrides.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {projectKeys,adminClient,readState,testClient,stripeTest,assertStripeTestIdentity,privateDirectory,setServerSecrets} from './hosted-payment-tools.mjs'
import {profileStarOffer as offer,starTermsVersion} from '../supabase/functions/_shared/profileStars.ts'
import {testStarPurchaseTerms} from '../supabase/functions/_shared/profileStarTerms.ts'
import {paymentEligibilityVersion} from '../supabase/functions/_shared/paymentEligibility.ts'
assertStripeTestIdentity()
const action=process.argv[2],allowed=['start','check','partial','refund','replay','win','finish']
assert(allowed.includes(action))
const output='planning/zenplay-2/evidence/profile-stars-hosted-20261214/'
const path=privateDirectory+'/star-verification-20261214.json'
const keys=projectKeys(),admin=adminClient(keys),users=(await readState()).users
const a=await testClient(keys,users[0]),b=await testClient(keys,users[1])
let run
try{run=JSON.parse(await readFile(path,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
if(!run){
  const payments=await admin.from('support_payments').select('*').neq('offer_id',offer.id)
  const events=await admin.from('support_payment_events').select('*')
  assert.equal(payments.error,null);assert.equal(events.error,null)
  run={orders:[],checks:[],oldPayments:payments.data,oldEvents:events.data}
}
const save=()=>writeFile(path,JSON.stringify(run),{mode:0o600})
const read=async client=>{const {data,error}=await client.functions.invoke('read-commerce',{body:{}});assert.equal(error,null);assert.equal(data.mode,'test');assert(Number.isSafeInteger(data.starCount));return data}
const wait=async(expected,status)=>{
  for(let i=0;i<45;i++){
    const data=await read(a.client)
    if(data.starCount===expected&&(!status||data.starOrders.find(o=>o.id===run.orders.at(-1)?.id)?.status===status))return data
    await new Promise(r=>setTimeout(r,1000))
  }
  throw Error('Hosted star count did not reach '+expected)
}
const body={offerId:offer.id,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true},purchaseConsent:{version:starTermsVersion,immediateDelivery:true}}
const expected=process.argv[3]===undefined?undefined:Number(process.argv[3])
let checkoutUrl
if(action==='start'){
  const results=await Promise.all(Array.from({length:3},()=>a.client.functions.invoke('create-support-checkout',{body})))
  for(let i=0;i<results.length;i++){
    if(results[i].error?.context?.status===502){
      // Stripe can reject simultaneous identical in-flight idempotency keys.
      // A normal retry must resume the same reserved session, never add an order.
      run.checks.push('Concurrent provider request returned transient 502; sequential retry checked for the same reservation')
      results[i]=await a.client.functions.invoke('create-support-checkout',{body})
    }
    if(results[i].error){const response=results[i].error.context;const errorBody=await response?.json();throw Error('Hosted test checkout '+response?.status+': '+errorBody?.error)}
  }
  checkoutUrl=results[0].data.checkoutUrl
  for(const result of results)assert.equal(result.data.checkoutUrl,checkoutUrl)
  const {data:payment,error}=await admin.from('support_payments').select('*').eq('offer_id',offer.id).eq('account_id',users[0].id).eq('provider_livemode',false).eq('status','initiated').single()
  assert.equal(error,null);assert(payment.checkout_session_id?.startsWith('cs_test_'))
  assert(!run.orders.some(o=>o.id===payment.id),'The prior order must finish before starting another')
  const session=stripeTest(['checkout','sessions','retrieve',payment.checkout_session_id])
  assert.equal(session.livemode,false);assert.equal(session.amount_total,200);assert.equal(session.currency,'gbp')
  assert.equal(session.metadata.zenplay_terms_version,starTermsVersion);assert.equal(session.metadata.zenplay_cancellation_waived,'false')
  assert.equal(new URL(session.success_url).pathname,'/profile/');assert(new URL(session.success_url).searchParams.has('stars_checkout'))
  run.orders.push({id:payment.id,sessionId:session.id})
  run.checks.push('Three concurrent hosted requests share one test Checkout and frozen contract for order '+run.orders.length)
}
if(action==='partial'||action==='refund'){
  const index=Number(process.argv[3]);assert(Number.isInteger(index)&&run.orders[index])
  const session=stripeTest(['checkout','sessions','retrieve',run.orders[index].sessionId]);assert.equal(session.livemode,false)
  assert(session.payment_intent)
  const intent=stripeTest(['payment_intents','retrieve',session.payment_intent]);assert.equal(intent.livemode,false);assert.equal(intent.amount,200)
  const refund=stripeTest(['refunds','create','--payment-intent',intent.id,'--amount',action==='partial'?'100':'200','--idempotency',`zenplay-star-${run.orders[index].id}-${action}-v1`,'--confirm'])
  assert.equal(refund.status,'succeeded')
  run.checks.push((action==='partial'?'Partial GBP 1 refund':'Full GBP 2 refund')+' submitted through actual test Stripe for order '+(index+1))
}
if(action==='replay'){
  for(const order of run.orders){
    const {data,error}=await admin.from('support_payment_events').select('*').eq('payment_id',order.id).eq('event_type','payment_succeeded')
    assert.equal(error,null)
    for(const event of data){const hook=JSON.parse(await readFile(privateDirectory+'/webhook.json','utf8'));const r=stripeTest(['events','resend',event.provider_event_id,'--webhook-endpoint',hook.id,'--confirm']);assert.equal(r.livemode,false)}
  }
  run.checks.push('Actual signed test success events resent after refunds; duplicates must not restore quantity')
}
if(action==='win'){
  const order=run.orders[Number(process.argv[3])];assert(order)
  const session=stripeTest(['checkout','sessions','retrieve',order.sessionId]);assert.equal(session.livemode,false)
  const dispute=stripeTest(['disputes','list','--limit','100']).data.find(d=>d.payment_intent===session.payment_intent)
  assert(dispute);assert.equal(dispute.livemode,false)
  const result=stripeTest(['disputes','update',dispute.id,'-d','evidence[uncategorized_text]=winning_evidence','--submit','true','--confirm'])
  assert.equal(result.livemode,false)
  run.checks.push('Provider test dispute received and winning_evidence submitted for order '+(run.orders.indexOf(order)+1))
}
let snapshot=action==='check'&&Number.isInteger(expected)?await wait(expected,process.argv[4]):await read(a.client)
if(action==='check')run.checks.push('Verified hosted count '+snapshot.starCount+(process.argv[4]?' and latest order '+process.argv[4]:''))
const other=await read(b.client);assert.equal(other.starCount,0)
for(const order of run.orders){
  assert(!other.payments.some(p=>p.id===order.id));assert(!other.starOrders.some(p=>p.id===order.id))
  const frozen=snapshot.starOrders.find(p=>p.id===order.id);assert(frozen)
  assert.equal(frozen.terms_text,testStarPurchaseTerms);assert.equal(frozen.terms_version,starTermsVersion)
  assert.equal(frozen.terms_sha256,createHash('sha256').update(testStarPurchaseTerms).digest('hex'))
}
const live=await a.client.functions.invoke('read-profile-commerce',{body:{}});assert.equal(live.error,null);assert.equal(live.data.mode,'live');assert.equal(live.data.starCount,0);assert.equal(live.data.starCheckoutAvailable,false)
const disabled=await a.client.functions.invoke('create-profile-checkout',{body});assert.equal(disabled.error?.context?.status,503)
const controls=await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').single();assert.equal(controls.error,null);assert.deepEqual(controls.data,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const {count:livePayments,error:liveError}=await admin.from('support_payments').select('id',{head:true,count:'exact'}).eq('provider_livemode',true);assert.equal(liveError,null);assert.equal(livePayments,0)
if(action==='finish'){
  assert.equal(snapshot.starCount,0)
  const payments=await admin.from('support_payments').select('*').neq('offer_id',offer.id),events=await admin.from('support_payment_events').select('*')
  assert.equal(payments.error,null);assert.equal(events.error,null)
  for(const old of run.oldPayments)assert.deepEqual(payments.data.find(p=>p.id===old.id),old)
  for(const old of run.oldEvents)assert.deepEqual(events.data.find(e=>e.id===old.id),old)
  const seen=new Set();for(const event of events.data){assert(!seen.has(event.provider_event_id));seen.add(event.provider_event_id)}
  const denied=await a.client.rpc('read_profile_star_count',{p_account_id:users[1].id,p_livemode:false});assert(denied.error)
  const contracts=await a.client.from('profile_star_order_contracts').select('*');assert(contracts.error)
  const {error}=await admin.from('profile_star_control').update({test_checkout_enabled:false}).eq('singleton',true);assert.equal(error,null)
  await setServerSecrets({ZENPLAY_STAR_TEST_ENABLED:'false'})
  snapshot=await read(a.client);assert.equal(snapshot.starCheckoutAvailable,false)
  run.checks.push('Existing financial rows preserved; browser roles denied direct counts/contracts; all real test orders retained; test star checkout closed after verification')
}
await save()
const report={at:new Date().toISOString(),action,checks:run.checks,orders:snapshot.starOrders.map(o=>({id:o.id,status:o.status,termsVersion:o.terms_version,termsSha256:o.terms_sha256})),starCount:snapshot.starCount,starCheckoutAvailable:snapshot.starCheckoutAvailable,accountBIsolated:true,frozenContractsVerified:true,liveStarCount:0,livePaymentRows:livePayments,liveCheckoutStatus:503,paidServicesAdded:false,publicFrontendDeployed:false}
await mkdir(output,{recursive:true});await writeFile(output+action+'-'+run.orders.length+'-'+report.at.replaceAll(/[:.]/g,'-')+'.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,...(checkoutUrl?{checkoutUrl}:{}),checks:run.checks.length}))
