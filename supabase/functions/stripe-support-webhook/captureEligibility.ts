import { paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'
import { profileStarOffer, starTermsVersion } from '../_shared/profileStars.ts'
import { liveStarTermsVersion } from '../_shared/profileStarTerms.ts'

type Payment = { id: string; account_id: string | null; offer_id: string; amount_minor: number; currency: string }
type Dependencies = { mode?: 'test' | 'live'; captureEnabled?: (payment: Payment) => Promise<boolean>; secret: string | undefined; stripeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> }
type ProviderIntent = {
  id: string; livemode: boolean; status: string; capture_method: string; amount: number; amount_capturable: number; currency: string
  metadata: Record<string, string>; latest_charge: null | { id: string; livemode: boolean; payment_intent: string; payment_method_details?: { type?: string }; billing_details?: { address?: { country?: string | null } } }
}

// Inspect a fresh provider object, not a browser country, card issuer or stale event.
// Separate authorization/capture prevents settling a non-GB billing address.
export const settleEligibleSupportAuthorization = async (deps: Dependencies, payment: Payment, intentId: string) => {
  const live=deps.mode==='live'
  if (!deps.secret || !(live?/^(sk|rk)_live_/:/^(sk|rk)_test_/).test(deps.secret) || !/^pi_[A-Za-z0-9_]+$/.test(intentId)) throw Error('Capture is not configured for this mode')
  const headers = { Authorization: `Bearer ${deps.secret}`, 'Stripe-Version': '2026-11-18.endive' }
  const response = await deps.stripeFetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(intentId)}?expand[]=latest_charge`, { headers })
  if (!response.ok) throw Error('Authorization lookup unavailable')
  const intent = await response.json() as ProviderIntent
  if (intent.id !== intentId || intent.livemode !== live || intent.capture_method !== 'manual'
    || intent.amount !== payment.amount_minor || intent.currency !== payment.currency.toLowerCase()
    || intent.metadata?.zenplay_payment_id !== payment.id || intent.metadata?.zenplay_offer_id !== payment.offer_id
    || !payment.account_id || intent.metadata?.zenplay_account_id !== payment.account_id) throw Error('Authorization association mismatch')
  if (['succeeded', 'canceled'].includes(intent.status)) return 'already_resolved'
  if (intent.status !== 'requires_capture' || intent.amount_capturable !== payment.amount_minor) throw Error('Authorization requires reconciliation')
  const charge = intent.latest_charge
  if (!charge || typeof charge !== 'object' || charge.livemode !== live || charge.payment_intent !== intent.id) throw Error('Billing details unavailable')
  const starConsent = payment.offer_id !== profileStarOffer.id || (intent.metadata.zenplay_terms_version === (live ? liveStarTermsVersion : starTermsVersion) && intent.metadata.zenplay_immediate_delivery === 'true' && intent.metadata.zenplay_cancellation_waived === 'false')
  const captureAllowed = deps.captureEnabled ? await deps.captureEnabled(payment) : !live
  const approved = captureAllowed && starConsent && intent.metadata.zenplay_eligibility_policy === paymentEligibilityVersion
    && intent.metadata.zenplay_adult_payer === 'true' && intent.metadata.zenplay_residence_country === 'GB'
    && intent.metadata.zenplay_payment_authorised === 'true' && charge.billing_details?.address?.country === 'GB'
    && charge.payment_method_details?.type === 'card'
  const operation = approved ? 'capture' : 'cancel'
  const result = await deps.stripeFetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(intentId)}/${operation}`, {
    method: 'POST', headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': `zenplay-eligibility-${live?'live-':''}${intent.id}-${operation}-v1` },
    body: approved ? new URLSearchParams({ amount_to_capture: String(payment.amount_minor) }) : new URLSearchParams(),
  })
  if (!result.ok) throw Error('Authorization settlement unavailable')
  const settled = await result.json() as { id?: string; livemode?: boolean; status?: string; amount_received?: number }
  if (settled.id !== intentId || settled.livemode !== live || settled.status !== (approved ? 'succeeded' : 'canceled')
    || (approved && settled.amount_received !== payment.amount_minor)) throw Error('Authorization settlement needs reconciliation')
  return approved ? 'captured' : 'cancelled'
}
