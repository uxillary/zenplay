// Read-only by default. A refund is available only through an explicit approved action.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { gardenBundleOffer as offer, gardenTermsVersion } from '../supabase/functions/_shared/supportOffers.ts'
import { projectKeys, readState, adminClient, testClient, assertStripeTestIdentity, stripeTest } from './hosted-payment-tools.mjs'
const action = process.argv[2] ?? 'inspect'
assert(['inspect', 'verify-paid', 'verify-refunded', 'refund-approved'].includes(action))
assertStripeTestIdentity()
const keys = projectKeys(), state = await readState(), admin = adminClient(keys)
assert(state.users.length >= 2)
const account = state.users[0].id
const { data: payments, error } = await admin.from('support_payments').select('id,account_id,offer_id,amount_minor,currency,provider_livemode,status,checkout_session_id,payment_intent_id').eq('account_id', account).eq('offer_id', offer.id).eq('provider_livemode', false).order('created_at', { ascending: false }).limit(10)
assert.equal(error, null)
const payment = payments.find(row => row.status === 'paid') ?? payments[0]
if (action !== 'inspect') assert(payment, 'No English Garden test payment exists; complete the approved hosted test checkout first')
if (payment) {
  assert.equal(payment.amount_minor, 400); assert.equal(payment.currency, 'GBP'); assert.equal(payment.provider_livemode, false)
  assert.equal(payment.account_id, account)
}
let provider = null
if (payment?.checkout_session_id) {
  const session = stripeTest(['checkout', 'sessions', 'retrieve', payment.checkout_session_id])
  assert.equal(session.livemode, false); assert.equal(session.amount_total, 400)
  assert.equal(session.metadata.zenplay_payment_id, payment.id); assert.equal(session.metadata.zenplay_account_id, account)
  assert.equal(session.metadata.zenplay_offer_id, offer.id); assert.equal(session.metadata.zenplay_terms_version, gardenTermsVersion)
  assert.equal(session.metadata.zenplay_cancellation_waived, 'false')
  assert.equal(new URL(session.success_url).pathname, '/dev/english-garden-purchase/')
  if (session.payment_intent) {
    const intent = stripeTest(['payment_intents', 'retrieve', session.payment_intent])
    assert.equal(intent.livemode, false); assert.equal(intent.amount, 400)
    const charge = intent.latest_charge ? stripeTest(['charges', 'retrieve', intent.latest_charge]) : null
    if (charge) assert.equal(charge.livemode, false)
    provider = { status: intent.status, captured: charge?.captured ?? false, billingCountry: charge?.billing_details?.address?.country ?? null, refundedAmount: charge?.amount_refunded ?? 0 }
    if (action === 'verify-paid' || action === 'refund-approved') {
      assert.equal(intent.status, 'succeeded'); assert.equal(charge?.captured, true); assert.equal(provider.billingCountry, 'GB')
    }
    if (action === 'refund-approved' && !charge?.amount_refunded) {
      assert.equal(payment.status, 'paid')
      const refund = stripeTest(['refunds', 'create', '--payment-intent', intent.id, '--amount', '400', '--idempotency', `zenplay-garden-${payment.id}-refund-v1`, '--confirm'])
      assert.equal(refund.charge, charge.id); assert.equal(refund.payment_intent, intent.id)
      assert.equal(refund.currency, 'gbp'); assert.equal(refund.amount, 400)
      provider.refundSubmitted = true
    }
  }
}
const a = await testClient(keys, state.users[0]), b = await testClient(keys, state.users[1])
const own = await a.client.functions.invoke('read-commerce', { body: {} }), other = await b.client.functions.invoke('read-commerce', { body: {} })
assert.equal(own.error, null); assert.equal(other.error, null)
const entitled = own.data.entitlements.some(item => item.productId === offer.productId)
assert(!other.data.entitlements.some(item => item.productId === offer.productId))
assert(!other.data.payments.some(row => payments.some(own => own.id === row.id)))
if (action === 'verify-paid') { assert.equal(payment.status, 'paid'); assert.equal(entitled, true) }
if (action === 'verify-refunded') { assert.equal(payment.status, 'refunded'); assert.equal(entitled, false); assert.equal(provider?.refundedAmount, 400) }
const report = { at: new Date().toISOString(), action, paymentId: payment?.id ?? null, status: payment?.status ?? 'not-purchased', amountMinor: payment?.amount_minor ?? 400, entitled, provider, accountBIsolated: true, liveCheckoutEnabled: false, realMoneyTaken: false }
const output = 'planning/zenplay-2/evidence/english-garden-hosted-20261212/'
await mkdir(output, { recursive: true }); await writeFile(output + `ledger-${action}.json`, JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
