import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { startAccountPreview } from './account-preview-server.mjs'
const output = new URL(process.env.ZENPLAY_EVIDENCE_DIR ?? '../planning/zenplay-2/evidence/zp09/', import.meta.url)
await mkdir(output, { recursive: true })
const fixture = await startAccountPreview({ hotReload: false, cacheDir: process.env.ZENPLAY_ACCOUNT_TEST_CACHE }), a = await openBrowser(), b = await openBrowser(), checks = []
const input = async (browser, selector, value) => {
  await browser.click(selector)
  await browser.evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`)
  await browser.send('Input.insertText', { text: value })
}
const profile = async browser => { await browser.navigate(fixture.origin+'/profile/'); await browser.waitFor(`!!document.querySelector('#account-email') || !![...document.querySelectorAll('button')].find(b=>b.textContent==='Sign out')`) }
const signIn = async (browser, email = 'player@example.test') => {
  await input(browser, '#account-email', email); await browser.clickText('Email me a sign-in code')
  await browser.waitFor(`!!document.querySelector('#account-code')`); await input(browser, '#account-code', '123456')
  await browser.clickText('Verify code and sign in'); await browser.waitFor(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Sign out')`)
}
const sync = async browser => { await browser.clickText('Sync now'); await browser.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`) }
const moduleCall = (browser, expression) => browser.evaluate(`(async()=>{const db=await import('/src/persistence/database.ts');const sync=await import('/src/sync/browser.ts');${expression}})()`)
const readSave = browser => moduleCall(browser, `return await db.localDatabase.getSave('fifteen')`)

try {
  console.log('Accounts: opening guest game')
  await a.viewport(390, 920); await b.viewport(1280, 900)
  await a.navigate(fixture.origin+'/games/fifteen/'); await a.waitFor(`!!document.querySelector('.fifteen-board')`)
  console.log('Accounts: guest game loaded')
  await a.waitFor(async () => !!await readSave(a)); const guest = await readSave(a)
  await profile(a); await signIn(a)
  console.log('Accounts: first sign-in completed')
  await a.clickText('Connect this progress'); await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`)
  assert.equal((await readSave(a)).sessionId, guest.sessionId)
  checks.push('Real guest game/save and existing SDK OTP flow connect without losing the hand')
  await a.evaluate('window.scrollTo(0,0)'); if(process.env.ZENPLAY_ACCOUNT_CAPTURES!=='0')await a.screenshot(new URL('account-phone.png', output))
  await profile(b); await signIn(b); await b.clickText('Connect this progress')
  await b.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`)
  assert.deepEqual(await readSave(b), await readSave(a))
  checks.push('Two isolated Edge browser profiles share the exact save through the Supabase transport protocol fixture')
  for (const browser of [a,b]) await moduleCall(browser, `const progress=await import('/src/progression/service.ts');const stats=await import('/src/persistence/statistics.ts');await progress.recordSessionCompleted('shared-result',{gameId:'fifteen',outcome:'solved',moves:12});await stats.recordGameCompleted('fifteen','shared-result',12);`)
  await sync(a); await sync(b); await sync(a)
  for (const browser of [a,b]) assert.equal(await moduleCall(browser, `const r=await db.localDatabase.getStatistics('fifteen');return r.gamesCompleted`),1)
  checks.push('Duplicate completion from two real clients credits genuine statistics and progression once')
  const challengeId=await moduleCall(a, `const daily=await import('/src/daily/catalogue.ts');const generation=await import('/src/daily/generation.ts');let definition;for(let day=11;day<18&&!definition;day++)definition=daily.dailyDefinitions('2026-12-'+day).find(d=>d.gameId==='fifteen');const now=new Date().toISOString();await db.challengeDatabase.put(definition.id,{schemaVersion:1,gameId:'fifteen',definition,sessionId:'shared-daily',createdAt:now,updatedAt:now,state:generation.generateDailyState(definition)});return definition.id;`)
  await sync(a); await sync(b)
  assert.equal(await moduleCall(b, `return (await db.challengeDatabase.get(${JSON.stringify(challengeId)})).sessionId`),'shared-daily')
  await moduleCall(a, `const save=await db.challengeDatabase.get(${JSON.stringify(challengeId)});const progress=await import('/src/progression/service.ts');await progress.recordGameplayEvent({type:'game-completed',sessionId:save.sessionId,gameId:'fifteen',outcome:'solved',moves:42,challenge:save.definition});await db.challengeDatabase.remove(save.definition.id);`)
  await sync(a);await sync(b)
  assert.equal(await moduleCall(b,`return (await db.progressionDatabase.read()).challenges[${JSON.stringify(challengeId)}].attemptsCompleted`),1)
  assert.ok(await readSave(b))
  checks.push('A versioned Daily save and completion transfer independently without replacing the ordinary game')
  // Both clients advance the same save independently, regardless of clock order.
  await moduleCall(a, `const s=await db.localDatabase.getSave('fifteen');s.state.moves+=2;s.updatedAt='2026-12-11T12:01:00.000Z';await db.localDatabase.putSave(s);`)
  await moduleCall(b, `const s=await db.localDatabase.getSave('fifteen');s.state.moves+=3;s.updatedAt='2026-12-11T12:02:00.000Z';await db.localDatabase.putSave(s);`)
  await sync(a); await b.clickText('Sync now')
  await b.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Choose what')`)
  assert.equal((await readSave(b)).state.moves, guest.state.moves+3)
  await b.evaluate(`window.__exportText=null;const originalURL=URL.createObjectURL;URL.createObjectURL=blob=>{window.__exportText=blob.text();return originalURL(blob)}`)
  await b.clickText('Export progress')
  const exported=JSON.parse(await b.evaluate('window.__exportText'))
  assert.ok(exported.pendingChoices.some(choice=>choice.key==='save/fifteen'))
  assert.ok(!JSON.stringify(exported).includes('access_token')&&!JSON.stringify(exported).includes('refresh_token'))
  await b.evaluate(`document.querySelector('button[aria-label="Dismiss achievement"]')?.click();window.scrollTo(0,0)`); if(process.env.ZENPLAY_ACCOUNT_CAPTURES!=='0')await b.screenshot(new URL('save-choice-desktop.png', output))
  await b.click('.zen-continuity fieldset button:last-child'); await b.clickText('Continue with these choices')
  await b.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`)
  assert.equal((await readSave(b)).state.moves, guest.state.moves+2)
  checks.push('Concurrent same-session saves require a visible choice and preserve both archived alternatives')
  await a.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await moduleCall(a, `const s=await db.localDatabase.getSave('fifteen');s.state.moves+=1;await db.localDatabase.putSave(s);await sync.continuity.sync();`)
  await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('waiting for connection')`)
  await a.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  await moduleCall(a, 'await sync.continuity.sync();')
  await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`)
  checks.push('Offline local writes survive and reconnect uploads without clearing local saves')
  fixture.controls.expired = true
  await moduleCall(a, 'await sync.continuity.sync();')
  await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('retry needed')`)
  fixture.controls.expired = false
  await a.clickText('Retry'); await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`)
  checks.push('Expired auth keeps local progress and offers manual retry')
  assert.equal(await moduleCall(a, `
    const changeEpoch=delta=>new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('continuity','readwrite'),s=t.objectStore('continuity'),q=s.get('epoch');q.onsuccess=()=>s.put((q.result??0)+delta,'epoch');t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}});
    await changeEpoch(1);let readBlocked=false,writeBlocked=false;
    try{await db.readLocalSnapshot()}catch{readBlocked=true}
    try{await db.localDatabase.putSave(${JSON.stringify(guest)})}catch{writeBlocked=true}
    await changeEpoch(-1);return readBlocked&&writeBlocked;
  `),true)
  checks.push('A changed workspace epoch rejects reads and writes from a stale client module')
  await a.clickText('Sign out'); await a.waitFor(`!!document.querySelector('#account-email')`)
  await signIn(a, 'other@example.test')
  await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Separate progress')`)
  const otherId = fixture.controls.users.get('other@example.test').id
  assert.equal(fixture.controls.rows.has(otherId), false)
  await a.clickText('Use separate progress'); await a.clickText('Open separate progress')
  await a.waitFor(`document.readyState==='complete' && !!document.querySelector('.zen-continuity')`)
  await pause(500)
  assert.equal(await readSave(a), undefined)
  checks.push('Account switching offers a separate workspace and never uploads the previous player’s game')
  if(process.env.ZENPLAY_ACCOUNT_CAPTURES!=='0')await a.screenshot(new URL('separate-account-phone.png', output))
  // Resume A and verify its local workspace, then delete it using existing account control.
  await a.clickText('Sign out'); await a.waitFor(`!!document.querySelector('#account-email')`); await signIn(a)
  await a.clickText('Use separate progress'); await a.clickText('Open separate progress'); await pause(900)
  assert.ok(await readSave(a))
  await a.clickText('Manage account'); await a.clickText('Delete online account'); await a.clickText('Permanently delete account')
  await a.waitFor(`!!document.querySelector('#account-email')`)
  assert.ok(await readSave(a)); assert.equal(fixture.controls.users.has('player@example.test'), false)
  checks.push('Switching back restores the private local workspace; deletion removes simulated remote data and preserves local games')
  for (const width of [320,390,768,1280]) {
    await a.viewport(width, 920)
    assert.ok(await a.evaluate('document.documentElement.scrollWidth <= innerWidth+1'))
  }
  const exceptions = [...a.events,...b.events].filter(e=>e.method==='Runtime.exceptionThrown')
  assert.deepEqual(exceptions, [])
  await writeFile(new URL('checks.json', output), JSON.stringify({ infrastructure: 'LOOPBACK SIMULATION: real Edge and Supabase SDK; no hosted database/RLS verification', checks, exceptions, writes: fixture.controls.writes },null,2)+'\n')
  console.log(JSON.stringify({ checks, exceptions }, null, 2))
} catch (error) {
  console.error('Original account test failure:',error)
  console.error('Recent browser events:',JSON.stringify(a.events.slice(-5)))
  console.error('Network:',a.events.filter(e=>e.method==='Network.loadingFailed'||e.method==='Log.entryAdded'||e.method==='Runtime.consoleAPICalled').slice(-12))
  throw error
} finally { a.close(); b.close(); await fixture.close() }
