import test from 'node:test'
import assert from 'node:assert/strict'
import { settleEligibleSupportAuthorization } from './captureEligibility.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { liveStarTermsVersion } from '../_shared/profileStarTerms.ts'
import { paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'
test('star capture rechecks qualification and exact consent; disabling never charges an authorisation',async()=>{
 for(const allowed of [true,false])for(const consent of [true,false]){
  const operations:string[]=[]
  const result=await settleEligibleSupportAuthorization({mode:'live',secret:'rk_live_fixture',captureEnabled:async()=>allowed,stripeFetch:async(url,init)=>{
   if(init?.method==='POST'){operations.push(String(url));return Response.json({id:'pi_star',livemode:true,status:allowed&&consent?'succeeded':'canceled',amount_received:200})}
   return Response.json({id:'pi_star',livemode:true,status:'requires_capture',capture_method:'manual',amount:200,amount_capturable:200,currency:'gbp',metadata:{zenplay_payment_id:'order',zenplay_account_id:'owner',zenplay_offer_id:profileStarOffer.id,zenplay_terms_version:consent?liveStarTermsVersion:'wrong',zenplay_immediate_delivery:'true',zenplay_cancellation_waived:'false',zenplay_eligibility_policy:paymentEligibilityVersion,zenplay_adult_payer:'true',zenplay_residence_country:'GB',zenplay_payment_authorised:'true'},latest_charge:{id:'ch_star',livemode:true,payment_intent:'pi_star',payment_method_details:{type:'card'},billing_details:{address:{country:'GB'}}}})
  }},{id:'order',account_id:'owner',offer_id:profileStarOffer.id,amount_minor:200,currency:'GBP'},'pi_star')
  assert.equal(result,allowed&&consent?'captured':'cancelled');assert(operations[0].endsWith(allowed&&consent?'/capture':'/cancel'))
 }
})
