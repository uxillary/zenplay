import test from 'node:test'
import assert from 'node:assert/strict'
import { profileStarOffer, starTermsVersion, verifiedStarCount } from './profileStars.ts'
import { createSupportCheckoutHandler, type CheckoutDependencies } from '../create-support-checkout/handler.ts'
import { createCommerceReadHandler } from '../read-commerce/handler.ts'
import { paymentEligibilityVersion } from './paymentEligibility.ts'

const payment = { id: 'one', account_id: 'owner', offer_id: profileStarOffer.id, amount_minor: 200, currency: 'GBP', status: 'paid', provider_livemode: false }
test('one £2 paid test payment grants one star, including repeat purchases beyond history pagination', () => {
  assert.equal(verifiedStarCount([payment, payment, { ...payment, id: 'two' }], 'owner'), 2)
  assert.equal(verifiedStarCount(Array.from({ length: 75 }, (_, i) => ({ ...payment, id: String(i) })), 'owner'), 75)
  assert.equal(verifiedStarCount([payment], 'other'), 0)
})
test('refund/dispute/failed/unpaid/live/wrong-price records cannot grant stars; unrelated purchases stay separate', () => {
  for (const status of ['initiated', 'failed', 'cancelled', 'refunded', 'partially_refunded', 'disputed', 'dispute_lost']) assert.equal(verifiedStarCount([{ ...payment, status }], 'owner'), 0)
  for (const patch of [{ amount_minor: 199 }, { currency: 'USD' }, { provider_livemode: true }, { provider_livemode: undefined }, { offer_id: 'profile_meadow_2_gbp' }]) assert.equal(verifiedStarCount([{ ...payment, ...patch }], 'owner'), 0)
  assert.equal(verifiedStarCount([payment, { ...payment, status: 'refunded' }], 'owner'), 0)
})
const eligibility = { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }
const body = { offerId: profileStarOffer.id, eligibility, purchaseConsent: { version: starTermsVersion, immediateDelivery: true } }
const request = (value: object) => new Request('http://localhost/fixture', { method: 'POST', body: JSON.stringify(value) })
const deps: CheckoutDependencies = { authenticate: async () => 'owner', createPayment: async () => { throw Error('Must not create') }, updatePayment: async () => {}, secret: () => undefined, stripeFetch: async () => { throw Error('Must not contact provider') } }
test('hosted checkout rejects the new star offer by default, and local pilot requires exact consent', async () => {
  assert.equal((await createSupportCheckoutHandler(deps)(request(body))).status, 503)
  assert.equal((await createSupportCheckoutHandler({ ...deps, allowLocalStarPilot: true })(request({ ...body, purchaseConsent: { version: 'forged', immediateDelivery: true } }))).status, 400)
  assert.equal((await createSupportCheckoutHandler({ ...deps, allowLocalStarPilot: true })(request({ ...body, quantity: 999 }))).status, 400)
})
test('star restoration is account-scoped, rejects browser selectors and invalid quantities', async () => {
  let readAccount = ''
  const read = createCommerceReadHandler({ authenticate: async () => 'owner', readPayments: async () => [], readEntitlements: async () => [], readStarCount: async id => { readAccount = id; return 7 } })
  assert.equal((await (await read(request({}))).json()).starCount, 7)
  assert.equal(readAccount, 'owner')
  assert.equal((await read(request({ starCount: 999 }))).status, 400)
  const invalid = createCommerceReadHandler({ authenticate: async () => 'owner', readPayments: async () => [], readEntitlements: async () => [], readStarCount: async () => -1 })
  assert.equal((await invalid(request({}))).status, 503)
})
