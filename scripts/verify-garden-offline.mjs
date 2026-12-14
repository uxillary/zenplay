// Real private build + production service worker; volatile local accounts/payments.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { startCommercePreview } from './commerce-preview-server.mjs'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
const output = new URL('../planning/zenplay-2/evidence/garden-offline-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const fixture = await startCommercePreview({ garden: true, reviewBuild: true, hotReload: false, cacheDir: 'node_modules/.cache/garden-offline-review' })
const browser = await openBrowser(); let other, phase = 'open storefront'
const url = fixture.origin + '/dev/english-garden-purchase/'
const equipped = `document.querySelector('.garden-live-preview')?.dataset.equipped==='true'`
const owned = `!![...document.querySelectorAll('button')].find(e=>e.textContent==='Equip English Garden'||e.textContent==='English Garden equipped')`
const ready = b => b.waitFor(`!!document.querySelector('.zen-card-grid .zen-playing-card')`)
const get = (b, store, key) => b.evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();resolve(q.result)};t.onabort=()=>reject(t.error)}})`)
const saved = async b => (await get(b, 'gameSaves', 'solitaire')).state
const login = async b => {
  await b.navigate(url); await b.waitFor(`!!document.querySelector('.garden-store')`)
  await b.clickText('Sign in to buy · £4'); await b.waitFor(`!!document.querySelector('#account-email')`)
  await b.click('#account-email'); await b.send('Input.insertText', { text: 'offline@example.test' }); await b.clickText('Email me a sign-in code')
  await b.waitFor(`!!document.querySelector('#account-code')`); await b.click('#account-code'); await b.send('Input.insertText', { text: '123456' }); await b.clickText('Verify code and sign in')
  await b.waitFor(`document.querySelector('[data-garden-message]')?.textContent.includes('Account checked')||document.querySelector('[data-garden-message]')?.textContent.includes('ownership verified')`)
  await ready(b)
}
const checks = []
try {
  await browser.viewport(1440, 1000); await browser.navigate(url); await ready(browser)
  await browser.screenshot(new URL('storefront-desktop.png', output))
  await browser.clickText('Preview on your table')
  assert.equal(await browser.evaluate(`document.querySelector('.garden-live-preview').dataset.preview`), 'true')
  assert.equal(await browser.evaluate(equipped), false)
  assert.equal(fixture.payments.size, 0)
  await browser.clickText('End table preview')
  await login(browser)
  const hand = await saved(browser), earned = await get(browser, 'progression', 'local'), settings = await browser.evaluate(`localStorage.getItem('zenplay-settings')`)
  for (const id of ['garden-adult', 'garden-uk', 'garden-consent']) await browser.click('#' + id)
  await browser.clickText('Try English Garden checkout · £4 simulated'); await browser.waitFor(`location.pathname==='/__commerce-preview/checkout'`)
  phase = 'local checkout page'
  await browser.waitFor(`[...document.querySelectorAll('button')].some(e=>e.textContent==='Simulate payment success')`)
  await browser.clickText('Simulate payment success'); await ready(browser)
  await browser.waitFor(owned); await browser.clickText('Equip English Garden'); await browser.waitFor(equipped)
  await browser.waitFor(`document.querySelector('.garden-store-offline')?.textContent.includes('Saved for offline use')`)
  const account = fixture.controls.users.get('offline@example.test'), receiptKey = `zenplay-garden-receipt/${account.id}`
  const originalProof = await browser.evaluate(`localStorage.getItem(${JSON.stringify(receiptKey)})`)
  assert(originalProof)
  assert.deepEqual(await saved(browser), hand); assert.deepEqual(await get(browser, 'progression', 'local'), earned)
  assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-settings')`), settings)
  assert.equal(fixture.payments.size, 1)
  checks.push('Visual preview grants nothing; one GBP 4 simulated purchase equips all three pieces without changing hand/settings/earned data')

  phase = 'account restoration after clearing browser data'
  other = await openBrowser(); await login(other); await other.waitFor(owned)
  await other.send('Storage.clearDataForOrigin', { origin: fixture.origin, storageTypes: 'all' })
  await other.navigate('about:blank'); await login(other); await other.waitFor(owned)
  await other.clickText('Equip English Garden'); await other.waitFor(equipped)
  assert.equal(fixture.payments.size, 1)
  await other.close(); other = null
  checks.push('Clearing a separate browser’s site data and signing into the same account restores ownership without a second payment')

  phase = 'real service-worker offline close and reopen'
  await browser.evaluate(`navigator.serviceWorker.ready.then(()=>true)`)
  await browser.navigate(url); await ready(browser); await browser.waitFor(equipped)
  await browser.waitFor(`!!navigator.serviceWorker.controller`)
  for (const width of [320, 390, 768, 1440]) { await browser.viewport(width, 1000); assert.ok(await browser.evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `Reflow ${width}`) }
  await browser.viewport(390, 1000)
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate('about:blank'); await browser.navigate(url); await ready(browser); await browser.waitFor(equipped)
  await browser.waitFor(`document.querySelector('.garden-store-offline')?.textContent.includes('Saved for offline use')`)
  await browser.clickText('Hint'); assert.deepEqual(await saved(browser), hand)
  await browser.evaluate('window.scrollTo(0,0)'); await browser.screenshot(new URL('owned-offline-phone.png', output))
  checks.push('Actual production worker reloads the complete private app offline after leaving the page; signed ownership and the exact hand survive, and Hint works')

  phase = 'refund reconnect and old-receipt replay'
  const payment = [...fixture.payments.values()][0]
  assert.equal((await fixture.deliver({ id: 'evt_offline_garden_refund', type: 'charge.refunded', created: Math.floor(Date.now() / 1000), livemode: false, data: { object: { id: 'ch_offline_garden', payment_intent: payment.payment_intent_id, amount: 400, amount_refunded: 400, currency: 'gbp' } } })).status, 200)
  await browser.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.waitFor(`!(${equipped})`)
  await browser.waitFor(`document.querySelector('[data-garden-message]')?.textContent.includes('Account checked')`)
  assert.deepEqual(await saved(browser), hand)
  await browser.evaluate(`localStorage.setItem(${JSON.stringify(receiptKey)},${JSON.stringify(originalProof)})`)
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate('about:blank'); await browser.navigate(url); await ready(browser)
  assert.equal(await browser.evaluate(equipped), false)
  assert.equal(await browser.evaluate(`!!document.querySelector('.garden-avatar--botanical[data-garden-profile]')`), false)
  checks.push('Reconnect removes a refunded collection; replaying the older signed positive record after the negative check cannot restore it on offline restart')

  phase = 'sign-out and purchase information'
  await browser.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.clickText('Your account'); await browser.waitFor(`[...document.querySelectorAll('button')].some(e=>e.textContent==='Sign out')`); await browser.clickText('Sign out')
  await browser.waitFor(`[...document.querySelectorAll('button')].some(e=>e.textContent==='Sign in to buy · £4')`)
  assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-garden-remembered-account')`), null)
  assert.equal(await browser.evaluate(`localStorage.getItem(${JSON.stringify(receiptKey)})`), null)
  await browser.clickText('Purchase information & refunds')
  assert.ok(await browser.evaluate(`document.querySelector('.garden-store-info').textContent.includes('30 days')`))
  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  checks.push('Sign-out removes offline permission; readable purchase/refund information and save control are available; no browser exceptions')
  await writeFile(new URL('checks.json', output), JSON.stringify({ checks, browser: browser.version, mode: 'Private noindex build; actual production service worker; volatile local accounts/ledger; no hosted changes' }, null, 2) + '\n')
  console.log(`PASS Garden offline: ${checks.length} groups, two screenshots, actual offline page restart`)
} catch (error) {
  console.error(`Garden offline failed during ${phase}:`, error)
  console.error(await browser.evaluate(`({path:location.pathname,title:document.title,text:document.body.innerText.slice(0,500)})`).catch(()=>({unavailable:true})))
  throw error
} finally { await browser.close(); await other?.close(); await fixture.close() }
