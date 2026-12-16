// Trusted-operator workflow. Default is read-only. This integration remains test-only.
import {strict as assert} from 'node:assert'
import {writeFile} from 'node:fs/promises'
import {projectKeys,adminClient,stripeTest,assertStripeTestIdentity} from './hosted-payment-tools.mjs'
assert(process.argv.slice(2).every(a=>['--apply-test'].includes(a)),'Unknown retention option')
const apply=process.argv.includes('--apply-test'),admin=adminClient(projectKeys())
const plan=async()=>{const {data,error}=await admin.rpc('plan_commerce_retention');if(error)throw Error('Retention plan unavailable');return data}
const before=await plan(),reviewed=[],blocked=[]
if(apply){
 assertStripeTestIdentity()
 for(const row of before.filter(r=>r.provider_review_required)){
  if(row.provider_livemode!==false){blocked.push({paymentId:row.payment_id,reason:'live_provider_review_requires_separate_live_release'});continue}
  try {
   let pi=row.payment_intent_id
   if(row.checkout_session_id){
    assert(row.checkout_session_id.startsWith('cs_test_'))
    const session=stripeTest(['checkout','sessions','retrieve',row.checkout_session_id])
    assert.equal(session.livemode,false);assert.equal(session.metadata.zenplay_payment_id,row.payment_id)
    if(session.status==='open')throw Error('Provider session is still open')
    if(session.payment_intent&&!pi)throw Error('Unreconciled provider payment')
    if(pi)assert.equal(session.payment_intent,pi)
    const updated=stripeTest(['checkout','sessions','update',session.id,'-d','metadata[zenplay_account_id]=','--confirm'])
    assert(!updated.metadata.zenplay_account_id)
   }
   if(pi){
    const payment=stripeTest(['payment_intents','retrieve',pi])
    assert.equal(payment.livemode,false);assert.equal(payment.metadata.zenplay_payment_id,row.payment_id)
    if(!['succeeded','canceled','requires_payment_method'].includes(payment.status))throw Error('Provider payment needs reconciliation')
    const updated=stripeTest(['payment_intents','update',pi,'-d','metadata[zenplay_account_id]=','--confirm'])
    assert(!updated.metadata.zenplay_account_id)
    if(payment.latest_charge){
     const charge=stripeTest(['charges','retrieve',payment.latest_charge]);assert.equal(charge.livemode,false);assert.equal(charge.payment_intent,pi)
     if(charge.metadata?.zenplay_account_id){
      const updatedCharge=stripeTest(['charges','update',charge.id,'-d','metadata[zenplay_account_id]=','--confirm'])
      assert(!updatedCharge.metadata.zenplay_account_id)
     }
    }
   }
   const {error}=await admin.rpc('confirm_commerce_provider_review',{p_payment_id:row.payment_id,p_expected_activity:row.last_activity})
   if(error)throw Error('Ledger changed; review must be repeated')
   reviewed.push(row.payment_id)
  }catch{blocked.push({paymentId:row.payment_id,reason:'provider_review_or_reconciliation_incomplete'})}
 }
}
const {data:counts,error}=await admin.rpc('run_commerce_retention',{p_dry_run:!apply,p_test_only:apply})
if(error)throw Error('Retention run failed; no completion claimed')
const result={at:new Date().toISOString(),mode:apply?'apply-test':'dry-run',beforeCandidates:before.length,reviewed,blocked,counts,remainingCandidates:(await plan()).length,liveCheckoutEnabled:false}
await writeFile('planning/zenplay-2/evidence/zp11-hosted/retention-latest.json',JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result))
