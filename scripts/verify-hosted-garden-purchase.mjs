// Owner-approved GBP 4 test checkout/refund on existing disposable accounts only.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { gardenBundleOffer as offer, gardenTermsVersion } from '../supabase/functions/_shared/supportOffers.ts'
import { paymentEligibilityVersion } from '../supabase/functions/_shared/paymentEligibility.ts'
import { projectKeys, readState, statePath, privateDirectory, testClient, adminClient, stripeTest, assertStripeTestIdentity } from './hosted-payment-tools.mjs'
assertStripeTestIdentity(); assert.equal(offer.amountMinor, 400)
const keys = projectKeys(), state = await readState(), admin = adminClient(keys), a = await testClient(keys, state.users[0]), b = await testClient(keys, state.users[1])
const output = 'planning/zenplay-2/evidence/english-garden-hosted-20261212/'
await mkdir(output, { recursive: true })
const previousPilot = state.gardenGbp4Pilot
if (previousPilot) {
  const { data: existing, error } = await admin.from('support_payments').select('status').eq('id', previousPilot.paymentId).single()
  if (error) throw Error('Existing Garden test payment could not be checked')
  assert.notEqual(existing.status, 'refunded', 'This pilot is already refunded. Use verify-hosted-garden-final.mjs; do not create another charge.')
}
const all = async table => {
  const { data, error } = await admin.from(table).select('*').order('id')
  if (error) throw Error('Hosted financial read failed; private output withheld')
  return data
}
const baselinePath = `${privateDirectory}/garden-gbp4-baseline.json`
let baseline
try { baseline = JSON.parse(await readFile(baselinePath, 'utf8')) } catch (error) {
  if (error.code !== 'ENOENT') throw error
  baseline = { payments: (await all('support_payments')).filter(p => p.offer_id !== offer.id), events: await all('support_payment_events') }
  await writeFile(baselinePath, JSON.stringify(baseline), { mode: 0o600 })
}
const requestBody = { offerId: offer.id, eligibility: { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }, purchaseConsent: { version: gardenTermsVersion, immediateDelivery: true } }
const commerce = async client => {
  const { data, error } = await client.functions.invoke('read-commerce', { body: {} })
  if (error) throw Error('Hosted ownership read failed')
  return data
}
const owned = value => value.entitlements.some(item => item.productId === offer.productId)
const waitOwnership = async expected => {
  for (let i = 0; i < 35; i++) { const data = await commerce(a.client); if (owned(data) === expected) return data; await pause(1000) }
  throw Error('Signed hosted ownership projection did not settle')
}
const storageKey = `sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`
const server = await createServer({ server: { host: '::1', port: 5173, strictPort: true, hmr: false, watch: { ignored: ['**/output/**', '**/planning/zenplay-2/evidence/**'] } }, define: {
  'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(keys.url), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(keys.publicKey),
  'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE': JSON.stringify('test'), 'import.meta.env.VITE_GARDEN_HOSTED_TEST': JSON.stringify('enabled'), 'import.meta.env.VITE_COMMERCE_SIMULATION': JSON.stringify(''),
}, plugins: [{ name: 'garden-owned-test-session', transformIndexHtml: { order: 'pre', handler() { return [{ tag: 'script', injectTo: 'head-prepend', children: `if(!sessionStorage.getItem('garden-hosted-seeded')){localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(a.session))});sessionStorage.setItem('garden-hosted-seeded','1')}` }] } } }] })
await server.listen()
const browser = await openBrowser(); let other, phase = 'open local hosted preview'
const url = 'http://localhost:5173/dev/english-garden-purchase/'
const equipped = `document.querySelector('.garden-live-preview')?.dataset.equipped==='true'`
const ready = target => target.waitFor(`!!document.querySelector('.zen-card-grid .zen-playing-card')`)
const saved = target => target.evaluate(`import('/src/persistence/database.ts').then(x=>x.localDatabase.getSave('solitaire')).then(x=>x.state)`)
let frameSerial = 0
const frameSend = async (sessionId, method, params = {}) => {
  const id = ++frameSerial
  await browser.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params }) })
  let response
  await browser.waitFor(() => { const event = browser.events.find(e => e.method === 'Target.receivedMessageFromTarget' && e.params.sessionId === sessionId && JSON.parse(e.params.message).id === id); if (event) response = JSON.parse(event.params.message); return !!event })
  if (response.error) throw Error('Stripe test form command failed')
  return response.result
}
const formFrame = async () => {
  const { targetInfos } = await browser.send('Target.getTargets')
  for (const target of targetInfos.filter(t => t.type === 'iframe')) {
    const { sessionId } = await browser.send('Target.attachToTarget', { targetId: target.targetId, flatten: false })
    const r = await frameSend(sessionId, 'Runtime.evaluate', { returnByValue: true, expression: `!!document.querySelector('#payment-numberInput')` })
    if (r.result?.value) return sessionId
  }
  throw Error('Stripe embedded test card form not ready')
}
try {
  await browser.viewport(1440, 1000); await browser.navigate(url); await ready(browser)
  await browser.waitFor(`document.querySelector('[data-garden-message]')?.textContent.includes('Account checked') || document.querySelector('[data-garden-message]')?.textContent.includes('ownership verified')`)
  const hand = await saved(browser), settings = await browser.evaluate(`localStorage.getItem('zenplay-settings')`)
  const earned = await browser.evaluate(`import('/src/persistence/database.ts').then(x=>x.progressionDatabase.read())`)
  let pilot = (await readState()).gardenGbp4Pilot
  if (!pilot) {
    for (const id of ['garden-adult', 'garden-uk', 'garden-consent']) await browser.click('#' + id)
    phase = 'initiate test Checkout from the actual UI'
    await browser.clickText('Open Stripe test checkout · £4')
    await browser.waitFor(`location.hostname==='checkout.stripe.com'`)
    const { data: row, error } = await admin.from('support_payments').select('id,checkout_session_id').eq('account_id', state.users[0].id).eq('offer_id', offer.id).order('created_at', { ascending: false }).limit(1).single()
    if (error) throw Error('Hosted Garden payment association unavailable')
    pilot = { paymentId: row.id, sessionId: row.checkout_session_id }
    await writeFile(statePath, JSON.stringify({ ...await readState(), gardenGbp4Pilot: pilot }), { mode: 0o600 })
  }
  let session = stripeTest(['checkout', 'sessions', 'retrieve', pilot.sessionId])
  assert.equal(session.livemode, false); assert.equal(session.amount_total, 400); assert.equal(session.metadata.zenplay_terms_version, gardenTermsVersion)
  assert.equal(new URL(session.success_url).pathname, '/dev/english-garden-purchase/')
  if (session.status === 'open') {
    phase = 'resume pending Checkout and pay with synthetic Stripe test card'
    const resumed = await Promise.all(Array.from({ length: 3 }, () => a.client.functions.invoke('create-support-checkout', { body: requestBody })))
    for (const result of resumed) { assert.equal(result.error, null); assert.equal(result.data.resumed, true); assert.equal(result.data.checkoutUrl, session.url) }
    const { count } = await admin.from('support_payments').select('id', { count: 'exact', head: true }).eq('account_id', state.users[0].id).eq('offer_id', offer.id)
    assert.equal(count, 1)
    if (await browser.evaluate(`location.hostname!=='checkout.stripe.com'`)) await browser.navigate(session.url)
    await browser.waitFor(`document.querySelectorAll('iframe').length>0`); await pause(1800)
    const frame = await formFrame()
    const evaluate = async expression => (await frameSend(frame, 'Runtime.evaluate', { expression, returnByValue: true })).result?.value
    const fill = async (selector, text) => { await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`); await frameSend(frame, 'Input.insertText', { text }) }
    await fill('#paymentForm-emailInput', state.users[0].email)
    await fill('#payment-numberInput', '4242424242424242'); await fill('#payment-expiryInput', '1230'); await fill('#payment-cvcInput', '123')
    await fill('#billingAddress-nameInput', 'ZenPlay Test Payer')
    await evaluate(`(()=>{const e=document.querySelector('#billingAddress-countryInput');e.value='GB';e.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    await fill('#billingAddress-addressLine1Input', '14 Test Street'); await fill('#billingAddress-localityInput', 'London'); await fill('#billingAddress-postalCodeInput', 'SW1A 1AA')
    await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Pay').click()`)
    await browser.waitFor(`location.origin==='http://localhost:5173'&&location.pathname==='/dev/english-garden-purchase/'`)
  } else await browser.navigate(url)
  await ready(browser); await waitOwnership(true)
  await browser.clickText('Check collection / restore purchase')
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('ownership verified')`)
  if (!await browser.evaluate(equipped)) await browser.clickText('Equip English Garden')
  await browser.waitFor(equipped)
  assert.deepEqual(await saved(browser), hand); assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-settings')`), settings)
  assert.deepEqual(await browser.evaluate(`import('/src/persistence/database.ts').then(x=>x.progressionDatabase.read())`), earned)
  const duplicate = await a.client.functions.invoke('create-support-checkout', { body: requestBody }); assert.equal(duplicate.error?.context?.status, 409)
  session = stripeTest(['checkout', 'sessions', 'retrieve', pilot.sessionId])
  const intent = stripeTest(['payment_intents', 'retrieve', session.payment_intent]), charge = stripeTest(['charges', 'retrieve', intent.latest_charge])
  assert.equal(intent.livemode, false); assert.equal(intent.status, 'succeeded'); assert.equal(intent.amount_received, 400)
  assert.equal(charge.livemode, false); assert.equal(charge.captured, true); assert.equal(charge.billing_details.address.country, 'GB')
  console.log('PASS hosted GBP 4 test Checkout, three resumed requests, GB capture, signed ownership and exact hand/settings/earned preservation')
  await browser.evaluate('window.scrollTo(0,0)'); await browser.screenshot(output + 'hosted-equipped-desktop.png')
  phase = 'real two-browser restoration'
  await browser.navigate(url); await ready(browser); await browser.waitFor(equipped)
  other = await openBrowser(); await other.navigate(url); await ready(other)
  await other.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('ownership verified')`)
  assert.equal(await other.evaluate(equipped), false)
  await other.clickText('Equip English Garden'); await other.waitFor(equipped)
  const different = await commerce(b.client); assert(!owned(different)); assert(!different.payments.some(p => p.id === pilot.paymentId))
  await browser.viewport(390, 1000); await browser.evaluate(`document.querySelector('#garden-game').scrollIntoView()`)
  await browser.screenshot(output + 'hosted-game-phone.png')
  phase = 'full provider test refund and offline reconnect'
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Offline:')`); assert.equal(await browser.evaluate(equipped), true)
  const refund = stripeTest(['refunds', 'create', '--payment-intent', intent.id, '--amount', '400', '--idempotency', `zenplay-garden-${pilot.paymentId}-refund-v1`, '--confirm'])
  // Refund responses need not contain livemode. Bind them to the already
  // verified TEST charge/intent instead of assuming an absent provider field.
  assert.equal(refund.charge, charge.id); assert.equal(refund.payment_intent, intent.id)
  assert.equal(refund.currency, 'gbp'); assert.equal(refund.amount, 400)
  await waitOwnership(false)
  await other.clickText('Check collection / restore purchase'); await other.waitFor(`!(${equipped})`)
  await browser.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.waitFor(`!(${equipped})`)
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Account checked')`)
  assert.deepEqual(await saved(browser), hand)
  await browser.evaluate('window.scrollTo(0,0)'); await browser.screenshot(output + 'hosted-refunded-phone.png')
  phase = 'signed replay and preservation checks'
  const events = await all('support_payment_events'), success = events.find(e => e.payment_id === pilot.paymentId && e.event_type === 'payment_succeeded')
  assert(success)
  const webhook = JSON.parse(await readFile(`${privateDirectory}/webhook.json`, 'utf8'))
  assert.equal(stripeTest(['events', 'resend', success.provider_event_id, '--webhook-endpoint', webhook.id, '--confirm']).livemode, false)
  await pause(1800)
  assert.equal(owned(await commerce(a.client)), false)
  const payments = await all('support_payments'), finalEvents = await all('support_payment_events')
  assert.equal(payments.find(p => p.id === pilot.paymentId).status, 'refunded')
  assert.equal(finalEvents.filter(e => e.provider_event_id === success.provider_event_id).length, 1)
  for (const row of baseline.payments) assert.deepEqual(payments.find(p => p.id === row.id), row)
  for (const row of baseline.events) assert.deepEqual(finalEvents.find(e => e.id === row.id), row)
  assert(payments.every(p => p.provider_livemode === false))
  const { data: control } = await admin.from('commerce_live_control').select('checkout_enabled').single(); assert.equal(control.checkout_enabled, false)
  const report = { at: new Date().toISOString(), amountMinor: 400, testOnly: true, paymentId: pilot.paymentId, paymentStatus: 'refunded', providerCaptured: true, billingCountry: 'GB', receiptGenerated: !!charge.receipt_url, concurrentPendingResumption: 3, duplicateOwnedPurchaseBlocked: true, twoBrowserRestoration: true, accountBIsolated: true, handSettingsEarnedPreserved: true, offlineReconnectRefundRemoval: true, replayedSuccessEvent: success.provider_event_id, replayRows: 1, priorPaymentsPreserved: baseline.payments.length, priorEventsPreserved: baseline.events.length, liveCheckoutEnabled: false, publicFrontendDeployed: false, paidServicesAdded: false }
  await writeFile(output + 'hosted-verification.json', JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report))
} catch (error) {
  console.error(`Hosted Garden failed during ${phase}: ${error.name}: ${error.message.slice(0, 220)}`)
  process.exitCode = 1
} finally { await browser.close(); await other?.close(); await server.close() }
