import type {ProfileReservation} from '../create-support-checkout/handler.ts'
import {profileFrameOffer} from '../_shared/supportOffers.ts'
import {isEligibleSupportPayer,paymentEligibilityVersion} from '../_shared/paymentEligibility.ts'
import {isLiveStripeKey,liveOrigin,liveProfileTermsVersion} from '../_shared/liveCommerce.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { liveStarTermsVersion } from '../_shared/profileStarTerms.ts'

export type LiveCheckoutDependencies = {
  enabled(): Promise<boolean>
  starEnabled?(): Promise<boolean>
  authenticate(request:Request):Promise<{id:string;email:string}|null>
  reserve(accountId:string,offerId:string,termsVersion:string,quantity?:number):Promise<ProfileReservation>
  updatePayment(id:string,sessionId:string):Promise<void>
  secret(name:string):string|undefined
  stripeFetch(input:RequestInfo|URL,init?:RequestInit):Promise<Response>
}
export const createLiveProfileCheckoutHandler=(deps:LiveCheckoutDependencies)=>async(request:Request)=>{
  const origin=request.headers.get('Origin')
  const headers={'Cache-Control':'no-store',Vary:'Origin',...(origin===liveOrigin?{'Access-Control-Allow-Origin':origin}:{})}
  const json=(body:object,status=200)=>Response.json(body,{status,headers})
  if(origin&&origin!==liveOrigin)return json({error:'Request not allowed'},403)
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'}})
  if(request.method!=='POST')return json({error:'Method not allowed'},405)
  try {
    // Evaluated before authentication, reservation or any provider operation.
    if(!await deps.enabled())return json({error:'Live checkout is disabled.'},503)
    const user=await deps.authenticate(request)
    if(!user||!user.email||!/^\S+@\S+\.\S+$/.test(user.email))return json({error:'A verified email account is required.'},401)
    let body:Record<string,unknown>
    try{body=await request.json()}catch{return json({error:'Invalid request'},400)}
    if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length - (body.offerId===profileStarOffer.id&&Object.hasOwn(body,'quantity')?1:0)!==3||![profileFrameOffer.id,profileStarOffer.id].some(id=>id===body.offerId)||!isEligibleSupportPayer(body.eligibility))return json({error:'Choose an approved offer and confirm UK adult payment eligibility.'},400)
    const star = body.offerId === profileStarOffer.id
    const quantity = star ? (body.quantity === undefined ? 1 : body.quantity) as number : 1
    if(!Number.isSafeInteger(quantity)||quantity<1||quantity>25)return json({error:'Choose 1–25 whole stars.'},400)
    if (star && !await deps.starEnabled?.()) return json({error:'Profile star purchases are not open yet.'},503)
    const offerId = star ? profileStarOffer.id : profileFrameOffer.id
    const termsVersion = star ? liveStarTermsVersion : liveProfileTermsVersion
    const consent=body.purchaseConsent as Record<string,unknown>|undefined
    if(!consent||Array.isArray(consent)||Object.keys(consent).length!==2||consent.version!==termsVersion||consent.immediateDelivery!==true)return json({error:'Read the current purchase terms and request immediate delivery. Cancellation rights remain.'},400)
    const key=deps.secret('STRIPE_LIVE_SECRET_KEY'),priceId=deps.secret(star ? 'STRIPE_LIVE_PRICE_PROFILE_STAR_2_GBP' : 'STRIPE_LIVE_PRICE_PROFILE_MEADOW_2_GBP')
    if(!isLiveStripeKey(key)||!priceId)return json({error:'Live checkout is not configured.'},503)
    const success=deps.secret('STRIPE_LIVE_CHECKOUT_SUCCESS_URL'),cancel=deps.secret('STRIPE_LIVE_CHECKOUT_CANCEL_URL')
    try{for(const value of [success,cancel]){const u=new URL(value??'');if(u.origin!==liveOrigin||u.pathname!=='/profile/'||u.username||u.password)throw Error()}}catch{return json({error:'Live returns are not configured.'},503)}
    const providerHeaders={Authorization:`Bearer ${key}`,'Stripe-Version':'2026-11-18.endive'}
    const priceResponse=await deps.stripeFetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(priceId)}`,{headers:providerHeaders})
    if(!priceResponse.ok)throw Error('Price unavailable')
    const price=await priceResponse.json() as {livemode?:boolean;active?:boolean;type?:string;currency?:string;unit_amount?:number}
    if(price.livemode!==true||price.active!==true||price.type!=='one_time'||price.currency!=='gbp'||price.unit_amount!==200)return json({error:'Live offer configuration mismatch.'},503)
    const reservation=await deps.reserve(user.id,offerId,termsVersion,quantity)
    if(reservation.state!=='available')return json({error:reservation.state==='owned'?'Already owned.':reservation.state==='review'?'An earlier payment needs support review.':'This offer is not open for sale.'},reservation.state==='unavailable'?503:409)
    const p=reservation.payment
    if(p.account_id!==user.id||p.offer_id!==offerId||p.amount_minor!==200*quantity||p.currency!=='GBP'||(star&&(p.star_quantity??1)!==quantity))throw Error('Reservation mismatch')
    const checkoutUrl=(value:unknown)=>{const u=new URL(typeof value==='string'?value:'');if(u.protocol!=='https:'||u.hostname!=='checkout.stripe.com'||u.username||u.password||u.port)throw Error('Invalid checkout');return u.href}
    if(p.checkout_session_id){
      if(!p.checkout_session_id.startsWith('cs_live_'))throw Error('Wrong mode')
      const priorResponse=await deps.stripeFetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(p.checkout_session_id)}`,{headers:providerHeaders})
      if(!priorResponse.ok)throw Error('Prior session unavailable')
      const prior=await priorResponse.json() as {id?:string;livemode?:boolean;amount_total?:number;currency?:string;status?:string;payment_status?:string;metadata?:Record<string,string>;url?:string}
      if(prior.id!==p.checkout_session_id||prior.livemode!==true||prior.amount_total!==200*quantity||prior.currency!=='gbp'||prior.metadata?.zenplay_payment_id!==p.id||prior.metadata.zenplay_account_id!==user.id||prior.metadata.zenplay_offer_id!==p.offer_id||prior.metadata.zenplay_terms_version!==termsVersion)throw Error('Prior session mismatch')
      if(prior.status!=='open'||prior.payment_status!=='unpaid')return json({error:'Check the previous order before paying again.'},409)
      return json({checkoutUrl:checkoutUrl(prior.url),resumed:true})
    }
    const age=Date.now()-Date.parse(p.created_at)
    if(!Number.isFinite(age)||age< -60000||age>=23*60*60*1000)return json({error:'The unfinished order needs support review.'},409)
    // Stable reservation facts make a lost-response retry the same provider operation.
    const form=new URLSearchParams({mode:'payment',billing_address_collection:'required',customer_email:user.email,
      'payment_intent_data[receipt_email]':user.email,'payment_intent_data[capture_method]':'manual','wallet_options[link][display]':'never',
      'line_items[0][price]':priceId,'line_items[0][quantity]':String(quantity),success_url:star?success!.replace('checkout=','stars_checkout='):success!,cancel_url:star?cancel!.replace('checkout=','stars_checkout='):cancel!,
      integration_identifier:`zenplay_profile_${Array.from(p.id.replaceAll('-','').slice(0,8),c=>String.fromCharCode(97+c.charCodeAt(0)%26)).join('')}`})
    for(const [i,method] of ['affirm','afterpay_clearpay','klarna','cashapp','paypal','amazon_pay','revolut_pay'].entries())form.set(`excluded_payment_method_types[${i}]`,method)
    for(const prefix of ['metadata','payment_intent_data[metadata]'])for(const [name,value] of Object.entries({zenplay_payment_id:p.id,zenplay_account_id:user.id,zenplay_offer_id:p.offer_id,zenplay_terms_version:termsVersion,zenplay_immediate_delivery:'true',zenplay_cancellation_waived:'false',zenplay_eligibility_policy:paymentEligibilityVersion,zenplay_adult_payer:'true',zenplay_residence_country:'GB',zenplay_payment_authorised:'true',zenplay_eligibility_at:new Date(p.created_at).toISOString()}))form.set(`${prefix}[${name}]`,value)
    const response=await deps.stripeFetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{...providerHeaders,'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':p.id},body:form})
    if(!response.ok)throw Error('Provider failed')
    const session=await response.json() as {id?:string;livemode?:boolean;url?:string}
    if(!session.id?.startsWith('cs_live_')||session.livemode!==true)throw Error('Wrong mode')
    const destination=checkoutUrl(session.url)
    await deps.updatePayment(p.id,session.id)
    return json({checkoutUrl:destination})
  }catch{return json({error:'Checkout is unavailable. Check your account before retrying.'},502)}
}
