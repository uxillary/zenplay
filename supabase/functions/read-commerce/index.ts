import { createSupabaseContext } from 'npm:@supabase/server@1'
import { createCommerceReadHandler } from './handler.ts'
import { isPaymentTestAccount } from '../_shared/testAccounts.ts'
declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void; env: { get(name: string): string | undefined } }
Deno.serve(request => createCommerceReadHandler({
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
