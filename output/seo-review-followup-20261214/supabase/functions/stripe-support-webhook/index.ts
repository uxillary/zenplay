import { createSupabaseContext } from 'npm:@supabase/server@1'
import { createStripeSupportWebhookHandler } from './handler.ts'
import { settleEligibleSupportAuthorization } from './captureEligibility.ts'
import { profileStarOffer } from '../_shared/profileStars.ts'
import { starCheckoutReady } from '../_shared/profileStarReadiness.ts'

declare const Deno: { serve(handler: (request: Request) => Response | Promise<Response>): void; env: { get(name: string): string | undefined } }

Deno.serve(async (request) => {
  const { data: context, error } = await createSupabaseContext(request, { auth: 'none' })
  if (error || !context) return Response.json({ error: 'Webhook is not configured' }, { status: 503 })
  const admin = context.supabaseAdmin
  const handler = createStripeSupportWebhookHandler({
    secret: Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET'),
    authorizePayment: (payment, intentId) => settleEligibleSupportAuthorization({
      async captureEnabled(record) {
        if(record.offer_id!==profileStarOffer.id)return true
        if(Deno.env.get('ZENPLAY_STAR_TEST_ENABLED')!=='true')return false
        const [control,offer]=await Promise.all([admin.from('profile_star_control').select('*').single(),admin.from('commerce_offers').select('*').eq('id',profileStarOffer.id).single()])
        return !control.error&&!offer.error&&starCheckoutReady(false,Deno.env.get('ZENPLAY_STAR_TEST_ENABLED'),control.data,offer.data)
      },
      secret: Deno.env.get('STRIPE_SECRET_KEY'),
      stripeFetch: (input, init) => fetch(input, { ...init, redirect: 'error', signal: AbortSignal.timeout(10000) }),
    }, payment, intentId),
    async lookupPayment(query) {
      let select = admin.from('support_payments').select('id, account_id, offer_id, amount_minor, currency, payment_intent_id, account_unlinked_at,profile_star_order_contracts(quantity)').eq('provider_livemode', false)
      select = query.id ? select.eq('id', query.id) : select.eq('payment_intent_id', query.paymentIntentId!)
      const { data, error: lookupError } = await select.maybeSingle()
      if (lookupError) throw lookupError
      return data ? { ...data, star_quantity: data.profile_star_order_contracts?.quantity } : null
    },
    async recordEvent(event) {
      const { error: rpcError } = await admin.rpc('record_verified_support_payment_event', {
        p_provider_event_id: event.providerEventId,
        p_provider_event_type: event.providerEventType,
        p_provider_object_id: event.providerObjectId,
        p_payment_id: event.paymentId,
        p_account_id: event.accountId,
        p_event_type: event.eventType,
        p_amount_minor: event.amountMinor,
        p_currency: event.currency,
        p_occurred_at: event.occurredAt,
        p_payment_intent_id: event.paymentIntentId,
      })
      if (rpcError) throw rpcError
    },
  })
  return handler(request)
})
