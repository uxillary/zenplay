// Finish the already-refunded approved pilot without creating a second payment.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { gardenBundleOffer as offer, gardenTermsVersion } from '../supabase/functions/_shared/supportOffers.ts'
import { projectKeys, readState, privateDirectory, adminClient, testClient, stripeTest, assertStripeTestIdentity } from './hosted-payment-tools.mjs'
assertStripeTestIdentity(); assert.equal(offer.amountMinor, 400)
const keys = projectKeys(), state = await readState(), pilot = state.gardenGbp4Pilot, admin = adminClient(keys)
assert(pilot?.paymentId)
const a = await testClient(keys, state.users[0]), b = await testClient(keys, state.users[1])
const baseline = JSON.parse(await readFile(`${privateDirectory}/garden-gbp4-baseline.json`, 'utf8'))
const all = async table => { const { data, error } = await admin.from(table).select('*').order('id'); if (error) throw Error('Hosted financial read failed'); return data }
const commerce = async client => { const { data, error } = await client.functions.invoke('read-commerce', { body: {} }); if (error) throw Error('Hosted ownership read failed'); return data }
const session = stripeTest(['checkout', 'sessions', 'retrieve', pilot.sessionId])
assert.equal(session.livemode, false); assert.equal(session.amount_total, 400); assert.equal(session.metadata.zenplay_terms_version, gardenTermsVersion)
const intent = stripeTest(['payment_intents', 'retrieve', session.payment_intent]), charge = stripeTest(['charges', 'retrieve', intent.latest_charge])
assert.equal(intent.livemode, false); assert.equal(charge.livemode, false); assert.equal(charge.amount_refunded, 400)
assert.equal(charge.captured, true); assert.equal(charge.billing_details.address.country, 'GB')
const events = await all('support_payment_events'), success = events.find(e => e.payment_id === pilot.paymentId && e.event_type === 'payment_succeeded')
assert(success)
const webhook = JSON.parse(await readFile(`${privateDirectory}/webhook.json`, 'utf8'))
assert.equal(stripeTest(['events', 'resend', success.provider_event_id, '--webhook-endpoint', webhook.id, '--confirm']).livemode, false)
await pause(1800)
const own = await commerce(a.client), otherAccount = await commerce(b.client)
assert(!own.entitlements.some(e => e.productId === offer.productId)); assert(!otherAccount.entitlements.some(e => e.productId === offer.productId)); assert(!otherAccount.payments.some(p => p.id === pilot.paymentId))
const payments = await all('support_payments'), finalEvents = await all('support_payment_events')
assert.equal(payments.find(p => p.id === pilot.paymentId).status, 'refunded')
assert.equal(payments.filter(p => p.offer_id === offer.id).length, 1)
assert.equal(finalEvents.filter(e => e.provider_event_id === success.provider_event_id).length, 1)
for (const row of baseline.payments) assert.deepEqual(payments.find(p => p.id === row.id), row)
for (const row of baseline.events) assert.deepEqual(finalEvents.find(e => e.id === row.id), row)
assert(payments.every(p => p.provider_livemode === false))
const { data: control } = await admin.from('commerce_live_control').select('checkout_enabled').single(); assert.equal(control.checkout_enabled, false)
const storageKey = `sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`, selectionKey = `zenplay-garden-selection/${state.users[0].id}`
const server = await createServer({ server: { host: '::1', port: 5173, strictPort: true, hmr: false, watch: { ignored: ['**/output/**', '**/planning/zenplay-2/evidence/**'] } }, define: {
  'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(keys.url), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(keys.publicKey), 'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE': JSON.stringify('test'), 'import.meta.env.VITE_GARDEN_HOSTED_TEST': JSON.stringify('enabled'), 'import.meta.env.VITE_COMMERCE_SIMULATION': JSON.stringify(''),
}, plugins: [{ name: 'garden-refunded-test-session', transformIndexHtml: { order: 'pre', handler() { return [{ tag: 'script', injectTo: 'head-prepend', children: `if(!sessionStorage.getItem('garden-hosted-seeded')){localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(a.session))});localStorage.setItem(${JSON.stringify(selectionKey)},${JSON.stringify(offer.productId)});sessionStorage.setItem('garden-hosted-seeded','1')}` }] } } }] })
await server.listen()
const browser = await openBrowser(); let second
const output = 'planning/zenplay-2/evidence/english-garden-hosted-20261212/'
try {
  const check = async target => {
    await target.navigate('http://localhost:5173/dev/english-garden-purchase/')
    await target.waitFor(`document.querySelector('[data-garden-message]')?.textContent.includes('Account checked') && !!document.querySelector('.zen-card-grid .zen-playing-card')`)
    assert.equal(await target.evaluate(`document.querySelector('.garden-live-preview').dataset.equipped`), 'false')
    assert.equal(await target.evaluate(`document.querySelector('[data-garden-profile]').classList.contains('garden-avatar--botanical')`), false)
    assert.equal(await target.evaluate(`document.querySelector('.garden-purchase-offer strong').textContent`), '£4 once')
    assert.doesNotMatch(await target.evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`), /data:image\/svg/)
    const before = await target.evaluate(`import('/src/persistence/database.ts').then(x=>x.localDatabase.getSave('solitaire')).then(x=>x.state)`)
    await target.clickText('Check collection / restore purchase')
    await target.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Account checked')`)
    assert.deepEqual(await target.evaluate(`import('/src/persistence/database.ts').then(x=>x.localDatabase.getSave('solitaire')).then(x=>x.state)`), before)
  }
  await browser.viewport(390, 1000); await check(browser)
  await browser.evaluate('window.scrollTo(0,0)'); await browser.screenshot(output + 'hosted-refunded-phone.png')
  second = await openBrowser(); await check(second)
  const report = { at: new Date().toISOString(), amountMinor: 400, testOnly: true, paymentId: pilot.paymentId, paymentStatus: 'refunded', providerCaptured: true, billingCountry: 'GB', providerRefundedAmount: 400, receiptGenerated: !!charge.receipt_url, accountBIsolated: true, twoBrowserRefundRemoval: true, savedPreferenceCannotRegrant: true, replayedSuccessEvent: success.provider_event_id, replayRows: 1, priorPaymentsPreserved: baseline.payments.length, priorEventsPreserved: baseline.events.length, liveCheckoutEnabled: false, publicFrontendDeployed: false, paidServicesAdded: false, verificationNote: 'Paid checkout/resumption/equip/two-browser restoration passed in the initial browser run. This completion verifies refund/replay and two-browser revocation without another charge. Same-session offline reconnect after the refund was not re-run; local fixture coverage remains separate.' }
  await writeFile(output + 'hosted-final.json', JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} finally { await browser.close(); await second?.close(); await server.close() }
