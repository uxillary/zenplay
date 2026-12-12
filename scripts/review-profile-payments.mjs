// Read-only operator check. No provider/ledger updates, refunds or email sends.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {assertStripeTestIdentity,stripeTest,projectKeys,adminClient,readState,testClient} from './hosted-payment-tools.mjs'
assert.equal(process.argv.length,2);assertStripeTestIdentity()
const keys=projectKeys(),admin=adminClient(keys),state=await readState(),rows=[],issues=[]
const {data:offers,error:offerError}=await admin.from('commerce_offers').select('id,product_id,amount_minor').eq('product_id','profile-meadow');assert.equal(offerError,null)
const {data:payments,error}=await admin.from('support_payments').select('id,account_id,offer_id,amount_minor,currency,status,checkout_session_id,payment_intent_id,provider_livemode,created_at').in('offer_id',offers.map(o=>o.id));assert.equal(error,null)
for(const p of payments){
  assert.equal(p.provider_livemode,false)
  if(!state.users.some(u=>u.id===p.account_id)){issues.push({paymentId:p.id,reason:'outside_disposable_account_scope'});continue}
  const row={paymentId:p.id,ledgerStatus:p.status,amountMinor:p.amount_minor,providerStatus:null,refundAmount:null}
  if(!p.checkout_session_id){issues.push({paymentId:p.id,reason:'orphan_reservation_requires_review'});rows.push(row);continue}
  assert(p.checkout_session_id.startsWith('cs_test_'))
  const session=stripeTest(['checkout','sessions','retrieve',p.checkout_session_id]);assert.equal(session.livemode,false);assert.equal(session.metadata.zenplay_payment_id,p.id);assert.equal(session.metadata.zenplay_account_id,p.account_id);assert.equal(session.metadata.zenplay_offer_id,p.offer_id);assert.equal(session.amount_total,p.amount_minor)
  row.providerStatus=session.status
  if(session.payment_intent){
    const intent=stripeTest(['payment_intents','retrieve',session.payment_intent]);assert.equal(intent.livemode,false);assert.equal(intent.metadata.zenplay_payment_id,p.id)
    if(p.payment_intent_id&&p.payment_intent_id!==intent.id)issues.push({paymentId:p.id,reason:'intent_association_mismatch'})
    row.providerStatus=intent.status
    if(intent.latest_charge){
      const charge=stripeTest(['charges','retrieve',intent.latest_charge]);assert.equal(charge.livemode,false);row.refundAmount=charge.amount_refunded
      let disputeState=null
      if(charge.disputed){
        const disputes=stripeTest(['disputes','list','--payment-intent',intent.id,'--limit','100'])
        if(disputes.has_more||!disputes.data.length)issues.push({paymentId:p.id,reason:'incomplete_dispute_review'})
        for(const dispute of disputes.data)assert.equal(dispute.livemode,false)
        disputeState=disputes.data.some(d=>d.status==='lost')?'dispute_lost':disputes.data.some(d=>d.status!=='won')?'disputed':null
      }
      const expected=disputeState??(charge.amount_refunded>=p.amount_minor?'refunded':charge.amount_refunded>0?'partially_refunded':intent.status==='succeeded'?'paid':intent.status==='canceled'?'cancelled':null)
      if(expected&&p.status!==expected)issues.push({paymentId:p.id,reason:'provider_ledger_status_mismatch',expected})
    }
  } else if(session.status==='expired'&&p.status!=='cancelled')issues.push({paymentId:p.id,reason:'expired_session_not_reconciled'})
  rows.push(row)
}
for(const user of state.users){const {client}=await testClient(keys,user),{data,error}=await client.functions.invoke('read-commerce',{body:{}});assert.equal(error,null);const active=payments.some(p=>p.account_id===user.id&&p.status==='paid');if(data.entitlements.some(e=>e.productId==='profile-meadow')!==active)issues.push({reason:'entitlement_projection_mismatch',account:user.id})}
const report={at:new Date().toISOString(),readOnly:true,testOnly:true,rows,issues,liveCheckoutEnabled:false,paidServicesAdded:false,automaticCorrections:false}
await mkdir('planning/zenplay-2/evidence/profile-live-readiness-20261212',{recursive:true});await writeFile('planning/zenplay-2/evidence/profile-live-readiness-20261212/provider-review.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report));if(issues.length)process.exitCode=1
