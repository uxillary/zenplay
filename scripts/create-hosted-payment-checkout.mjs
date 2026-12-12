import { writeFile } from 'node:fs/promises'
import { paymentEligibilityVersion } from '../supabase/functions/_shared/paymentEligibility.ts'
import {projectKeys,readState,testClient,statePath,adminClient,assertStripeTestIdentity,stripeTest} from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
const offerId=process.argv[2]??'support_2_gbp',label=process.argv[3]??'success'
if(!['support_2_gbp','support_5_gbp','support_10_gbp'].includes(offerId)||!['success','cancel','failure','refund','dispute','eligibility-gb','eligibility-us'].includes(label))throw Error('Invalid verification scenario')
const keys=projectKeys(),state=await readState(),a=await testClient(keys,state.users[0])
state.checkouts??=[]
if(state.checkouts.some(item=>item.label===label))throw Error('Scenario already has a checkout; inspect its state before creating another')
const {data,error}=await a.client.functions.invoke('create-support-checkout',{body:{offerId,eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,residenceCountry:'GB',paymentAuthorised:true}}})
if(error){console.log(JSON.stringify({status:error.context?.status,error:error.context?await error.context.json():error.name}));process.exitCode=1}
else {
  const {data:rows,error:readError}=await adminClient(keys).from('support_payments').select('id,checkout_session_id,provider_livemode,amount_minor,status').eq('account_id',state.users[0].id).eq('provider_livemode',false).order('created_at',{ascending:false}).limit(1)
  if(readError||rows?.length!==1)throw Error('Checkout ledger verification failed')
  const payment=rows[0],session=stripeTest(['checkout','sessions','retrieve',payment.checkout_session_id])
  if(session.livemode!==false||session.amount_total!==payment.amount_minor||session.metadata.zenplay_payment_id!==payment.id)throw Error('Provider checkout facts mismatch')
  state.checkouts.push({label,offerId,paymentId:payment.id,sessionId:session.id,checkoutUrl:data.checkoutUrl})
  await writeFile(statePath,JSON.stringify(state),{mode:0o600})
  console.log(JSON.stringify({label,paymentId:payment.id,sessionId:session.id,amountMinor:payment.amount_minor,livemode:false,checkoutUrl:data.checkoutUrl}))
}
