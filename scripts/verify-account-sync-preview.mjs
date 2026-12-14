// Exercise the delivered HTTPS origin, including its access gate and real backend.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { previewDirectory } from './account-sync-preview-runtime.mjs'
const control = JSON.parse(await readFile(previewDirectory + '/control.json', 'utf8'))
assert.equal(control.status, 'ready')
const output = new URL('../planning/zenplay-2/evidence/zp09-owner-preview-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const checks = [], cookie = { Cookie: 'zenplay_review=' + control.access }
const request = (path, headers = {}) => fetch(control.origin + path, { headers, signal: AbortSignal.timeout(20000) })
assert.match(await (await request('/profile/')).text(), /private review/)
assert.equal((await request('/__supabase/rest/v1/player_continuity')).status, 401)
assert.equal((await request('/__review/code?email=player@example.test')).status, 401)
assert.equal((await request('/__supabase/auth/v1/admin/users', cookie)).status, 403)
assert.equal((await request('/node_modules/.cache/zp09-account-review/control.json', cookie)).status, 404)
checks.push('HTTPS access gate protects the app, API and test codes; admin and private-file routes stay unavailable')
const a = await openBrowser(), b = await openBrowser()
const readSave = browser => browser.evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves'),q=t.objectStore('gameSaves').get('fifteen');t.oncomplete=()=>{d.close();resolve(q.result)};t.onabort=()=>reject(t.error)}})`)
const fill = async (browser, selector, value) => { await browser.click(selector); await browser.evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`); await browser.send('Input.insertText', { text: value }) }
const sync = async browser => { await browser.clickText('Sync now'); await browser.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`) }
const signIn = async browser => {
  await browser.waitFor(`!!document.querySelector('#account-email')`)
  await fill(browser, '#account-email', 'player@example.test'); await browser.clickText('Email me a sign-in code')
  await browser.waitFor(`!!document.querySelector('#review-code button')`); await browser.click('#review-code button')
  await browser.waitFor(`/Your test code: [0-9]{6}/.test(document.querySelector('#review-code p').textContent)`)
  const text = await browser.evaluate(`document.querySelector('#review-code p').textContent`), code = text.match(/[0-9]{6}/)[0]
  await fill(browser, '#account-code', code); await browser.clickText('Verify code and sign in')
  await browser.waitFor(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Connect this progress')`)
  await browser.clickText('Connect this progress')
  await browser.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`)
}
const move = async browser => {
  const save = await readSave(browser), blank = save.state.tiles.indexOf(null), target = blank % 4 > 0 ? blank - 1 : blank >= 4 ? blank - 4 : 1, domIndex = target > blank ? target - 1 : target
  await browser.click(`.fifteen-board button:nth-of-type(${domIndex + 1})`)
  await browser.waitFor(async () => (await readSave(browser))?.state.moves === save.state.moves + 1)
}
try {
  await a.viewport(390, 920); await b.viewport(1280, 900)
  await a.send('Page.navigate', { url: control.entry }); await a.waitFor(`location.pathname==='/profile/'&&!!document.querySelector('#account-email')`)
  await a.navigate(control.origin + '/games/fifteen/'); await a.waitFor(`!!document.querySelector('.fifteen-board')`); await a.waitFor(async () => !!await readSave(a)); await move(a)
  const guest = await readSave(a)
  await a.navigate(control.origin + '/profile/'); await signIn(a)
  await b.send('Page.navigate', { url: control.entry }); await b.waitFor(`location.pathname==='/profile/'&&!!document.querySelector('#account-email')`); await signIn(b)
  assert.deepEqual(await readSave(b), await readSave(a))
  checks.push('Private link opens on mobile and desktop layouts; genuine test codes sign both clients into the same isolated account')
  await b.navigate(control.origin + '/games/fifteen/'); await b.waitFor(`!!document.querySelector('.fifteen-board')`); await move(b)
  await b.navigate(control.origin + '/profile/'); await b.waitFor(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Sync now')`); await sync(b); await sync(a)
  assert.equal((await readSave(a)).sessionId, guest.sessionId); assert.equal((await readSave(a)).state.moves, guest.state.moves + 1)
  checks.push('An actual desktop game move returns to the mobile client through the HTTPS proxy and real Supabase')
  for (let attempt = 0; attempt < 120; attempt++) {
    if (await a.evaluate(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`)) break
    if (attempt === 119) throw Error('Review PWA worker did not install')
    await pause(500)
  }
  await a.navigate(control.origin + '/profile/'); await a.waitFor(`!!navigator.serviceWorker.controller`)
  checks.push('HTTPS secure context and the preview service worker are active for phone/offline review')
  await a.evaluate('window.scrollTo(0,0)'); await a.screenshot(new URL('phone-ready.png', output))
  await b.clickText('Manage account'); await b.clickText('Delete online account'); await b.clickText('Permanently delete account'); await b.waitFor(`!!document.querySelector('#account-email')`)
  assert.ok(await readSave(b)); checks.push('Deletion works from the actual HTTPS review origin and keeps local play; the smoke-test account is removed')
  const exceptions = [...a.events, ...b.events].filter(event => event.method === 'Runtime.exceptionThrown')
  assert.deepEqual(exceptions, [])
  await writeFile(new URL('checks.json', output), JSON.stringify({ at: new Date().toISOString(), passed: true, checks, exceptions, productionChanges: false, reviewAccountReset: true }, null, 2) + '\n')
  console.log(JSON.stringify({ passed: true, checks }, null, 2))
} catch (error) { console.error('Owner preview verification failed:', error.message?.split('\n')[0]); process.exitCode = 1 }
finally { await Promise.all([a.close(), b.close()]) }
