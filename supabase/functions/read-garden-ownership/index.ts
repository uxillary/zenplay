import { createSupabaseContext } from 'npm:@supabase/server@1'
import { createGardenOwnershipHandler } from './handler.ts'
import { createGardenReceiptSigner } from '../_shared/gardenReceiptSigner.ts'
import { isPaymentTestAccount } from '../_shared/testAccounts.ts'
declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void; env: { get(name: string): string | undefined } }
Deno.serve(request => createGardenOwnershipHandler({
  signReceipt: createGardenReceiptSigner(Deno.env.get('ZENPLAY_CHECKOUT_MODE'), Deno.env.get('ZENPLAY_GARDEN_RECEIPT_KEY_ID'), Deno.env.get('ZENPLAY_GARDEN_RECEIPT_PRIVATE_JWK')),
  async authenticate() {
    const { data: context, error } = await createSupabaseContext(request, { auth: 'user' })
    if (error || !context) return null
    const { data, error: authError } = await context.supabase.auth.getUser()
    return !authError && isPaymentTestAccount(data.user?.id, Deno.env.get('ZENPLAY_CHECKOUT_MODE'), Deno.env.get('ZENPLAY_PAYMENT_TEST_ACCOUNTS')) ? data.user!.id : null
  },
  async readEntitlements(accountId) {
    const { data: context, error } = await createSupabaseContext(request, { auth: 'user' })
    if (error || !context) throw Error('Unavailable')
    const { data, error: readError } = await context.supabaseAdmin.rpc('read_verified_cosmetic_entitlements', { p_account_id: accountId })
    if (readError) throw readError
    return data ?? []
  },
})(request))
