// Actual public website, real hosted Auth/PostgREST; disposable marked users only.
// Tokens exist only in process and the two owned temporary browser profiles.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createClient} from '@supabase/supabase-js'
import {openBrowser} from '../planning/zenplay-2/tools/browser.mjs'
import {projectKeys,adminClient} from './hosted-payment-tools.mjs'
import {output,database,inventorySql,projectRef,cloudflare,privateOutput} from './account-sync-rollout-tools.mjs'
const origin='https://playadfree.games',keys=projectKeys(),admin=adminClient(keys),checks=[],users=[],browsers=[]
const before=JSON.parse((await database())(inventorySql)),published=JSON.parse(await readFile(output+'/published.json','utf8'))
assert.equal((await cloudflare()).canonical_deployment.id,published.deploymentId)
const client=()=>createClient(keys.url,keys.publicKey,{auth:{persistSession:false,autoRefreshToken:false}})
const create=async()=>{const email='zp09-rollout-'+crypto.randomUUID()+'@example.test',password=crypto.randomUUID()+crypto.randomUUID();const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{zenplay_verification:'zp09-rollout-20261214'}});assert.ok(!error&&data.user,'Disposable verification account creation failed');users.push(data.user.id);await writeFile(privateOutput+'/verification-users.json',JSON.stringify(users),{mode:0o600});const c=client(),r=await c.auth.signInWithPassword({email,password});assert.ok(!r.error&&r.data.session,'Verification sign-in failed');return {id:data.user.id,c,session:r.data.session}}
const readSave=browser=>browser.evaluate(`new Promise((resolve,reject)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves'),q=t.objectStore('gameSaves').get('fifteen');t.oncomplete=()=>{d.close();resolve(q.result)};t.onabort=()=>reject(t.error)}})`)
const move=async browser=>{const s=await readSave(browser),blank=s.state.tiles.indexOf(null),target=blank%4>0?blank-1:blank>=4?blank-4:1;await browser.waitFor(`document.querySelector('.fifteen-board [data-position="${target}"]')?.getAttribute('aria-disabled')==='false'`);await browser.click(`.fifteen-board [data-position="${target}"]`);await browser.waitFor(async()=>(await readSave(browser))?.state.moves===s.state.moves+1)}
const saved=browser=>browser.waitFor(`document.querySelector('.zen-continuity [role=status]')?.textContent.includes('Up to date')`)
const sync=async browser=>{await browser.clickText('Sync now');await saved(browser)}
const localProfile=browser=>browser.evaluate(`history.pushState({},'', '/profile/');dispatchEvent(new PopStateEvent('popstate'))`)
const install=async(browser,session)=>{await browser.evaluate(`localStorage.setItem('sb-${projectRef}-auth-token',${JSON.stringify(JSON.stringify(session))})`);await browser.navigate(origin+'/profile/');await browser.waitFor(`[...document.querySelectorAll('button')].some(b=>b.textContent==='Connect this progress')`);await browser.clickText('Connect this progress');await saved(browser)}
try{
  const one=await create(),other=await create(),second=client();assert.ok(!(await second.auth.setSession(one.session)).error)
  const doc={version:1,values:{'favourite/flags':true,'stat/flags/complete/rollout-event':{type:'completed',moves:3}},archive:{}}
  const race=await Promise.all([other.c.rpc('sync_player_continuity',{expected_revision:0,next_document:doc}),other.c.rpc('sync_player_continuity',{expected_revision:0,next_document:doc})]);assert.equal(race.filter(r=>!r.error&&r.data===true).length,1)
  const own=await other.c.from('player_continuity').select('revision,document').single();assert.ok(!own.error);assert.equal(own.data.revision,1);assert.equal(Object.keys(own.data.document.values).filter(k=>k.startsWith('stat/')).length,1)
  const hidden=await one.c.from('player_continuity').select('*').eq('owner_id',other.id);assert.ok(!hidden.error);assert.equal(hidden.data.length,0)
  const attack=await one.c.from('player_continuity').update({revision:99}).eq('owner_id',other.id).select();assert.ok(!attack.error);assert.equal(attack.data.length,0)
  const forge=await one.c.from('player_continuity').insert({owner_id:other.id,revision:1,document:doc});assert.ok(forge.error)
  const anon=client();assert.ok((await anon.from('player_continuity').select('*')).error)
  const invalid=await fetch(keys.url+'/rest/v1/player_continuity?select=revision',{headers:{apikey:keys.publicKey,Authorization:'Bearer invalid'}});assert.equal(invalid.status,401)
  checks.push('Hosted CAS has one concurrent winner; duplicate event stored once; anonymous/invalid sessions and second-account reads, updates and forged ownership denied')
  const a=await openBrowser();browsers.push(a);const b=await openBrowser();browsers.push(b)
  await a.viewport(390,920);await b.viewport(1280,900)
  await a.navigate(origin+'/games/fifteen/');await a.waitFor(`!!document.querySelector('.fifteen-board')`);await a.waitFor(async()=>!!await readSave(a));await move(a);const guest=await readSave(a)
  await install(a,one.session);await b.navigate(origin+'/profile/');await install(b,(await second.auth.getSession()).data.session)
  assert.deepEqual(await readSave(b),await readSave(a));checks.push('Actual public release preserves a guest game and restores it through hosted Supabase in a second independent browser')
  await b.navigate(origin+'/games/fifteen/');await b.waitFor(`!!document.querySelector('.fifteen-board')`);await move(b);await b.navigate(origin+'/profile/');await saved(b);await sync(b);await sync(a)
  assert.equal((await readSave(a)).sessionId,guest.sessionId);assert.equal((await readSave(a)).state.moves,guest.state.moves+1)
  checks.push('A desktop game move returns to the phone-sized client on the public origin')
  // Real network loss, not a mocked transport.
  await b.navigate(origin+'/games/fifteen/');await b.waitFor(`!!document.querySelector('.fifteen-board')`)
  await b.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});await move(b)
  const offline=await readSave(b);await localProfile(b);await b.waitFor(`document.querySelector('.zen-continuity [role=status]')?.textContent.includes('waiting for connection')`)
  await b.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await saved(b);await sync(a);assert.equal((await readSave(a)).state.moves,offline.state.moves)
  checks.push('Offline gameplay remains local and reconnects to the second live client without losing moves')
  await a.navigate(origin+'/games/fifteen/');await a.waitFor(`!!document.querySelector('.fifteen-board')`);await b.navigate(origin+'/games/fifteen/');await b.waitFor(`!!document.querySelector('.fifteen-board')`)
  // Pause both networks to ensure genuinely divergent edits before either syncs.
  for(const browser of browsers)await browser.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await move(a);await move(b);await move(b)
  for(const browser of browsers)await localProfile(browser)
  await a.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await saved(a)
  await b.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});await b.waitFor(`document.querySelector('.zen-continuity [role=status]')?.textContent.includes('Choose what to continue')`)
  const choices=await b.evaluate(`document.querySelectorAll('.zen-sync-choice').length/2`);for(let i=0;i<choices;i++)await b.click(`.zen-sync-choice:nth-child(1)`);await b.clickText('Continue with these choices');await saved(b);await sync(a)
  const remote=await one.c.from('player_continuity').select('document').single();assert.ok(!remote.error);assert.ok(Object.keys(remote.data.document.archive).length>=2);assert.deepEqual(await readSave(a),await readSave(b))
  checks.push('Concurrent divergent saves wait for an explicit choice and both originals remain archived in hosted data')
  await a.evaluate('scrollTo(0,0)');await a.screenshot(new URL('../'+output+'/phone-live.png',import.meta.url))
  await a.waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`)
  assert.equal((await fetch(origin+'/privacy/')).status,200);const privacy=await(await fetch(origin+'/privacy/')).text();assert.ok(privacy.includes('Signing in alone does not connect progress.'));assert.ok(!privacy.includes('cloud-save sync is unavailable'))
  checks.push('Public privacy scope and secure-origin PWA worker agree with the live account-sync release')
  await b.clickText('Manage account');await b.clickText('Delete online account');await b.clickText('Permanently delete account');await b.waitFor(`!!document.querySelector('#account-email')`);assert.ok(await readSave(b))
  const deleted=await admin.auth.admin.getUserById(one.id);assert.ok(deleted.error||!deleted.data.user,'Deleted account must be absent from Auth')
  // Service-role API access to this table is deliberately not granted on the
  // hosted schema. Verify deletion via the existing read-only SQL operator;
  // do not widen table grants just for a test.
  assert.match(one.id,/^[a-f0-9-]{36}$/)
  const cascade=Number((await database())(`select count(*) from public.player_continuity where owner_id='${one.id}'::uuid;`));assert.equal(cascade,0,'Deleted account sync row must be absent');assert.ok((await admin.auth.admin.getUserById(other.id)).data.user,'Other verification account must survive')
  checks.push('Actual public-origin account deletion removes only its authenticated user and sync row, preserving local play and the other account')
  const exceptions=browsers.flatMap(x=>x.events).filter(e=>e.method==='Runtime.exceptionThrown');assert.equal(exceptions.length,0)
  await writeFile(output+'/live-verification.json',JSON.stringify({at:new Date().toISOString(),passed:true,checks,publicOrigin:origin,twoIndependentBrowserSessions:true,physicalDevices:false,externalEmails:0,exceptionCount:0},null,2)+'\n')
  console.log(JSON.stringify({passed:true,checks}))
}catch(error){await writeFile(output+'/live-failure.json',JSON.stringify({at:new Date().toISOString(),message:error.message?.split('\n')[0],location:error.stack?.split('\n').find(l=>l.includes('verify-published-account-sync.mjs')),checks},null,2));console.error('Live verification failed:',error.message?.split('\n')[0]);process.exitCode=1}
finally{
  await Promise.allSettled(browsers.map(b=>b.close()))
  for(const id of users){const found=await admin.auth.admin.getUserById(id);if(found.data.user){assert.equal(found.data.user.app_metadata.zenplay_verification,'zp09-rollout-20261214');const r=await admin.auth.admin.deleteUser(id);assert.ok(!r.error,'Disposable account cleanup failed')}}
  const after=JSON.parse((await database())(inventorySql));for(const field of ['users','privateProfiles','payments','events','livePayments'])assert.equal(after[field],before[field]);assert.deepEqual(after.liveControls,before.liveControls)
  await writeFile(output+'/cleanup.json',JSON.stringify({at:new Date().toISOString(),dedicatedAccountsRemoved:true,before,after,existingAccountAndCommerceCountsPreserved:true},null,2)+'\n')
}
