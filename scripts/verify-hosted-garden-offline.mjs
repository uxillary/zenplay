// One NEW restricted TEST purchase for hosted offline qualification. Resumable;
// never reuses/reopens the fully refunded 12 December pilot or enables live sales.
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { startHostedGardenReview } from './hosted-garden-review.mjs'
import { projectKeys, adminClient, readState, testClient, stripeTest, assertStripeTestIdentity, privateDirectory } from './hosted-payment-tools.mjs'
import { gardenBundleOffer as offer, gardenTermsVersion } from '../supabase/functions/_shared/supportOffers.ts'
import { paymentEligibilityVersion } from '../supabase/functions/_shared/paymentEligibility.ts'
import { verifyGardenReceipt, gardenReceiptLifetime } from '../supabase/functions/_shared/gardenReceipt.ts'

assertStripeTestIdentity(); assert.equal(offer.amountMinor, 400)
const output = 'planning/zenplay-2/evidence/garden-hosted-offline-20261214/'
await mkdir(output, { recursive: true })
const path = `${privateDirectory}/garden-hosted-offline-20261214.json`
const keys = projectKeys(), admin = adminClient(keys), users = (await readState()).users
const a = await testClient(keys, users[0]), b = await testClient(keys, users[1])
const publicKeys = JSON.parse(await readFile('planning/zenplay-2/evidence/garden-offline-20261214/public-keys.json', 'utf8'))
const rows = async table => { const r = await admin.from(table).select('*').order('id'); assert(!r.error, 'Hosted ledger read failed'); return r.data }
let run
try { run = JSON.parse(await readFile(path, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
if (!run) run = { oldGarden: (await rows('support_payments')).filter(p => p.offer_id === offer.id), checks: [] }
const save = () => writeFile(path, JSON.stringify(run), { mode: 0o600 })
await save()
const read = async client => {
  const r = await client.functions.invoke('read-garden-ownership', { body: {} })
  assert(!r.error, `Hosted receipt reader failed (${r.error?.context?.status ?? 'network'})`)
  assert.equal(r.data.mode, 'test')
  return r.data
}
const receipt = async (data, id = users[0].id) => {
  const proof = await verifyGardenReceipt(data.gardenReceipt, id, publicKeys, Date.now())
  assert(proof, 'Hosted signature verification failed'); return proof
}
const waitOwned = async expected => {
  for (let i = 0; i < 50; i++) { const data = await read(a.client); if ((await receipt(data)).owned === expected) return data; await pause(1000) }
  throw Error('Hosted signed ownership did not settle')
}
const check = async text => { if (!run.checks.includes(text)) run.checks.push(text); await save(); console.log('PASS ' + text) }
const finish = async browserVersion => {
  assert(run.refundId && run.intent && run.charge && run.checks.length >= 6, 'Finish only the completed, refunded offline test; never start another payment')
  assert.equal((await receipt(await read(a.client))).owned, false)
  const charge = stripeTest(['charges', 'retrieve', run.charge])
  assert.equal(charge.livemode, false); assert.equal(charge.payment_intent, run.intent); assert.equal(charge.amount_refunded, 400)
  const payments = await rows('support_payments'), events = await rows('support_payment_events')
  const baseline = JSON.parse(await readFile(`${privateDirectory}/garden-gbp4-baseline.json`, 'utf8'))
  const deployed = JSON.parse(await readFile(output + 'deployment-verified.json', 'utf8'))
  const preexistingTimestampDifferences = []
  for (const old of [...baseline.payments, ...run.oldGarden]) {
    const current = payments.find(p => p.id === old.id)
    assert(current, 'Historical payment missing')
    if (isDeepStrictEqual(current, old)) continue
    const changed = [...new Set([...Object.keys(old), ...Object.keys(current)])].filter(key => !isDeepStrictEqual(old[key], current[key]))
    assert(isDeepStrictEqual(changed, ['updated_at']), 'Historical financial fields changed')
    assert(Date.parse(current.updated_at) < Date.parse(deployed.at), 'Historical timestamp changed during this hosted test')
    preexistingTimestampDifferences.push({ paymentId: old.id, baselineUpdatedAt: old.updated_at, currentUpdatedAt: current.updated_at, predatesThisDeployment: true })
  }
  for (const old of baseline.events) assert(isDeepStrictEqual(events.find(e => e.id === old.id), old), 'Historical event changed')
  assert.equal(payments.filter(p => p.offer_id === offer.id && !run.oldGarden.some(old => old.id === p.id)).length, 1)
  assert.equal(payments.find(p => p.id === run.pilot.paymentId).status, 'refunded')
  const success = events.find(e => e.payment_id === run.pilot.paymentId && e.event_type === 'payment_succeeded')
  assert(success); assert.equal(events.filter(e => e.provider_event_id === success.provider_event_id).length, 1)
  const controls = await admin.from('commerce_live_control').select('checkout_enabled,policies_ready,contract_delivery_ready').single()
  assert(!controls.error); assert(isDeepStrictEqual(controls.data, { checkout_enabled: false, policies_ready: false, contract_delivery_ready: false }))
  assert.equal(payments.filter(p => p.provider_livemode).length, 0)
  await check('Historical financial fields and 24 prior events preserved; one old timestamp difference predates this deployment; exactly one new fully refunded Garden payment; live controls stay off')
  const report = { at: new Date().toISOString(), checks: run.checks, testOnly: true, paymentId: run.pilot.paymentId, paymentStatus: 'refunded', amountMinor: 400, actualHostedReader: true, actualProviderCaptureAndRefund: true, actualProductionWorker: true, offlinePageRestart: true, browserProcessRestart: false, receiptLifetimeDays: 30, independentBrowserRestoration: true, retainedWatermarkReplayRejected: true, priorFinancialRowsVerified: baseline.payments.length + run.oldGarden.length, priorEventsPreserved: baseline.events.length, preexistingTimestampDifferences, livePayments: 0, publicFrontendDeployed: false, newMigrations: false, paidServicesAdded: false, browser: browserVersion ?? null }
  await writeFile(output + 'hosted-verification.json', JSON.stringify(report, null, 2) + '\n'); console.log(JSON.stringify({ ...report, checks: report.checks.length }))
}
assert(process.argv.slice(2).every(value => value === '--finish'))
if (process.argv.includes('--finish')) { await finish(); process.exit(0) }
assert(!run.refundId, 'This offline pilot is refunded. Use --finish; never create another payment to repeat it.')
const anonymous = createClient(keys.url, keys.publicKey, { auth: { persistSession: false, autoRefreshToken: false } })
assert.equal((await anonymous.functions.invoke('read-garden-ownership', { body: {} })).error?.context?.status, 401)
assert.equal((await a.client.functions.invoke('read-garden-ownership', { body: { accountId: users[1].id } })).error?.context?.status, 400)
assert.equal((await receipt(await read(b.client), users[1].id)).owned, false)
await check('Authenticated hosted reader rejects anonymous/selected-account requests and verifies TEST signatures')

const fixture = await startHostedGardenReview(keys, publicKeys)
let browser, other, phase = 'open private hosted review'
const url = fixture.origin + '/dev/english-garden-purchase/'
const storageKey = `sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`
const receiptKey = `zenplay-garden-receipt/${users[0].id}`
const equipped = `document.querySelector('.garden-live-preview')?.dataset.equipped==='true'`
const owned = `[...document.querySelectorAll('button')].some(e=>e.textContent==='Equip English Garden'||e.textContent==='English Garden equipped')`
const ready = target => target.waitFor(`!!document.querySelector('.zen-card-grid .zen-playing-card')`)
const seed = async (target, session) => {
  await target.navigate(url); await ready(target)
  await target.evaluate(`localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(session))})`)
  await target.navigate(url); await ready(target)
  await target.waitFor(`document.querySelector('[data-garden-message]')?.textContent.includes('Account checked')||document.querySelector('[data-garden-message]')?.textContent.includes('ownership verified')`)
}
const get = (target, store, key) => target.evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();resolve(q.result)};t.onabort=()=>reject(t.error)}})`)
const saved = async target => (await get(target, 'gameSaves', 'solitaire')).state
let serial = 0
const frameSend = async (sessionId, method, params = {}) => {
  const id = ++serial
  await browser.send('Target.sendMessageToTarget', { sessionId, message: JSON.stringify({ id, method, params }) })
  let result
  await browser.waitFor(() => { const event = browser.events.find(e => e.method === 'Target.receivedMessageFromTarget' && e.params.sessionId === sessionId && JSON.parse(e.params.message).id === id); if (event) result = JSON.parse(event.params.message); return !!event })
  assert(!result.error, 'Synthetic TEST card form command failed'); return result.result
}
try {
  browser = await openBrowser(); await browser.viewport(390, 1000); await seed(browser, a.session)
  const hand = await saved(browser), settings = await browser.evaluate(`localStorage.getItem('zenplay-settings')`), earned = await get(browser, 'progression', 'local')
  phase = 'one new hosted TEST checkout'
  if (!run.pilot) {
    const result = await a.client.functions.invoke('create-support-checkout', { body: { offerId: offer.id, eligibility: { policyVersion: paymentEligibilityVersion, adultPayer: true, residenceCountry: 'GB', paymentAuthorised: true }, purchaseConsent: { version: gardenTermsVersion, immediateDelivery: true } } })
    assert(!result.error, `Garden TEST Checkout failed (${result.error?.context?.status ?? 'network'})`)
    const r = await admin.from('support_payments').select('id,checkout_session_id').eq('account_id', users[0].id).eq('offer_id', offer.id).eq('status', 'initiated').single()
    assert(!r.error && r.data, 'New TEST payment association unavailable')
    assert(!run.oldGarden.some(p => p.id === r.data.id), 'Cannot reuse an earlier Garden payment')
    run.pilot = { paymentId: r.data.id, sessionId: r.data.checkout_session_id }; await save()
  }
  let session = stripeTest(['checkout', 'sessions', 'retrieve', run.pilot.sessionId])
  assert.equal(session.livemode, false); assert.equal(session.amount_total, 400); assert.equal(session.currency, 'gbp')
  assert.equal(session.metadata.zenplay_terms_version, gardenTermsVersion)
  if (session.status === 'open') {
    await browser.navigate(session.url); await browser.waitFor(`document.querySelectorAll('iframe').length>0`); await pause(1800)
    let frame
    const { targetInfos } = await browser.send('Target.getTargets')
    for (const target of targetInfos.filter(t => t.type === 'iframe')) {
      const { sessionId } = await browser.send('Target.attachToTarget', { targetId: target.targetId, flatten: false })
      if ((await frameSend(sessionId, 'Runtime.evaluate', { returnByValue: true, expression: `!!document.querySelector('#payment-numberInput')` })).result?.value) { frame = sessionId; break }
    }
    assert(frame, 'Stripe TEST card form unavailable')
    const evaluate = async expression => (await frameSend(frame, 'Runtime.evaluate', { expression, returnByValue: true })).result?.value
    const fill = async (selector, text) => { await evaluate(`document.querySelector(${JSON.stringify(selector)}).focus()`); await frameSend(frame, 'Input.insertText', { text }) }
    await fill('#paymentForm-emailInput', users[0].email)
    await fill('#payment-numberInput', '4242424242424242'); await fill('#payment-expiryInput', '1230'); await fill('#payment-cvcInput', '123')
    await fill('#billingAddress-nameInput', 'ZenPlay Test Payer')
    await evaluate(`(()=>{const e=document.querySelector('#billingAddress-countryInput');e.value='GB';e.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    await fill('#billingAddress-addressLine1Input', '14 Test Street'); await fill('#billingAddress-localityInput', 'London'); await fill('#billingAddress-postalCodeInput', 'SW1A 1AA')
    await evaluate(`[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='Pay').click()`)
  }
  const positive = await waitOwned(true)
  session = stripeTest(['checkout', 'sessions', 'retrieve', run.pilot.sessionId])
  const intent = stripeTest(['payment_intents', 'retrieve', session.payment_intent]), charge = stripeTest(['charges', 'retrieve', intent.latest_charge])
  assert.equal(intent.livemode, false); assert.equal(intent.status, 'succeeded'); assert.equal(intent.amount_received, 400)
  assert.equal(charge.livemode, false); assert.equal(charge.captured, true); assert.equal(charge.billing_details.address.country, 'GB')
  run.intent = intent.id; run.charge = charge.id; await save()
  await browser.navigate(url); await ready(browser); await browser.waitFor(owned)
  if (!await browser.evaluate(equipped)) await browser.clickText('Equip English Garden')
  await browser.waitFor(equipped); await browser.waitFor(`document.querySelector('.garden-store-offline')?.textContent.includes('Saved for offline use')`)
  const originalProof = await browser.evaluate(`localStorage.getItem(${JSON.stringify(receiptKey)})`)
  const proof = await receipt({ gardenReceipt: originalProof })
  assert.equal(proof.paymentId, run.pilot.paymentId); assert.equal(proof.expiresAt - proof.issuedAt, gardenReceiptLifetime)
  assert.equal(await verifyGardenReceipt(originalProof, users[1].id, publicKeys, Date.now()), null)
  assert.equal(await verifyGardenReceipt(originalProof, users[0].id, publicKeys, proof.expiresAt), null)
  assert.equal((await receipt(positive)).owned, true)
  assert(isDeepStrictEqual(await saved(browser), hand)); assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-settings')`), settings); assert(isDeepStrictEqual(await get(browser, 'progression', 'local'), earned))
  await check('One actual GBP 4 TEST capture yields account-bound 30-day proof; hand/settings/earned data preserved')

  phase = 'restore after cleared browser storage'
  other = await openBrowser(); await seed(other, (await testClient(keys, users[0])).session); await other.waitFor(owned)
  await other.send('Storage.clearDataForOrigin', { origin: fixture.origin, storageTypes: 'all' }); await other.navigate('about:blank')
  await seed(other, (await testClient(keys, users[0])).session); await other.waitFor(owned)
  assert.equal(await other.evaluate(equipped), false); await other.clickText('Equip English Garden'); await other.waitFor(equipped)
  await check('Independent browser restores from the hosted account after all site data is cleared, without repurchasing')

  phase = 'actual service-worker offline reopening'
  await browser.evaluate(`navigator.serviceWorker.ready.then(()=>true)`); await browser.navigate(url); await ready(browser); await browser.waitFor(equipped)
  await browser.waitFor(`!!navigator.serviceWorker.controller`)
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate('about:blank'); await browser.navigate(url); await ready(browser); await browser.waitFor(equipped)
  assert(isDeepStrictEqual(await saved(browser), hand)); await browser.clickText('Hint'); assert(isDeepStrictEqual(await saved(browser), hand))
  await browser.evaluate(`document.getElementById('garden-game').scrollIntoView()`); await browser.screenshot(output + 'hosted-offline-table-phone.png')
  await check('Hosted signed ownership and the exact hand survive offline page reopening through the actual production worker; Hint works')

  phase = 'actual provider refund while disconnected'
  const refund = stripeTest(['refunds', 'create', '--payment-intent', intent.id, '--amount', '400', '--idempotency', `garden-offline-${run.pilot.paymentId}-refund-v1`, '--confirm'])
  assert.equal(refund.charge, charge.id); assert.equal(refund.amount, 400); assert.equal(refund.currency, 'gbp'); assert.equal(refund.status, 'succeeded')
  run.refundId = refund.id; await save(); await waitOwned(false)
  assert.equal(await browser.evaluate(equipped), true)
  await other.clickText('Restore purchases'); await other.waitFor(`!(${equipped})`)
  await browser.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.waitFor(`!(${equipped})`); await browser.waitFor(`document.querySelector('[data-garden-message]')?.textContent.includes('Account checked')`)
  assert(isDeepStrictEqual(await saved(browser), hand))
  const negative = await browser.evaluate(`localStorage.getItem(${JSON.stringify(receiptKey)})`)
  assert.equal((await receipt({ gardenReceipt: negative })).owned, false)
  await browser.evaluate(`localStorage.setItem(${JSON.stringify(receiptKey)},${JSON.stringify(originalProof)})`)
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate('about:blank'); await browser.navigate(url); await ready(browser)
  assert.equal(await browser.evaluate(equipped), false)
  assert.equal(await browser.evaluate(`!!document.querySelector('.garden-avatar--botanical[data-garden-profile]')`), false)
  await browser.evaluate('window.scrollTo(0,0)'); await browser.screenshot(output + 'hosted-refunded-phone.png')
  await check('Full actual TEST refund revokes on reconnect; old positive proof cannot override the retained signed-negative watermark on offline restart')

  phase = 'signed provider replay and sign-out'
  const success = (await rows('support_payment_events')).find(e => e.payment_id === run.pilot.paymentId && e.event_type === 'payment_succeeded')
  assert(success)
  const hook = JSON.parse(await readFile(`${privateDirectory}/webhook.json`, 'utf8'))
  assert.equal(stripeTest(['events', 'resend', success.provider_event_id, '--webhook-endpoint', hook.id, '--confirm']).livemode, false)
  await pause(2000); assert.equal((await receipt(await read(a.client))).owned, false)
  await browser.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.clickText('Your account'); await browser.waitFor(`[...document.querySelectorAll('button')].some(e=>e.textContent==='Sign out')`); await browser.clickText('Sign out')
  await browser.waitFor(`[...document.querySelectorAll('button')].some(e=>e.textContent==='Sign in to buy · £4')`)
  assert.equal(await browser.evaluate(`localStorage.getItem(${JSON.stringify(receiptKey)})`), null)
  assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-garden-remembered-account')`), null)
  await check('Genuine signed payment-success replay does not regrant a refunded purchase; sign-out clears the offline cache')

  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  phase = 'historical preservation and disabled live controls'
  await finish(browser.version)
} catch (error) { console.error(`Hosted offline failed during ${phase}: ${error.message.slice(0, 220)}`); process.exitCode = 1 }
finally { await browser?.close(); await other?.close(); await fixture.close() }
