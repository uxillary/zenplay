import assert from 'node:assert/strict'
import test from 'node:test'
import { settleEligibleSupportAuthorization } from './captureEligibility.ts'
import { paymentEligibilityVersion } from '../_shared/paymentEligibility.ts'

const payment = { id: 'payment', account_id: 'owner', offer_id: 'support_2_gbp', amount_minor: 200, currency: 'GBP' }
const intent = () => ({ id: 'pi_test', livemode: false, status: 'requires_capture', capture_method: 'manual', amount: 200, amount_capturable: 200, currency: 'gbp',
  metadata: { zenplay_payment_id: 'payment', zenplay_account_id: 'owner', zenplay_offer_id: 'support_2_gbp', zenplay_eligibility_policy: paymentEligibilityVersion, zenplay_adult_payer: 'true', zenplay_residence_country: 'GB', zenplay_payment_authorised: 'true' },
  latest_charge: { id: 'ch_test', livemode: false, payment_intent: 'pi_test', payment_method_details: { type: 'card' }, billing_details: { address: { country: 'GB' } } },
})

test('only a fresh GB billing address with current declarations is captured; retries use a stable key', async () => {
  const calls: Array<{ url: string; init?: RequestInit }> = []
  const deps = { secret: 'rk_test_fixture', stripeFetch: async (url: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(url), init })
    return init?.method === 'POST' ? Response.json({ id: 'pi_test', livemode: false, status: 'succeeded', amount_received: 200 }) : Response.json(intent())
  } }
  for (let n = 0; n < 2; n++) assert.equal(await settleEligibleSupportAuthorization(deps, payment, 'pi_test'), 'captured')
  assert.equal(calls.filter(c => c.url.endsWith('/capture')).length, 2)
  assert.equal(new Headers(calls[1].init?.headers).get('Idempotency-Key'), new Headers(calls[3].init?.headers).get('Idempotency-Key'))
  assert.equal(new URLSearchParams(String(calls[1].init?.body)).get('amount_to_capture'), '200')
})

test('foreign, missing or Crown dependency billing countries release the authorization without capture', async () => {
  for (const country of ['US', '', 'JE', 'GG', 'IM']) {
    const obj = intent(); obj.latest_charge.billing_details.address.country = country
    const operations: string[] = []
    const result = await settleEligibleSupportAuthorization({ secret: 'rk_test_fixture', stripeFetch: async (url, init) => {
      if (init?.method !== 'POST') return Response.json(obj)
      operations.push(String(url)); return Response.json({ id: 'pi_test', livemode: false, status: 'canceled' })
    } }, payment, 'pi_test')
    assert.equal(result, 'cancelled', country); assert.deepEqual(operations, ['https://api.stripe.com/v1/payment_intents/pi_test/cancel'])
  }
})

test('absent or outdated payer declarations cannot authorize capture', async () => {
  for (const key of ['zenplay_eligibility_policy', 'zenplay_adult_payer', 'zenplay_residence_country', 'zenplay_payment_authorised'] as const) {
    const obj = intent(); obj.metadata[key] = 'invalid'
    await settleEligibleSupportAuthorization({ secret: 'rk_test_fixture', stripeFetch: async (url, init) => {
      if (init?.method !== 'POST') return Response.json(obj)
      assert.ok(String(url).endsWith('/cancel')); return Response.json({ id: 'pi_test', livemode: false, status: 'canceled' })
    } }, payment, 'pi_test')
  }
})

test('live credentials, mode, wrong amount/owner and unresolved provider associations never settle', async () => {
  for (const scenario of ['live-key', 'live-intent', 'amount', 'owner', 'intent', 'charge', 'partial', 'processing', 'automatic', 'missing-charge']) {
    const obj = intent()
    if (scenario === 'live-intent') obj.livemode = true
    if (scenario === 'amount') obj.amount = 100
    if (scenario === 'owner') obj.metadata.zenplay_account_id = 'another-owner'
    if (scenario === 'intent') obj.id = 'pi_another'
    if (scenario === 'charge') obj.latest_charge.payment_intent = 'pi_another'
    if (scenario === 'partial') obj.amount_capturable = 100
    if (scenario === 'processing') obj.status = 'processing'
    if (scenario === 'automatic') obj.capture_method = 'automatic'
    const response = scenario === 'missing-charge' ? { ...obj, latest_charge: null } : obj
    await assert.rejects(settleEligibleSupportAuthorization({ secret: scenario === 'live-key' ? 'rk_live_rejected' : 'rk_test_fixture', stripeFetch: async (_url, init) => {
      assert.notEqual(init?.method, 'POST', scenario); return Response.json(response)
    } }, payment, 'pi_test'), undefined, scenario)
  }
})

test('already settled intents are acknowledged without a second capture or cancellation', async () => {
  for (const status of ['succeeded', 'canceled']) {
    const obj = intent(); obj.status = status
    const result = await settleEligibleSupportAuthorization({ secret: 'rk_test_fixture', stripeFetch: async (_url, init) => {
      assert.notEqual(init?.method, 'POST'); return Response.json(obj)
    } }, payment, 'pi_test')
    assert.equal(result, 'already_resolved')
  }
})

test('a non-card authorization is cancelled even with a GB billing address', async () => {
  const obj = intent(); obj.latest_charge.payment_method_details.type = 'klarna'
  assert.equal(await settleEligibleSupportAuthorization({ secret: 'rk_test_fixture', stripeFetch: async (url, init) => {
    if (init?.method !== 'POST') return Response.json(obj)
    assert.ok(String(url).endsWith('/cancel')); return Response.json({ id: 'pi_test', livemode: false, status: 'canceled' })
  } }, payment, 'pi_test'), 'cancelled')
})

test('provider failures remain retryable rather than reporting an unsubmitted capture as success', async () => {
  await assert.rejects(settleEligibleSupportAuthorization({ secret: 'rk_test_fixture', stripeFetch: async (_url, init) => init?.method === 'POST' ? Response.json({}, { status: 503 }) : Response.json(intent()) }, payment, 'pi_test'))
})
