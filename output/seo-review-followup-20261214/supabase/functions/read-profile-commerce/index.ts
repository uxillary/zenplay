import {createSupabaseContext} from 'npm:@supabase/server@1'
import {createCommerceReadHandler} from '../read-commerce/handler.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { starCheckoutReady } from '../_shared/profileStarReadiness.ts'
import { isLiveStripeKey, liveCheckoutAllowed } from '../_shared/liveCommerce.ts'
declare const Deno:{serve(handler:(request:Request)=>Promise<Response>):void;env:{get(name:string):string|undefined}}
Deno.serve(async request=>{
  // OPTIONS/origin checks must run before authentication, so browser preflights
  // never require a user bearer token or lose their CORS response headers.
  let pending:ReturnType<typeof createSupabaseContext>|undefined
  const getContext=async()=>{pending??=createSupabaseContext(request,{auth:'user'});const result=await pending;if(result.error||!result.data)throw Error('Authentication required');return result.data}
  return createCommerceReadHandler({
    mode:'live',
    async readStarCount(accountId){const context=await getContext(),{data,error}=await context.supabaseAdmin.rpc('read_profile_star_count',{p_account_id:accountId,p_livemode:true});if(error)throw error;return data},
    async readStarOrders(accountId){const context=await getContext(),{data,error}=await context.supabaseAdmin.rpc('read_profile_star_confirmed_orders',{p_account_id:accountId,p_livemode:true});if(error)throw error;return data??[]},
    async readStarConfirmation(accountId,orderId){const context=await getContext(),{data,error}=await context.supabaseAdmin.rpc('read_profile_star_confirmed_orders',{p_account_id:accountId,p_livemode:true,p_payment_id:orderId});if(error)throw error;return data?.[0]??null},
    async starCheckoutAvailable(){
      if(Deno.env.get('ZENPLAY_STAR_LIVE_ENABLED')!=='true'||!isLiveStripeKey(Deno.env.get('STRIPE_LIVE_SECRET_KEY'))||!Deno.env.get('STRIPE_LIVE_PRICE_PROFILE_STAR_2_GBP'))return false
      const context=await getContext(),[global,controls,offer]=await Promise.all([context.supabaseAdmin.from('commerce_live_control').select('*').single(),context.supabaseAdmin.from('profile_star_control').select('*').single(),context.supabaseAdmin.from('commerce_offers').select('*').eq('id',profileStarOffer.id).single()])
      return !global.error&&!controls.error&&!offer.error&&liveCheckoutAllowed(Deno.env.get('ZENPLAY_LIVE_CHECKOUT_ENABLED'),global.data)&&starCheckoutReady(true,Deno.env.get('ZENPLAY_STAR_LIVE_ENABLED'),controls.data,offer.data)
    },
    async authenticate(){try{const context=await getContext(),{data,error}=await context.supabase.auth.getUser();return !error&&data.user?.email_confirmed_at?data.user.id:null}catch{return null}},
    async readPayments(accountId){const context=await getContext(),{data,error}=await context.supabaseAdmin.from('support_payments').select('id,offer_id,amount_minor,currency,status,created_at,checkout_session_id,terms_version,provider_livemode').eq('account_id',accountId).eq('provider_livemode',true).order('created_at',{ascending:false}).limit(100);if(error)throw error;return data??[]},
    async readEntitlements(accountId){const context=await getContext(),{data,error}=await context.supabaseAdmin.rpc('read_live_cosmetic_entitlements',{p_account_id:accountId});if(error)throw error;return data??[]},
  })(request)
})
