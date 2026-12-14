import { createSupabaseContext } from 'npm:@supabase/server@1'
import { createCommerceReadHandler } from './handler.ts'
import { isPaymentTestAccount } from '../_shared/testAccounts.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { starCheckoutReady } from '../_shared/profileStarReadiness.ts'
declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void; env: { get(name: string): string | undefined } }
Deno.serve(request => createCommerceReadHandler({
  mode: 'test',
  async readStarCount(accountId) {
    const {data: context,error}=await createSupabaseContext(request,{auth:'user'});if(error||!context)throw Error('Unavailable')
    const {data,error: readError}=await context.supabaseAdmin.rpc('read_profile_star_count',{p_account_id:accountId,p_livemode:false});if(readError)throw readError;return data
  },
  async readStarOrders(accountId) {
    const {data: context,error}=await createSupabaseContext(request,{auth:'user'});if(error||!context)throw Error('Unavailable')
    const {data,error: readError}=await context.supabaseAdmin.rpc('read_profile_star_confirmed_orders',{p_account_id:accountId,p_livemode:false});if(readError)throw readError;return data??[]
  },
  async readStarConfirmation(accountId,orderId){
    const {data:context,error}=await createSupabaseContext(request,{auth:'user'});if(error||!context)throw Error('Unavailable')
    const {data,error:readError}=await context.supabaseAdmin.rpc('read_profile_star_confirmed_orders',{p_account_id:accountId,p_livemode:false,p_payment_id:orderId});if(readError)throw readError;return data?.[0]??null
  },
  async starCheckoutAvailable() {
    if(Deno.env.get('ZENPLAY_STAR_TEST_ENABLED')!=='true'||Deno.env.get('ZENPLAY_CHECKOUT_MODE')!=='test'||!Deno.env.get(profileStarOffer.priceSecret)||!/^(rk|sk)_test_/.test(Deno.env.get('STRIPE_SECRET_KEY')??''))return false
    const {data: context,error}=await createSupabaseContext(request,{auth:'user'});if(error||!context)return false
    const [control,offer]=await Promise.all([context.supabaseAdmin.from('profile_star_control').select('*').eq('singleton',true).single(),context.supabaseAdmin.from('commerce_offers').select('*').eq('id',profileStarOffer.id).single()])
    return !control.error&&!offer.error&&starCheckoutReady(false,Deno.env.get('ZENPLAY_STAR_TEST_ENABLED'),control.data,offer.data)
  },
  async authenticate() {
    const { data: context, error } = await createSupabaseContext(request, { auth: 'user' })
    if (error || !context) return null
    const { data, error: authError } = await context.supabase.auth.getUser()
    if (authError) return null
    return isPaymentTestAccount(data.user?.id, Deno.env.get('ZENPLAY_CHECKOUT_MODE'), Deno.env.get('ZENPLAY_PAYMENT_TEST_ACCOUNTS')) ? data.user!.id : null
  },
  async readPayments(accountId) {
    const { data: context, error } = await createSupabaseContext(request, { auth: 'user' })
    if (error || !context) throw Error('Unavailable')
    const { data, error: readError } = await context.supabaseAdmin.from('support_payments')
      .select('id, offer_id, amount_minor, currency, status, created_at, checkout_session_id').eq('provider_livemode', false).eq('account_id', accountId).order('created_at', { ascending: false }).limit(50)
    if (readError) throw readError
    return data ?? []
  },
  async readEntitlements(accountId) {
    const { data: context, error } = await createSupabaseContext(request, { auth: 'user' })
    if (error || !context) throw Error('Unavailable')
    const { data, error: readError } = await context.supabaseAdmin.rpc('read_verified_cosmetic_entitlements', { p_account_id: accountId })
    if (readError) throw readError
    return data ?? []
  },
})(request))
