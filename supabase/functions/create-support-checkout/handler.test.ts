import assert from 'node:assert/strict'
import test from 'node:test'
import { createSupportCheckoutHandler } from './handler.ts'
import { paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'
import { profileFrameOffer } from '../_shared/supportOffers.ts'
import { profileTermsVersion } from '../_shared/profileTerms.ts'
const eligibility = { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }

test('profile cosmetic is qualified server-side, cannot be bought twice once owned, and returns to Profile', async () => {
  for (const availability of ['available', 'owned', 'unavailable', undefined] as const) {
    let writes = 0
    const handler = createSupportCheckoutHandler({ authenticate: async () => 'owner',
      reserveCosmeticPayment: availability ? async () => availability === 'available' ? { state: 'available', payment: {id:'p',account_id:'owner',offer_id:profileFrameOffer.id,amount_minor:200,currency:'GBP',created_at:new Date().toISOString()} } : { state: availability } : undefined,
      createPayment: async input => { writes++; return { id: 'p', account_id: input.accountId, offer_id: input.offerId, amount_minor: input.amountMinor, currency: 'GBP' } },
      updatePayment: async () => {},
      secret: name => ({ ZENPLAY_CHECKOUT_MODE: 'test', STRIPE_SECRET_KEY: 'rk_test_fixture', STRIPE_PRICE_PROFILE_MEADOW_2_GBP: 'price_frame', STRIPE_CHECKOUT_SUCCESS_URL: 'http://localhost:5173/support/?checkout=success&session_id={CHECKOUT_SESSION_ID}', STRIPE_CHECKOUT_CANCEL_URL: 'http://localhost:5173/support/?checkout=cancelled' } as Record<string,string>)[name],
      stripeFetch: async (url, init) => {
        if (String(url).includes('/prices/')) return Response.json({ type: 'one_time', active: true, livemode: false, currency: 'gbp', unit_amount: 200 })
        const form = new URLSearchParams(String(init?.body))
        assert.equal(form.get('success_url'), 'http://localhost:5173/profile/?checkout=success&session_id={CHECKOUT_SESSION_ID}')
        assert.equal(form.get('cancel_url'), 'http://localhost:5173/profile/?checkout=cancelled')
        assert.equal(form.get('metadata[zenplay_offer_id]'), profileFrameOffer.id)
        return Response.json({ id: 'cs_test_frame', url: 'https://checkout.stripe.com/c/pay/cs_test_frame' })
      },
    })
    assert.equal((await handler(request({ offerId: profileFrameOffer.id }))).status, availability === 'available' ? 200 : availability === 'owned' ? 409 : 503)
    assert.equal(writes, 0, 'cosmetic row is supplied by the atomic reservation')
    assert.equal((await handler(request({ offerId: profileFrameOffer.id, amount: 1 }))).status, 400)
  }
})

const request = (body: unknown, init: RequestInit = {}) => new Request('https://project.supabase.co/functions/v1/create-support-checkout', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body && typeof body === 'object' ? { eligibility, ...((body as {offerId?:string}).offerId === profileFrameOffer.id ? {purchaseConsent:{version:profileTermsVersion,immediateDelivery:true}}:{}), ...body } : body), ...init,
})

test('checkout requires a verified account', async () => {
  const handler = createSupportCheckoutHandler({
    authenticate: async () => null,
    createPayment: async () => assert.fail('must not create payment'),
    updatePayment: async () => {}, secret: () => 'configured', stripeFetch: async () => assert.fail('must not call Stripe'),
  })
  assert.equal((await handler(request({ offerId: 'support_2_gbp' }))).status, 401)
})

test('missing, false, foreign, outdated or forged eligibility is rejected before ledger or provider work', async () => {
  const handler = createSupportCheckoutHandler({ authenticate: async () => 'owner',
    createPayment: async () => assert.fail('ineligible request must not create a ledger row'),
    updatePayment: async () => {}, secret: () => 'configured', stripeFetch: async () => assert.fail('ineligible request must not call Stripe'),
  })
  for (const value of [undefined, null, {}, { ...eligibility, adultPayer: false }, { ...eligibility, adultPayer: 'true' },
    { ...eligibility, paymentAuthorised: false }, { ...eligibility, residenceCountry: 'US' }, { ...eligibility, residenceCountry: 'IM' },
    { ...eligibility, policyVersion: 'older' }, { ...eligibility, dateOfBirth: '2000-01-01' }]) {
    assert.equal((await handler(request({ offerId: 'support_2_gbp', eligibility: value }))).status, 400)
  }
})

test('only a canonical offer identifier is accepted; client amounts and currencies are rejected', async () => {
  const handler = createSupportCheckoutHandler({
    authenticate: async () => 'authenticated-account',
    createPayment: async () => assert.fail('must not create payment'),
    updatePayment: async () => {}, secret: () => 'configured', stripeFetch: async () => assert.fail('must not call Stripe'),
  })
  assert.equal((await handler(request({ offerId: 'support_2_gbp', amount: 1, currency: 'USD' }))).status, 400)
  assert.equal((await handler(request({ amount: 200, currency: 'GBP' }))).status, 400)
  assert.equal((await handler(request({ offerId: 'price_123' }))).status, 400)
})

