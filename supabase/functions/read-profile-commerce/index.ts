import {createSupabaseContext} from 'npm:@supabase/server@1'
import {createCommerceReadHandler} from '../read-commerce/handler.ts'
declare const Deno:{serve(handler:(request:Request)=>Promise<Response>):void}
Deno.serve(async request=>{
  // OPTIONS/origin checks must run before authentication, so browser preflights
  // never require a user bearer token or lose their CORS response headers.
  let pending:ReturnType<typeof createSupabaseContext>|undefined
  const getContext=async()=>{pending??=createSupabaseContext(request,{auth:'user'});const result=await pending;if(result.error||!result.data)throw Error('Authentication required');return result.data}
  return createCommerceReadHandler({
    mode:'live',
    async authenticate(){try{const context=await getContext(),{data,error}=await context.supabase.auth.getUser();return !error&&data.user?.email_confirmed_at?data.user.id:null}catch{return null}},
    async readPayments(accountId){const context=await getContext(),{data,error}=await context.supabaseAdmin.from('support_payments').select('id,offer_id,amount_minor,currency,status,created_at,checkout_session_id,terms_version,provider_livemode').eq('account_id',accountId).eq('provider_livemode',true).order('created_at',{ascending:false}).limit(100);if(error)throw error;return data??[]},
    async readEntitlements(accountId){const context=await getContext(),{data,error}=await context.supabaseAdmin.rpc('read_live_cosmetic_entitlements',{p_account_id:accountId});if(error)throw error;return data??[]},
  })(request)
})
