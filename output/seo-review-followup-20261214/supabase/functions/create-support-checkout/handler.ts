import { isPaymentOfferId, paymentOffers, profileFrameOffer, legacyProfileFrameOffer, gardenBundleOffer, gardenTermsVersion } from '../_shared/supportOffers.ts'
import { isEligibleSupportPayer, paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'
import { profileTermsVersion, validProfileConsent } from '../_shared/profileTerms.ts'
import { profileStarOffer, starTermsVersion } from '../_shared/profileStars.ts'

export type CheckoutPayment = { id: string; account_id: string; offer_id: string; amount_minor: number; currency: string; created_at?: string; checkout_session_id?: string | null; star_quantity?: number }
export type ProfileReservation = { state: 'available'; payment: CheckoutPayment & { created_at: string } } | { state: 'owned' | 'review' | 'unavailable' }
export type CheckoutDependencies = {
  authenticate(request: Request): Promise<string | null>
  reserveCosmeticPayment?(accountId: string, offerId: string, quantity?: number): Promise<ProfileReservation>
  allowLocalGardenPilot?: boolean
  allowHostedGardenPilot?: boolean
  allowLocalStarPilot?: boolean
  allowHostedStarPilot?: boolean
  createPayment(input: { accountId: string; offerId: string; amountMinor: number }): Promise<CheckoutPayment>
  updatePayment(id: string, patch: { checkout_session_id?: string }): Promise<void>
  secret(name: string): string | undefined
  stripeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>
}

const json = (body: Record<string, unknown>, status: number, origin: string | null) => Response.json(body, {
  status,
  headers: { ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}), Vary: 'Origin' },
})

const allowedOrigins = new Set(['https://playadfree.games', 'http://localhost:5173', 'http://127.0.0.1:5173'])

