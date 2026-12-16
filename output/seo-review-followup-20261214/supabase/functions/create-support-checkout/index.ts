import { createSupabaseContext } from 'npm:@supabase/server@1'
import { createSupportCheckoutHandler } from './handler.ts'
import { isPaymentTestAccount } from '../_shared/testAccounts.ts'
import { gardenBundleOffer } from '../_shared/supportOffers.ts'
import { hostedGardenTestEnabled } from '../_shared/gardenTest.ts'
import { profileStarOffer, starTermsVersion } from '../_shared/profileStars.ts'
import { starCheckoutReady } from '../_shared/profileStarReadiness.ts'

declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void; env: { get(name: string): string | undefined } }

const serve = async (request: Request) => {
  const origin = request.headers.get('Origin')
  const allowedOrigins = new Set(['https://playadfree.games', 'http://localhost:5173', 'http://127.0.0.1:5173'])
  if (origin && !allowedOrigins.has(origin)) return Response.json({ error: 'Request not allowed' }, { status: 403 })
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
    ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
  } })
  if (request.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405 })

  const { data: context, error } = await createSupabaseContext(request, { auth: 'user' })
  if (error || !context) return Response.json({ error: 'Authentication required' }, { status: 401 })
  const admin = context.supabaseAdmin
  const starEnabled = async () => {
    if (Deno.env.get('ZENPLAY_STAR_TEST_ENABLED') !== 'true') return false
    const [{ data: control, error: controlError }, { data: offer, error: offerError }] = await Promise.all([
      admin.from('profile_star_control').select('*').eq('singleton',true).single(),
      admin.from('commerce_offers').select('*').eq('id',profileStarOffer.id).single(),
    ])
    return !controlError && !offerError && starCheckoutReady(false, Deno.env.get('ZENPLAY_STAR_TEST_ENABLED'), control, offer)
  }
  const handler = createSupportCheckoutHandler({
    allowHostedStarPilot: await starEnabled(),
    allowHostedGardenPilot: hostedGardenTestEnabled(Deno.env.get('ZENPLAY_CHECKOUT_MODE'), Deno.env.get('ZENPLAY_GARDEN_TEST_ENABLED')),
    async authenticate() {
      const { data, error: userError } = await context.supabase.auth.getUser()
      if (userError) return null
      return isPaymentTestAccount(data.user?.id, Deno.env.get('ZENPLAY_CHECKOUT_MODE'), Deno.env.get('ZENPLAY_PAYMENT_TEST_ACCOUNTS')) ? data.user!.id : null
    },
    async createPayment(input) {
      const { data, error: insertError } = await admin.from('support_payments').insert({
        account_id: input.accountId,
        offer_id: input.offerId,
        amount_minor: input.amountMinor,
        currency: 'GBP',
        provider: 'stripe',
        provider_livemode: false,
        status: 'initiated',
      }).select('id, account_id, offer_id, amount_minor, currency').single()
      if (insertError || !data) throw new Error('Payment intent could not be created')
      return data
    },
    async reserveCosmeticPayment(accountId, offerId, quantity = 1) {
      const { data, error } = offerId === profileStarOffer.id
        ? await admin.rpc('reserve_profile_star_collection_checkout', { p_account_id: accountId, p_livemode: false, p_terms_version: starTermsVersion, p_quantity: quantity })
        : offerId === gardenBundleOffer.id
        ? await admin.rpc('reserve_test_collection_checkout', { p_account_id: accountId, p_offer_id: offerId })
        : await admin.rpc('reserve_test_profile_checkout', { p_account_id: accountId })
      if (error) throw error
      return data
    },
    async updatePayment(id, patch) {
      const { error: updateError } = await admin.from('support_payments').update(patch).eq('id', id)
      if (updateError) throw new Error('Payment intent could not be updated')
    },
    secret: (name) => Deno.env.get(name),
    stripeFetch: (input, init) => fetch(input, { ...init, redirect: 'error', signal: AbortSignal.timeout(10000) }),
  })
  return handler(request)
}

Deno.serve(serve)
