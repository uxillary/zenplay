import {getBrowserSupabaseClient} from '../lib/supabaseAccountService'
import {checkoutDestination} from './browser'
import {validateLiveSnapshot} from './liveSnapshot'
import {liveProfileTermsVersion} from '../../supabase/functions/_shared/liveCommerce'
import type {PaymentEligibility} from '../../supabase/functions/_shared/paymentEligibility'

const invoke=async(name:string,body:object)=>{
  const client=getBrowserSupabaseClient()
  if(!client||!navigator.onLine)throw Error('Connect online and sign in to continue. Free games remain available.')
  const {data,error}=await client.functions.invoke(name,{body})
  if(error)throw Error('Live checkout is unavailable. No payment is confirmed here; check your account before retrying.')
  return data
}
export const readLiveCommerce=async()=>validateLiveSnapshot(await invoke('read-profile-commerce',{}))
export const startLiveProfileCheckout=async(eligibility:PaymentEligibility,immediateDelivery:boolean)=>{
  const data=await invoke('create-profile-checkout',{offerId:'profile_meadow_2_gbp',eligibility,purchaseConsent:{version:liveProfileTermsVersion,immediateDelivery}})
  const url=checkoutDestination(data?.checkoutUrl)
  if(!new URL(url).pathname.split('/').some(segment=>segment.startsWith('cs_live_')))throw Error('Wrong payment environment.')
  return url
}
