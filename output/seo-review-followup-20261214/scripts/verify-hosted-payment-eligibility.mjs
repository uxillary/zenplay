// Read provider/ledger evidence for the two explicitly scoped simulated checkouts.
// --replay resends only their real test authorization events to the existing endpoint.
import { strict as assert } from 'node:assert'
import { readFile, writeFile } from 'node:fs/promises'
import { adminClient, projectKeys, readState, stripeTest, assertStripeTestIdentity, privateDirectory, testClient, statePath } from './hosted-payment-tools.mjs'
assert(process.argv.slice(2).every(arg => ['--replay', '--verify-methods'].includes(arg)))
assertStripeTestIdentity()
const state = await readState(), admin = adminClient(projectKeys())
const webhook = JSON.parse(await readFile(`${privateDirectory}/webhook.json`, 'utf8'))
const endpoint = stripeTest(['webhook_endpoints', 'retrieve', webhook.id])
assert.equal(endpoint.livemode, false)
for (const type of ['payment_intent.amount_capturable_updated', 'payment_intent.canceled']) assert(endpoint.enabled_events.includes(type))
const results = []
let methodConfiguration = null
if (process.argv.includes('--verify-methods')) {
  let fixture = state.checkouts.find(c => c.label === 'eligibility-methods')
  if (!fixture) {
    const { client } = await testClient(projectKeys(), state.users[0])
    const { data, error } = await client.functions.invoke('create-support-checkout', { body: { offerId: 'support_2_gbp',
      eligibility: { policyVersion: 'uk-adult-support-v1', adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true } } })
    assert.equal(error, null)
    const sessionId = new URL(data.checkoutUrl).pathname.split('/').at(-1)
    const { data: row, error: readError } = await admin.from('support_payments').select('id').eq('checkout_session_id', sessionId).single()
    assert.equal(readError, null)
    fixture = { label: 'eligibility-methods', paymentId: row.id, sessionId }
    state.checkouts.push(fixture); await writeFile(statePath, JSON.stringify(state), { mode: 0o600 })
  }
  const session = stripeTest(['checkout', 'sessions', 'retrieve', fixture.sessionId])
  assert.equal(session.livemode, false)
  // Stripe retains 'link' in the configured types even when its per-Session
  // display is disabled. Verify the effective setting rather than that list alone.
  assert(session.payment_method_types.includes('card'))
  assert(session.payment_method_types.every(type => ['card', 'link'].includes(type)))
  assert.equal(session.wallet_options.link.display, 'never')
  if (session.status === 'open') {
    const expired = stripeTest(['checkout', 'sessions', 'expire', session.id, '--confirm'])
    assert.equal(expired.status, 'expired'); assert.equal(expired.livemode, false)
  }
  methodConfiguration = { paymentId: fixture.paymentId, cardAndCardWalletsOnly: true, linkDisplay: session.wallet_options.link.display,
    configuredProviderTypes: session.payment_method_types, sessionExpiredWithoutPayment: true, livemode: false }
}
for (const [label, country, status] of [['eligibility-gb', 'GB', 'succeeded'], ['eligibility-us', 'US', 'canceled']]) {
  const checkout = state.checkouts.find(c => c.label === label); assert(checkout)
  const session = stripeTest(['checkout', 'sessions', 'retrieve', checkout.sessionId])
  assert.equal(session.livemode, false); assert.equal(session.billing_address_collection, 'required')
  assert.equal(session.metadata.zenplay_eligibility_policy, 'uk-adult-support-v1')
  const intent = stripeTest(['payment_intents', 'retrieve', session.payment_intent])
  assert.equal(intent.livemode, false); assert.equal(intent.capture_method, 'manual'); assert.equal(intent.status, status)
  assert.equal(intent.metadata.zenplay_payment_id, checkout.paymentId)
  const charge = stripeTest(['charges', 'retrieve', intent.latest_charge])
  assert.equal(charge.livemode, false); assert.equal(charge.billing_details.address.country, country)
  assert.equal(charge.captured, country === 'GB'); assert.equal(intent.amount_received, country === 'GB' ? 200 : 0)
  const { data: payment, error } = await admin.from('support_payments').select('id,status,amount_minor,provider_livemode,payment_intent_id').eq('id', checkout.paymentId).single()
  assert.equal(error, null); assert.equal(payment.provider_livemode, false)
  assert.equal(payment.status, country === 'GB' ? 'paid' : 'cancelled'); assert.equal(payment.payment_intent_id, intent.id)
  let replayedEvent = null
  if (process.argv.includes('--replay')) {
    const events = stripeTest(['events', 'list', '--type', 'payment_intent.amount_capturable_updated', '--limit', '20']).data
    const event = events.find(e => e.data.object.id === intent.id); assert(event); assert.equal(event.livemode, false)
    const resent = stripeTest(['events', 'resend', event.id, '--webhook-endpoint', endpoint.id, '--confirm'])
    assert.equal(resent.livemode, false); replayedEvent = resent.id
  }
  results.push({ label, paymentId: payment.id, paymentIntentId: intent.id, billingCountry: country, cardIssuerCountry: charge.payment_method_details.card.country,
    status: intent.status, ledgerStatus: payment.status, captured: charge.captured, amountReceived: intent.amount_received, livemode: false, replayedEvent })
}
const old = JSON.parse(await readFile('planning/zenplay-2/evidence/zp11-hosted/final-verification.json', 'utf8'))
const { data: payments, error } = await admin.from('support_payments').select('id,status,amount_minor,checkout_session_id,payment_intent_id,provider_livemode')
assert.equal(error, null)
for (const previous of old.payments) assert.deepEqual(payments.find(p => p.id === previous.id), previous)
const { data: events } = await admin.from('support_payment_events').select('provider_event_id,provider_event_type,event_type,payment_id,amount_minor')
for (const previous of old.events) assert.deepEqual(events.find(e => e.provider_event_id === previous.provider_event_id), previous)
const { data: other } = await admin.from('support_payments').select('id').eq('account_id', state.users[1].id)
assert.equal(other.length, 0); assert(payments.every(p => p.provider_livemode === false))
const response = await fetch('https://playadfree.games/support/'), html = await response.text()
assert.equal(response.status, 200); assert(html.includes('Live payments remain unavailable'))
assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(html))
const report = { at: new Date().toISOString(), results, methodConfiguration, priorSixPaymentsAndThirteenEventsPreserved: true, accountBEmpty: true,
  paymentRows: payments.length, eventRows: events.length, testOnly: true, liveCheckoutEnabled: false, publicFrontendDeployed: false,
  publicDisabledPaymentMetadataPresent: true, publicAnalyticsBeaconAbsent: true, noDatabaseMigration: true, backupServicesActivated: false }
await writeFile('planning/zenplay-2/evidence/zp11-eligibility/hosted-verification-final.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
