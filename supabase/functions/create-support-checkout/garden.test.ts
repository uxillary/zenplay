import test from 'node:test'
import assert from 'node:assert/strict'
import { createSupportCheckoutHandler } from './handler.ts'
import { gardenBundleOffer as offer, gardenTermsVersion } from '../_shared/supportOffers.ts'
import { paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'
import { hostedGardenTestEnabled } from '../_shared/gardenTest.ts'

const body = { offerId: offer.id, eligibility: { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }, purchaseConsent: { version: gardenTermsVersion, immediateDelivery: true } }
const request = (value: unknown = body) => new Request('http://localhost/checkout', { method: 'POST', body: JSON.stringify(value) })
const fixture = (allowLocalGardenPilot = false, state: 'available' | 'owned' | 'review' = 'available', amount = 400, allowHostedGardenPilot = false) => {
  let reservations = 0, providerCalls = 0
  const handler = createSupportCheckoutHandler({
    authenticate: async () => 'owner', allowLocalGardenPilot, allowHostedGardenPilot,
    reserveCosmeticPayment: async (id, offerId) => { reservations++; assert.equal(id, 'owner'); assert.equal(offerId, offer.id); return state === 'available' ? { state, payment: { id: 'garden-payment', account_id: id, offer_id: offerId, amount_minor: 400, currency: 'GBP', created_at: new Date().toISOString() } } : { state } },
    createPayment: async () => assert.fail('Bundle must use reservation'), updatePayment: async () => {},
    secret: name => ({ ZENPLAY_CHECKOUT_MODE: 'test', STRIPE_SECRET_KEY: 'rk_test_fixture', STRIPE_PRICE_ENGLISH_GARDEN_GBP: 'price_garden', STRIPE_CHECKOUT_SUCCESS_URL: 'http://localhost:5173/support/?checkout=success', STRIPE_CHECKOUT_CANCEL_URL: 'http://localhost:5173/support/?checkout=cancelled' } as Record<string,string>)[name],
    stripeFetch: async (url, init) => {
      providerCalls++
      if (String(url).includes('/prices/')) return Response.json({ type: 'one_time', active: true, livemode: false, currency: 'gbp', unit_amount: amount })
      const form = new URLSearchParams(String(init?.body))
      assert.equal(form.get('success_url'), 'http://localhost:5173/dev/english-garden-purchase/?checkout=success')
      assert.equal(form.get('metadata[zenplay_terms_version]'), gardenTermsVersion)
      assert.equal(form.get('metadata[zenplay_cancellation_waived]'), 'false')
      assert.equal(form.get('line_items[0][quantity]'), '1')
      return Response.json({ id: 'cs_test_garden', url: 'https://checkout.stripe.com/c/pay/cs_test_garden' })
    },
  })
  return { handler, calls: () => ({ reservations, providerCalls }) }
}
test('English Garden fails closed in the hosted/default handler before provider or ledger work', async () => {
  const f = fixture()
  assert.equal((await f.handler(request())).status, 503)
  assert.deepEqual(f.calls(), { reservations: 0, providerCalls: 0 })
  assert.equal((await f.handler(request({ ...body, allowLocalGardenPilot: true }))).status, 400)
})
test('hosted Garden activation needs both the test mode and exact server flag', () => {
  for (const mode of [undefined, 'live', 'TEST', 'test']) for (const flag of [undefined, 'false', 'TRUE', 'true']) {
    assert.equal(hostedGardenTestEnabled(mode, flag), mode === 'test' && flag === 'true')
  }
})
test('explicit hosted test activation uses the same qualified bundle path without the simulator flag', async () => {
  const f = fixture(false, 'available', 400, true)
  assert.equal((await f.handler(request())).status, 200)
  assert.deepEqual(f.calls(), { reservations: 1, providerCalls: 2 })
})
test('local bundle uses one reserved GBP 4 product and its own terms/return', async () => {
  const f = fixture(true)
  assert.equal((await f.handler(request())).status, 200)
  assert.deepEqual(f.calls(), { reservations: 1, providerCalls: 2 })
  for (const purchaseConsent of [undefined, { version: 'meadow', immediateDelivery: true }, { version: gardenTermsVersion, immediateDelivery: false }]) assert.equal((await f.handler(request({ ...body, purchaseConsent }))).status, 400)
  assert.equal((await f.handler(request({ ...body, amountMinor: 1 }))).status, 400)
  for (const state of ['owned', 'review'] as const) assert.equal((await fixture(true, state).handler(request())).status, 409)
  const wrong = fixture(true, 'available', 199)
  assert.equal((await wrong.handler(request())).status, 503)
  assert.equal(wrong.calls().reservations, 0)
})