test('checkout stays disabled until server-side Stripe configuration exists', async () => {
  const handler = createSupportCheckoutHandler({
    authenticate: async () => 'authenticated-account',
    createPayment: async () => assert.fail('must not create payment before config'),
    updatePayment: async () => {}, secret: () => undefined, stripeFetch: async () => assert.fail('must not call Stripe'),
  })
  const response = await handler(request({ offerId: 'support_2_gbp' }))
  assert.equal(response.status, 503)
})

test('live Stripe API keys are rejected by this test-only foundation', async () => {
  const handler = createSupportCheckoutHandler({
    authenticate: async () => 'authenticated-account',
    createPayment: async () => assert.fail('must not create payment'),
    updatePayment: async () => {}, secret: (name) => name === 'STRIPE_SECRET_KEY' ? 'sk_live_never-use' : 'configured',
    stripeFetch: async () => assert.fail('must not call Stripe'),
  })
  assert.equal((await handler(request({ offerId: 'support_2_gbp' }))).status, 503)
})

test('server maps the offer, account and configured Stripe Price to hosted Checkout', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const handler = createSupportCheckoutHandler({
    authenticate: async () => 'verified-account',
    createPayment: async (input) => {
      assert.deepEqual(input, { accountId: 'verified-account', offerId: 'support_5_gbp', amountMinor: 500 })
      return { id: 'payment-id', account_id: 'verified-account', offer_id: input.offerId, amount_minor: 500, currency: 'GBP' }
    },
    updatePayment: async (id, patch) => { assert.equal(id, 'payment-id'); assert.deepEqual(patch, { checkout_session_id: 'cs_test_id' }) },
    secret: (name) => ({
      ZENPLAY_CHECKOUT_MODE: 'test', STRIPE_SECRET_KEY: 'sk_test_server_only', STRIPE_PRICE_SUPPORT_5_GBP: 'price_server_configured',
      STRIPE_CHECKOUT_SUCCESS_URL: 'https://playadfree.games/support/?checkout=success&session_id={CHECKOUT_SESSION_ID}',
      STRIPE_CHECKOUT_CANCEL_URL: 'https://playadfree.games/support/?checkout=cancelled',
    } as Record<string, string>)[name],
    stripeFetch: async (input, init) => {
      calls.push({ url: String(input), init })
      return calls.length === 1
        ? Response.json({ type: 'one_time', active: true, livemode: false, currency: 'gbp', unit_amount: 500 })
        : Response.json({ id: 'cs_test_id', url: 'https://checkout.stripe.com/c/pay/cs_test_id' })
    },
  })
  const response = await handler(request({ offerId: 'support_5_gbp' }))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { checkoutUrl: 'https://checkout.stripe.com/c/pay/cs_test_id' })
  assert.equal(calls.length, 2)
  const form = new URLSearchParams(String(calls[1].init?.body))
  assert.equal(form.get('line_items[0][price]'), 'price_server_configured')
  assert.equal(form.get('metadata[zenplay_account_id]'), 'verified-account')
  assert.equal(form.get('metadata[zenplay_offer_id]'), 'support_5_gbp')
  assert.equal(form.get('billing_address_collection'), 'required')
  assert.equal(form.get('payment_intent_data[capture_method]'), 'manual')
  assert.equal(form.get('payment_intent_data[metadata][zenplay_eligibility_policy]'), paymentEligibilityVersion)
  assert.equal(form.get('metadata[zenplay_residence_country]'), 'GB')
  assert.equal(form.has('payment_method_types[0]'), false)
  assert.equal(form.get('excluded_payment_method_types[2]'), 'klarna')
  assert.equal(form.get('wallet_options[link][display]'), 'never')
  assert.equal(calls[1].init?.headers instanceof Object, true)
})

test('unsafe configuration, recurring prices and insecure redirects fail closed', async () => {
  const cases = ['recurring', 'amount', 'live-price', 'http-checkout', 'offsite-return', 'live-key', 'disabled']
  for (const scenario of cases) {
    let calls = 0, writes = 0
    const handler = createSupportCheckoutHandler({ authenticate: async () => 'a',
      createPayment: async () => { writes++; return {id:'p',account_id:'a',offer_id:'support_2_gbp',amount_minor:200,currency:'GBP'} }, updatePayment:async()=>{},
      secret: name => ({ZENPLAY_CHECKOUT_MODE:scenario==='disabled'?'off':'test',STRIPE_SECRET_KEY:scenario==='live-key'?'rk_live_rejected':'rk_test_fixture',STRIPE_PRICE_SUPPORT_2_GBP:'price_fixture',STRIPE_CHECKOUT_SUCCESS_URL:scenario==='offsite-return'?'https://evil.test/support/':'http://localhost:5173/support/?checkout=success',STRIPE_CHECKOUT_CANCEL_URL:'http://localhost:5173/support/?checkout=cancelled'} as Record<string,string>)[name],
      stripeFetch: async () => {calls++;return calls===1 ? Response.json({type:scenario==='recurring'?'recurring':'one_time',active:true,livemode:scenario==='live-price',currency:'gbp',unit_amount:scenario==='amount'?1:200}) : Response.json({id:'cs_test_fixture',url:'http://checkout.stripe.com/unsafe'})},
    })
    const response = await handler(request({offerId:'support_2_gbp'}))
    assert.equal(response.status, scenario==='http-checkout'?502:503, scenario)
    assert.equal(writes, scenario==='http-checkout'?1:0, scenario)
  }
})
