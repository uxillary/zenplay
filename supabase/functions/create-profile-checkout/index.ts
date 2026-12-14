import {createSupabaseContext} from 'npm:@supabase/server@1'
import {createLiveProfileCheckoutHandler} from './handler.ts'
import {liveCheckoutAllowed} from '../_shared/liveCommerce.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { starCheckoutReady } from '../_shared/profileStarReadiness.ts'
declare const Deno:{serve(handler:(request:Request)=>Promise<Response>):void;env:{get(name:string):string|undefined}}
Deno.serve(async request=>{
  let context:Awaited<ReturnType<typeof createSupabaseContext>>['data']
  const getContext=async()=>{if(!context){const result=await createSupabaseContext(request,{auth:'user'});if(result.error||!result.data)throw Error('Authentication required');context=result.data}return context}
  return createLiveProfileCheckoutHandler({
    async enabled(){
      if(Deno.env.get('ZENPLAY_LIVE_CHECKOUT_ENABLED')!=='true')return false
      const c=await getContext(),{data,error}=await c.supabaseAdmin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').eq('singleton',true).single()
      if(error)return false
      return liveCheckoutAllowed(Deno.env.get('ZENPLAY_LIVE_CHECKOUT_ENABLED'),data)
    },
    async authenticate(){const c=await getContext(),{data,error}=await c.supabase.auth.getUser();return !error&&data.user?.email&&data.user.email_confirmed_at?{id:data.user.id,email:data.user.email}:null},
    async starEnabled(){
      if(Deno.env.get('ZENPLAY_STAR_LIVE_ENABLED')!=='true')return false
      const c=await getContext(),[controls,offer]=await Promise.all([c.supabaseAdmin.from('profile_star_control').select('*').eq('singleton',true).single(),c.supabaseAdmin.from('commerce_offers').select('*').eq('id',profileStarOffer.id).single()])
      return !controls.error&&!offer.error&&starCheckoutReady(true,Deno.env.get('ZENPLAY_STAR_LIVE_ENABLED'),controls.data,offer.data)
    },
    async reserve(accountId,offerId,termsVersion,quantity=1){const c=await getContext(),{data,error}=await c.supabaseAdmin.rpc(offerId===profileStarOffer.id?'reserve_profile_star_collection_checkout':'reserve_live_profile_checkout',offerId===profileStarOffer.id?{p_account_id:accountId,p_livemode:true,p_terms_version:termsVersion,p_quantity:quantity}:{p_account_id:accountId,p_offer_id:offerId,p_terms_version:termsVersion});if(error)throw error;return data},
    async updatePayment(id,sessionId){const c=await getContext(),{error}=await c.supabaseAdmin.from('support_payments').update({checkout_session_id:sessionId}).eq('id',id).eq('provider_livemode',true);if(error)throw error},
    secret:name=>Deno.env.get(name),stripeFetch:(input,init)=>fetch(input,{...init,redirect:'error',signal:AbortSignal.timeout(10000)}),
  })(request)
})
