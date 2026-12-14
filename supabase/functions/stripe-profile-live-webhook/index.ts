import {createSupabaseContext} from 'npm:@supabase/server@1'
import {createStripeSupportWebhookHandler} from '../stripe-support-webhook/handler.ts'
import {settleEligibleSupportAuthorization} from '../stripe-support-webhook/captureEligibility.ts'
import {liveCheckoutAllowed} from '../_shared/liveCommerce.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { starCheckoutReady } from '../_shared/profileStarReadiness.ts'
declare const Deno:{serve(handler:(request:Request)=>Promise<Response>):void;env:{get(name:string):string|undefined}}
const providerFetch=(input:RequestInfo|URL,init?:RequestInit)=>fetch(input,{...init,redirect:'error',signal:AbortSignal.timeout(10000)})
Deno.serve(async request=>{
  const {data:context,error}=await createSupabaseContext(request,{auth:'none'})
  if(error||!context)return Response.json({error:'Webhook unavailable'},{status:503})
  const admin=context.supabaseAdmin
  const read=async(query:{id?:string;paymentIntentId?:string})=>{
    let q=admin.from('support_payments').select('id,account_id,offer_id,amount_minor,currency,payment_intent_id,account_unlinked_at,profile_star_order_contracts(quantity)').eq('provider_livemode',true)
    q=query.id?q.eq('id',query.id):q.eq('payment_intent_id',query.paymentIntentId!)
    const {data,error}=await q.maybeSingle();if(error)throw error;return data?{...data,star_quantity:data.profile_star_order_contracts?.quantity}:null
  }
  return createStripeSupportWebhookHandler({mode:'live',ignoreUnrelatedEvents:true,secret:Deno.env.get('STRIPE_LIVE_WEBHOOK_SIGNING_SECRET'),
    async authorizePayment(payment,intentId){return settleEligibleSupportAuthorization({mode:'live',secret:Deno.env.get('STRIPE_LIVE_SECRET_KEY'),stripeFetch:providerFetch,
      async captureEnabled(record){
        if(Deno.env.get('ZENPLAY_LIVE_CHECKOUT_ENABLED')!=='true')return false
        const {data,error}=await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').eq('singleton',true).single()
        if(error||!liveCheckoutAllowed(Deno.env.get('ZENPLAY_LIVE_CHECKOUT_ENABLED'),data))return false
        if(record.offer_id!==profileStarOffer.id)return true
        if(Deno.env.get('ZENPLAY_STAR_LIVE_ENABLED')!=='true')return false
        const [control,offer]=await Promise.all([admin.from('profile_star_control').select('*').single(),admin.from('commerce_offers').select('*').eq('id',profileStarOffer.id).single()])
        return !control.error&&!offer.error&&starCheckoutReady(true,Deno.env.get('ZENPLAY_STAR_LIVE_ENABLED'),control.data,offer.data)
      },
    },payment,intentId)},
    async lookupPayment(query){
      const row=await read(query);if(row||query.id||!query.paymentIntentId)return row
      // Refunds/disputes can arrive before the first success has bound the intent.
      // Retrieve a fresh provider object to associate only our own live payment.
      const key=Deno.env.get('STRIPE_LIVE_SECRET_KEY')
      if(!key||!/^(rk|sk)_live_/.test(key))throw Error('Live association lookup unavailable')
      const response=await providerFetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(query.paymentIntentId)}`,{headers:{Authorization:`Bearer ${key}`,'Stripe-Version':'2026-11-18.endive'}})
      if(!response.ok)throw Error('Live association lookup failed')
      const intent=await response.json() as {id?:string;livemode?:boolean;metadata?:Record<string,string>}
      if(intent.id!==query.paymentIntentId||intent.livemode!==true)throw Error('Wrong provider mode')
      return intent.metadata?.zenplay_payment_id?read({id:intent.metadata.zenplay_payment_id}):null
    },
    async recordEvent(event){const {error}=await admin.rpc('record_verified_live_payment_event',{p_provider_event_id:event.providerEventId,p_provider_event_type:event.providerEventType,p_provider_object_id:event.providerObjectId,p_payment_id:event.paymentId,p_account_id:event.accountId,p_event_type:event.eventType,p_amount_minor:event.amountMinor,p_currency:event.currency,p_occurred_at:event.occurredAt,p_payment_intent_id:event.paymentIntentId});if(error)throw error},
  })(request)
})
