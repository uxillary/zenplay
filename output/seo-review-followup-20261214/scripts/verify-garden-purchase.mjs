import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { startCommercePreview } from './commerce-preview-server.mjs'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { gardenBundleOffer as offer } from '../supabase/functions/_shared/supportOffers.ts'

const output = new URL(process.env.ZENPLAY_GARDEN_EVIDENCE || '../planning/zenplay-2/evidence/english-garden-bundle-20261212/', import.meta.url)
await mkdir(output, { recursive: true })
const fixture = await startCommercePreview({ garden: true, hotReload: false }), browser = await openBrowser(), other = await openBrowser()
const checks = [], url = fixture.origin + '/dev/english-garden-purchase/'
const equipped = `document.querySelector('.garden-live-preview').dataset.equipped==='true'`
const ready = b => b.waitFor(`!!document.querySelector('.zen-card-grid .zen-playing-card')`)
const login = async (b, email) => {
  await b.navigate(url); await b.waitFor(`!!document.querySelector('#account-email')`)
  await b.click('#account-email'); await b.send('Input.insertText', { text: email }); await b.clickText('Email me a sign-in code')
  await b.waitFor(`!!document.querySelector('#account-code')`); await b.click('#account-code'); await b.send('Input.insertText', { text: '123456' }); await b.clickText('Verify code and sign in')
  await b.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Account checked') || document.querySelector('[data-garden-message]').textContent.includes('ownership verified')`)
  await ready(b)
}
const saved = b => b.evaluate(`import('/src/persistence/database.ts').then(x=>x.localDatabase.getSave('solitaire')).then(x=>x.state)`)
const approve = async b => { for (const id of ['garden-adult','garden-uk','garden-consent']) await b.click('#'+id) }
const buy = 'Try English Garden checkout · £4 simulated'
let phase = 'sign-in'
try {
  await browser.viewport(1440, 1000)
  await login(browser, 'garden@example.test')
  const account = fixture.controls.users.get('garden@example.test')
  await browser.evaluate(`localStorage.setItem('zenplay-garden-selection/${account.id}','${offer.productId}')`)
  await browser.navigate(url + '?checkout=success&session_id=forged'); await ready(browser)
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Account checked')`)
  assert.equal(await browser.evaluate(equipped), false)
  assert.equal(fixture.payments.size, 0)
  const hand = await saved(browser), preferences = await browser.evaluate(`localStorage.getItem('zenplay-settings')`)
  const earned = await browser.evaluate(`import('/src/persistence/database.ts').then(x=>x.progressionDatabase.read())`)
  checks.push('Forged successful return and stored selection do not prove ownership')
  phase = 'checkout and signed confirmation'

  await approve(browser); await browser.clickText(buy); await browser.waitFor(`location.pathname==='/__commerce-preview/checkout'`)
  assert.equal(fixture.payments.size, 1)
  const payment = [...fixture.payments.values()][0]
  assert.equal(payment.amount_minor, 400)
  await browser.clickText('Leave checkout'); await ready(browser)
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Account checked')`)
  assert.equal(await browser.evaluate(equipped), false)
  await approve(browser); await browser.clickText(buy); await browser.waitFor(`location.pathname==='/__commerce-preview/checkout'`)
  assert.equal(fixture.payments.size, 1, 'Cancelled open checkout resumes the same payment')
  assert.equal(fixture.calls.filter(x=>x.url.endsWith('/checkout/sessions')&&x.body).length, 1)
  await browser.clickText('Simulate payment success'); await ready(browser)
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('ownership verified')`)
  // The earlier preference is legitimate only once server ownership is verified.
  await browser.waitFor(equipped)
  assert.equal(payment.status, 'paid')
  assert.equal(await browser.evaluate(`!!document.querySelector('[data-garden-profile].garden-avatar--botanical')`), true)
  assert.match(await browser.evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`), /data:image\/svg/)
  assert.deepEqual(await saved(browser), hand)
  assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-settings')`), preferences)
  assert.deepEqual(await browser.evaluate(`import('/src/persistence/database.ts').then(x=>x.progressionDatabase.read())`), earned)
  checks.push('Cancellation resumes one reserved checkout; signed simulated payment grants all three pieces without changing hand/settings/earned record')
  console.log('PASS bundle checkout, signed ownership and unchanged saved hand')
  await browser.evaluate(`window.scrollTo(0,0)`)
  await browser.screenshot(new URL('bundle-equipped-desktop.png', output))
  await browser.clickText('Use saved free appearance'); await browser.waitFor(`!(${equipped})`)
  phase = 'restoration and offline use'
  assert.doesNotMatch(await browser.evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`), /data:image\/svg/)
  await browser.clickText('Equip English Garden'); await browser.waitFor(equipped)
  await browser.navigate(url); await ready(browser); await browser.waitFor(equipped)
  await login(other, 'garden@example.test')
  assert.equal(await other.evaluate(equipped), false, 'Second device chooses equipment separately')
  await other.clickText('Equip English Garden'); await other.waitFor(equipped)
  checks.push('Standard appearance restoration, same-device reload and independent-browser account restoration work')
  await browser.click('.garden-purchase-display input'); await browser.waitFor(`!(${equipped})`)
  assert.match(await browser.evaluate(`getComputedStyle(document.querySelector('.zen-card-back')).backgroundImage`), /back-high-contrast/)
  await browser.click('.garden-purchase-display input'); await browser.waitFor(equipped)
  for (const width of [320,390,768,1440]) {
    await browser.viewport(width, 1000)
    assert.ok(await browser.evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `Layout ${width}`)
  }
  await browser.viewport(390, 1000)
  await browser.evaluate(`document.querySelector('#garden-game').scrollIntoView()`)
  await browser.screenshot(new URL('bundle-game-phone.png', output))
  await browser.send('Network.emulateNetworkConditions', { offline:true, latency:0, downloadThroughput:-1, uploadThroughput:-1 })
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Offline:')`)
  assert.equal(await browser.evaluate(equipped), true)
  await browser.clickText('Hint')
  assert.deepEqual(await saved(browser), hand, 'Hint and disconnect retain the same hand')
  checks.push('High Contrast takes priority; four responsive widths fit; verified decoration and real Hint remain usable during same-session disconnect')
  phase = 'refund and account isolation'

  const refund = await fixture.deliver({ id:'evt_garden_refund', type:'charge.refunded', created:Math.floor(Date.now()/1000), livemode:false, data:{ object:{ id:'ch_garden', payment_intent:payment.payment_intent_id, amount:400, amount_refunded:400, currency:'gbp' } } })
  assert.equal(refund.status,200)
  // A different signed late success cannot reverse the retained refund fact.
  assert.equal((await fixture.deliver({ id:'evt_garden_late_success', type:'payment_intent.succeeded', created:Math.floor(Date.now()/1000), livemode:false, data:{ object:{ id:payment.payment_intent_id, amount:400, amount_received:400, currency:'gbp', metadata:{ zenplay_payment_id:payment.id, zenplay_account_id:payment.account_id, zenplay_offer_id:payment.offer_id } } } })).status,200)
  assert.equal(payment.status,'refunded')
  await browser.send('Network.emulateNetworkConditions', { offline:false, latency:0, downloadThroughput:-1, uploadThroughput:-1 })
  await browser.waitFor(`!(${equipped})`)
  await browser.waitFor(`document.querySelector('[data-garden-message]').textContent.includes('Account checked')`)
  await other.clickText('Check collection / restore purchase'); await other.waitFor(`!(${equipped})`)
  assert.deepEqual(await saved(browser), hand)
  checks.push('Signed refund removes the complete bundle on reconnect and on another device; late success cannot regrant it')
  await other.clickText('Sign out')
  await other.waitFor(`!!document.querySelector('#account-email')`)
  await login(other,'different@example.test'); assert.equal(await other.evaluate(equipped),false)
  assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
  assert.deepEqual(other.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
  checks.push('Sign-out and account switch remove ownership; no browser runtime exceptions')
  await writeFile(new URL('checks.json',output),JSON.stringify({mode:'Local loopback protocol and real handlers; no hosted provider purchase',checks,browser:browser.version},null,2)+'\n')
  console.log(`PASS English Garden bundle: ${checks.length} groups, 2 captures`)
} catch(error) {
  console.error(`English Garden failed during ${phase}:`, error)
  try { console.error(await browser.evaluate(`({url:location.href,message:document.querySelector('[data-garden-message]')?.textContent,body:document.body.innerText.slice(-500)})`)) } catch { /* Preserve the original error when the browser is unresponsive. */ }
  throw error
} finally { await browser.close(); await other.close(); await fixture.close() }
