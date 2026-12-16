// Read-only acceptance of deployed disabled infrastructure. Never creates a live session.
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {projectKeys,readState,testClient,adminClient} from './hosted-payment-tools.mjs'
import {liveProfileTermsVersion} from '../supabase/functions/_shared/liveCommerce.ts'
import {paymentEligibilityVersion} from '../supabase/functions/_shared/paymentEligibility.ts'
const keys=projectKeys(),admin=adminClient(keys),state=await readState(),checks=[]
const {data:control,error}=await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').single();assert.equal(error,null);assert.deepEqual(control,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const {count:qualified,error:offerError}=await admin.from('commerce_offers').select('id',{count:'exact',head:true}).eq('live_qualified',true);assert.equal(offerError,null);assert.equal(qualified,0);checks.push('Database checkout/policy/delivery flags and all live offer qualifications are OFF')
const countLive=async()=>{const {count,error}=await admin.from('support_payments').select('id',{count:'exact',head:true}).eq('provider_livemode',true);assert.equal(error,null);return count}
const before=await countLive();assert.equal(before,0)
for(const user of state.users){
  const {client}=await testClient(keys,user)
  const disabled=await client.functions.invoke('create-profile-checkout',{body:{offerId:'profile_meadow_2_gbp',eligibility:{policyVersion:paymentEligibilityVersion,adultPayer:true,paymentAuthorised:true,residenceCountry:'GB'},purchaseConsent:{version:liveProfileTermsVersion,immediateDelivery:true}}})
  assert.equal(disabled.error?.context?.status,503)
  const message=await disabled.error.context.json();assert.equal(message.error,'Live checkout is disabled.')
  const live=await client.functions.invoke('read-profile-commerce',{body:{}});assert.equal(live.error,null);assert.equal(live.data.mode,'live');assert.equal(live.data.payments.length,0);assert.equal(live.data.entitlements.length,0)
  const denied=await client.from('commerce_live_control').select('*');assert(denied.error)
}
checks.push('Both approved accounts receive explicit live-checkout-disabled HTTP 503, and cannot read the server control table')
checks.push('Fresh live ownership reads stay empty and never expose test payments/entitlements')
const invalid=await fetch(keys.url+'/functions/v1/stripe-profile-live-webhook',{method:'POST',headers:{'Content-Type':'application/json','Stripe-Signature':'t=0,v1=invalid'},body:'{}'});assert.equal(invalid.status,400)
checks.push('Deployed live webhook rejects an invalid signature with HTTP 400')
const after=await countLive();assert.equal(after,before)
const html=await(await fetch('https://playadfree.games/support/')).text();assert(html.includes('Live payments remain unavailable'));assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(html))
checks.push('Public support page remains checkout-disabled and analytics-free')
const report={at:new Date().toISOString(),checks,livePaymentRowsBefore:before,livePaymentRowsAfter:after,realStripeSessionsCreated:0,paidServicesAdded:false,publicFrontendDeployed:false}
const output=process.env.ZENPLAY_LIVE_CHECK_EVIDENCE||'planning/zenplay-2/evidence/live-mode-disabled-20261212'
await mkdir(output,{recursive:true})
await writeFile(output+'/hosted.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