export const createSupportCheckoutHandler = (deps: CheckoutDependencies) => async (request: Request) => {
  const origin = request.headers.get('Origin')
  if (origin && !allowedOrigins.has(origin)) return json({ error: 'Request not allowed' }, 403, null)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: {
    ...(origin ? { 'Access-Control-Allow-Origin': origin } : {}),
    'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS', Vary: 'Origin',
  } })
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405, origin)

  let accountId: string | null
  try { accountId = await deps.authenticate(request) } catch { return json({ error: 'Authentication required' }, 401, origin) }
  if (!accountId) return json({ error: 'Authentication required' }, 401, origin)

  let body: unknown
  try { body = await request.json() } catch { return json({ error: 'Invalid request' }, 400, origin) }
  if (!body || typeof body !== 'object' || Array.isArray(body)
    || !isPaymentOfferId((body as Record<string, unknown>).offerId)
    || Object.keys(body).length - ((body as Record<string, unknown>).offerId === profileStarOffer.id && Object.hasOwn(body, 'quantity') ? 1 : 0) !== ([profileFrameOffer.id, gardenBundleOffer.id, profileStarOffer.id].some(id => id === (body as Record<string, unknown>).offerId) ? 3 : 2)) {
    return json({ error: 'Choose an available offer' }, 400, origin)
  }
  if (!isEligibleSupportPayer((body as Record<string, unknown>).eligibility)) {
    return json({ error: 'Payments require an authorised payer aged 18 or over who lives in the United Kingdom.' }, 400, origin)
  }
  const offerId = (body as { offerId: keyof typeof paymentOffers }).offerId
  const garden = offerId === gardenBundleOffer.id
  const star = offerId === profileStarOffer.id
  const quantity = star ? ((body as Record<string,unknown>).quantity === undefined ? 1 : (body as Record<string,unknown>).quantity) as number : 1
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 25) return json({ error: 'Choose 1–25 whole stars.' }, 400, origin)
  if (star && !deps.allowLocalStarPilot && !deps.allowHostedStarPilot) return json({ error: 'Profile star purchases are not available.' }, 503, origin)
  if (garden && !deps.allowLocalGardenPilot && !deps.allowHostedGardenPilot) return json({ error: 'This collection is not available.' }, 503, origin)
  if (offerId === legacyProfileFrameOffer.id) return json({ error: 'This earlier test offer is no longer available.' }, 400, origin)
  const offer = paymentOffers[offerId]
  if (offerId === profileFrameOffer.id && !validProfileConsent((body as Record<string,unknown>).purchaseConsent)) return json({ error: 'Read the purchase terms and confirm immediate delivery. Your 14-day refund rights remain.' }, 400, origin)
  if (garden || star) {
    const consent = (body as Record<string,unknown>).purchaseConsent as Record<string,unknown> | undefined
    if (!consent || Array.isArray(consent) || Object.keys(consent).length !== 2 || consent.version !== (star ? starTermsVersion : gardenTermsVersion) || consent.immediateDelivery !== true) return json({ error: 'Confirm the local purchase test terms.' }, 400, origin)
  }
  const stripeSecret = deps.secret('STRIPE_SECRET_KEY')
  const priceId = deps.secret(offer.priceSecret)
  const successUrl = deps.secret('STRIPE_CHECKOUT_SUCCESS_URL')
  const cancelUrl = deps.secret('STRIPE_CHECKOUT_CANCEL_URL')
  if (deps.secret('ZENPLAY_CHECKOUT_MODE') !== 'test' || !stripeSecret || !/^(sk|rk)_test_/.test(stripeSecret) || !priceId || !successUrl || !cancelUrl) {
    return json({ error: 'Checkout is not configured' }, 503, origin)
  }
  try {
    for (const value of [successUrl, cancelUrl]) {
      const url = new URL(value)
      if (!allowedOrigins.has(url.origin) || url.pathname !== '/support/' || url.username || url.password) throw Error('Invalid return')
    }
  } catch { return json({ error: 'Checkout return is not configured' }, 503, origin) }

  try {
    const cosmetic = offerId === profileFrameOffer.id || garden || star
    const returnUrl = (value: string) => star ? value.replace('/support/', '/profile/').replace('checkout=', 'stars_checkout=') : garden ? value.replace('/support/', '/dev/english-garden-purchase/') : cosmetic ? value.replace('/support/', '/profile/') : value
    const headers = { Authorization: `Bearer ${stripeSecret}`, 'Stripe-Version': '2026-11-18.endive' }
    const priceResponse = await deps.stripeFetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(priceId)}`, { headers })
    if (!priceResponse.ok) throw new Error('Stripe price unavailable')
    const price = await priceResponse.json() as { active?: boolean; currency?: string; unit_amount?: number; livemode?: boolean; type?: string }
    if (price.type !== 'one_time' || price.active !== true || price.livemode !== false || price.currency !== offer.currency || price.unit_amount !== offer.amountMinor) {
      return json({ error: 'Offer configuration mismatch' }, 503, origin)
    }
    let payment: CheckoutPayment
    if (cosmetic) {
      const reserved = await deps.reserveCosmeticPayment?.(accountId, offerId, quantity)
      if (!reserved || reserved.state !== 'available') return json({ error: reserved?.state === 'owned' ? 'This item is already in your account.' : reserved?.state === 'review' ? 'An earlier payment needs review. Contact support before paying again.' : 'This item is unavailable.' }, reserved && reserved.state !== 'unavailable' ? 409 : 503, origin)
      payment = reserved.payment
      if (payment.account_id !== accountId || payment.offer_id !== offerId || payment.amount_minor !== offer.amountMinor * quantity || payment.currency !== 'GBP' || (star && (payment.star_quantity ?? 1) !== quantity)) throw Error('Invalid reservation')
      if (payment.checkout_session_id) {
        const response = await deps.stripeFetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(payment.checkout_session_id)}`, { headers })
        if (!response.ok) throw Error('Checkout lookup unavailable')
        const prior = await response.json() as { id?: string; livemode?: boolean; status?: string; payment_status?: string; amount_total?: number; currency?: string; metadata?: Record<string,string>; url?: string }
        if (prior.id !== payment.checkout_session_id || prior.livemode !== false || prior.amount_total !== offer.amountMinor * quantity || prior.currency !== offer.currency || prior.metadata?.zenplay_payment_id !== payment.id || prior.metadata?.zenplay_account_id !== accountId || prior.metadata?.zenplay_offer_id !== offerId) throw Error('Checkout association mismatch')
        if (prior.status !== 'open' || prior.payment_status !== 'unpaid') return json({ error: 'The previous checkout is awaiting account confirmation. Check your account or contact support before paying again.' }, 409, origin)
        const url = new URL(prior.url ?? '')
        if (!prior.id.startsWith('cs_test_') || url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com' || url.username || url.password || url.port) throw Error('Invalid checkout')
        return json({ checkoutUrl: prior.url, resumed: true }, 200, origin)
      }
      // Never reuse a key after Stripe may have pruned its idempotency record.
      const age = Date.now() - Date.parse(payment.created_at ?? '')
      if (!Number.isFinite(age) || age < -60000 || age >= 23 * 60 * 60 * 1000) return json({ error: 'This unfinished checkout needs support review before another payment.' }, 409, origin)
    } else payment = await deps.createPayment({ accountId, offerId, amountMinor: offer.amountMinor })

    const form = new URLSearchParams({
      mode: 'payment',
      billing_address_collection: 'required',
      'wallet_options[link][display]': 'never',
      'payment_intent_data[capture_method]': 'manual',
      integration_identifier: `zenplay_support_${Array.from(payment.id.replaceAll('-', '').padEnd(8, 'a').slice(0, 8), c => String.fromCharCode(97 + c.charCodeAt(0) % 26)).join('')}`,
      'line_items[0][price]': priceId,
      'line_items[0][quantity]': String(quantity),
      success_url: returnUrl(successUrl),
      cancel_url: returnUrl(cancelUrl),
      'metadata[zenplay_payment_id]': payment.id,
      'metadata[zenplay_account_id]': accountId,
      'metadata[zenplay_offer_id]': offerId,
      'payment_intent_data[metadata][zenplay_payment_id]': payment.id,
      'payment_intent_data[metadata][zenplay_account_id]': accountId,
      'payment_intent_data[metadata][zenplay_offer_id]': offerId,
    })
    // Keep this small optional-support flow on cards/card wallets. Some pay-later
    // methods can collect an instalment before final capture, so do not offer them.
    for (const [index, method] of ['affirm', 'afterpay_clearpay', 'klarna', 'cashapp', 'paypal', 'amazon_pay', 'revolut_pay'].entries()) {
      form.set(`excluded_payment_method_types[${index}]`, method)
    }
    // Store declarations and their version, never a birthday, ID document or full address.
    for (const prefix of ['metadata', 'payment_intent_data[metadata]']) {
      if (cosmetic) {
        form.set(`${prefix}[zenplay_terms_version]`, star ? starTermsVersion : garden ? gardenTermsVersion : profileTermsVersion)
        form.set(`${prefix}[zenplay_immediate_delivery]`, 'true')
        form.set(`${prefix}[zenplay_cancellation_waived]`, 'false')
      }
      form.set(`${prefix}[zenplay_eligibility_policy]`, paymentEligibilityVersion)
      form.set(`${prefix}[zenplay_adult_payer]`, 'true')
      form.set(`${prefix}[zenplay_residence_country]`, 'GB')
      form.set(`${prefix}[zenplay_payment_authorised]`, 'true')
      form.set(`${prefix}[zenplay_eligibility_at]`, new Date(payment.created_at ?? Date.now()).toISOString())
    }
    const response = await deps.stripeFetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded', 'Idempotency-Key': payment.id },
      body: form,
    })
    if (!response.ok) throw new Error('Stripe checkout unavailable')
    const session = await response.json() as { id?: string; url?: string }
    const url = new URL(session.url ?? '')
    if (!session.id?.startsWith('cs_test_') || url.protocol !== 'https:' || url.hostname !== 'checkout.stripe.com' || url.username || url.password || url.port) throw new Error('Invalid checkout response')
    await deps.updatePayment(payment.id, { checkout_session_id: session.id })
    return json({ checkoutUrl: session.url }, 200, origin)
  } catch {
    return json({ error: 'Checkout could not be created' }, 502, origin)
  }
}
