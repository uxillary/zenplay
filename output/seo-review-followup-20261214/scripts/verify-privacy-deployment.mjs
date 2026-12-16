// Real public-origin A -> B update rehearsal in an isolated browser; no account or payment.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL('../planning/zenplay-2/evidence/privacy-deployment-20261212/', import.meta.url)
await mkdir(output, { recursive: true })
const origin = 'https://playadfree.games', browser = await openBrowser(), checks = []
const save = () => browser.evaluate(`new Promise((done,fail)=>{const req=indexedDB.open('zenplay-local');req.onerror=()=>fail(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('gameSaves'),r=tx.objectStore('gameSaves').get('solitaire');let value;r.onsuccess=()=>value=r.result;tx.oncomplete=()=>{db.close();done(value)}}})`)
const entry = () => browser.evaluate(`document.querySelector('script[type=module][src]')?.getAttribute('src')`)
// A first HTTPS install fetches the whole offline pack over the real network.
const waitForWorker = async expression => {
  for (let i = 0; i < 1800; i++) { try { if (await browser.evaluate(expression)) return } catch { /* Worker may be changing state. */ } await pause(100) }
  throw Error(`Public offline installation/update did not finish: ${expression}`)
}
try {
  await browser.viewport(390, 900)
  await browser.navigate(origin + '/')
  await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !!document.querySelector('#home-title')`)
  const previousEntry = await entry()
  assert.equal(await browser.evaluate(`!!document.querySelector('.zp-home-footer a[href="/privacy/"]')`), false, 'Must start on the prior public release')
  await waitForWorker(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`)
  await browser.navigate(origin + '/games/solitaire/')
  await browser.waitFor(`!!document.querySelector('.zen-solitaire-table') && !!navigator.serviceWorker.controller`)
  await browser.waitFor(async () => !!await save())
  const before = await save()
  await browser.evaluate(`window.__privacyActiveHand=true;localStorage.setItem('zenplay-privacy-deployment-check','retain')`)
  await writeFile(new URL('browser-ready.json', output), JSON.stringify({ at: new Date().toISOString(), previousEntry, isolatedBrowser: true, activeHand: true }) + '\n')
  console.log('READY: prior public release installed; disposable hand held open for deployment')
  let deployed = false
  for (let i = 0; i < 600; i++) {
    try { deployed = JSON.parse(await readFile(new URL('deployed.json', output), 'utf8')).success === true } catch { /* Await the authorised deployment. */ }
    if (deployed) break
    await pause(1000)
  }
  assert.ok(deployed, 'Deployment was not confirmed within ten minutes')
  await browser.evaluate(`navigator.serviceWorker.getRegistration().then(r=>r.update())`)
  await waitForWorker(`navigator.serviceWorker.getRegistration().then(r=>!!r?.waiting)`)
  assert.equal(await browser.evaluate('window.__privacyActiveHand'), true)
  assert.equal(await browser.evaluate(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='Update now')`), false)
  assert.equal((await save()).sessionId, before.sessionId)
  checks.push('Hosted new worker waits while the old public game and saved hand remain active')
  await browser.click('a[aria-label="Back to Games"]')
  await browser.waitFor(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='Update now')`)
  await browser.clickText('Later')
  assert.equal(await browser.evaluate(`navigator.serviceWorker.getRegistration().then(r=>!!r?.waiting)`), true)
  assert.equal(await entry(), previousEntry)
  await browser.navigate(origin + '/')
  await browser.waitFor(`!![...document.querySelectorAll('button')].find(b=>b.textContent==='Update now')`)
  await browser.clickText('Update now')
  await browser.waitFor(`!!document.querySelector('.zp-home-footer a[href="/privacy/"]') && history.state?.zenplayNavigationVersion===2`)
  const currentEntry = await entry()
  assert.ok(currentEntry && currentEntry !== previousEntry)
  assert.equal(await browser.evaluate(`localStorage.getItem('zenplay-privacy-deployment-check')`), 'retain')
  await browser.navigate(origin + '/games/solitaire/')
  await browser.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  const after = await save()
  assert.equal(after.sessionId, before.sessionId); assert.deepEqual(after.state.gameState, before.state.gameState)
  checks.push('Later defers; explicit update loads changed public assets and preserves the exact saved hand/local storage')
  for (const path of ['/', '/profile/', '/settings/', '/discover/']) {
    await browser.navigate(origin + path)
    await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !!document.querySelector('a[href="/privacy/"]')`)
    await browser.click('a[href="/privacy/"]')
    await browser.waitFor(`location.pathname==='/privacy/' && history.state?.zenplayNavigationVersion===2 && !!document.querySelector('#privacy-title')`)
  }
  assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), true)
  await browser.screenshot(new URL('public-privacy-phone.png', output))
  checks.push('All four public entry links open the full hydrated privacy notice; phone layout fits')
  await browser.navigate(origin + '/profile/')
  await browser.waitFor(`document.querySelector('.zen-continuity')?.textContent.includes('Cloud saves are not available yet')`)
  assert.equal(await browser.evaluate(`!!document.querySelector('#account-email')`), true)
  assert.equal(await browser.evaluate(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Connect this progress')`), false)
  await browser.navigate(origin + '/support/')
  await browser.waitFor(`document.querySelector('.zp-support')?.textContent.includes('Preview · payments are not available')`)
  assert.equal(await browser.evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Continue with')).disabled`), true)
  assert.equal(await browser.evaluate(`!!document.querySelector('script[src*="cloudflareinsights.com"]')`), false)
  checks.push('Existing optional account configuration survives; cloud saves and public checkout stay disabled; no analytics beacon')
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate(origin + '/privacy/')
  await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !!document.querySelector('#privacy-title')`)
  await browser.navigate(origin + '/games/solitaire/')
  await browser.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  assert.equal((await save()).sessionId, before.sessionId)
  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  assert.equal(browser.events.some(e=>e.method==='Network.requestWillBeSent' && /player_continuity|sync_player_continuity/.test(e.params.request.url)), false)
  checks.push('New hosted privacy page and retained game reopen offline; no runtime errors or continuity requests')
  await writeFile(new URL('public-browser.json', output), JSON.stringify({ at: new Date().toISOString(), origin, previousEntry, currentEntry, checks, passed: true, isolatedDesktopBrowser: true, physicalInstalledPwaVerified: false, screenshots: 1, liveCheckoutEnabled: false, analyticsEnabled: false, signedIn: false, realPayment: false }, null, 2) + '\n')
  console.log(`PASS public deployment browser: ${checks.length} checks; real hosted two-release update, saved hand, links and offline; checkout off`)
} finally { browser.close() }
