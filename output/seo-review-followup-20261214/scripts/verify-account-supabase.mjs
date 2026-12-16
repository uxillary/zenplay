// Real Supabase, local-only. This runner never accepts a hosted URL or project ref.
// Run outside the Windows sandbox so WSL and isolated Edge profiles can communicate.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises'
import { createServer } from 'vite'
import { createClient } from '@supabase/supabase-js'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { supabaseTransport } from '../src/sync/transport.ts'

const output = new URL('../planning/zenplay-2/evidence/zp09-supabase-20261214/', import.meta.url)
const pointer = 'node_modules/.tmp/zp09-native-path.txt'
await mkdir(output, { recursive: true })
await mkdir('node_modules/.tmp', { recursive: true })
let root = (await readFile(pointer, 'utf8').catch(() => '')).trim()
const safeRoot = value => /^\/home\/adam\/\.cache\/zenplay-zp09-[a-f0-9-]{36}$/.test(value)
if (!root) { root = '/home/adam/.cache/zenplay-zp09-' + crypto.randomUUID(); await writeFile(pointer, root) }
assert.ok(safeRoot(root), 'Only the dedicated disposable WSL directory is allowed')
const wsl = (args, timeout = 120000) => {
  const result = spawnSync('wsl.exe', ['-d', 'Ubuntu', '--exec', ...args], { encoding: 'utf8', windowsHide: true, timeout })
  if (result.status !== 0) throw Error(`Local WSL operation failed (${result.status}); raw output withheld`)
  return result.stdout
}
const cli = args => {
  assert.ok(!args.some(arg => /^(--remote|--linked|--project-ref|--db-url)/.test(arg)), 'Remote commands are prohibited')
  return wsl(['env', 'SUPABASE_HOME=' + root + '/home', 'SUPABASE_EXPERIMENTAL_STACK_ENABLED=1', root + '/supabase', ...args, '--workdir', root + '/project'])
}
const put = (path, content) => wsl(['sh', '-lc', `mkdir -p '${path.slice(0, path.lastIndexOf('/'))}'; printf '%s' '${Buffer.from(content).toString('base64')}' | base64 -d > '${path}'`])
const config = {
  project_id: 'zenplay-zp09-isolated', experimental: { stack: { enabled: true } },
  api: { enabled: true, schemas: ['public'], extra_search_path: ['public', 'extensions'], max_rows: 1000 },
  db: { major_version: 17, seed: { enabled: false } },
  auth: { enabled: true, site_url: 'http://127.0.0.1:5173', enable_signup: true, jwt_expiry: 60,
    rate_limit: { email_sent: 1000, token_verifications: 1000, sign_in_sign_ups: 1000 },
    email: { enable_signup: true, enable_confirmations: true, max_frequency: '1s', otp_length: 6, otp_expiry: 600,
      template: { confirmation: { subject: 'ZenPlay isolated test code', content_path: './supabase/templates/confirmation.html' }, magic_link: { subject: 'ZenPlay isolated test code', content_path: './supabase/templates/magic_link.html' } } } },
  local_smtp: { enabled: true }, realtime: { enabled: false }, studio: { enabled: false }, storage: { enabled: false }, analytics: { enabled: false }, edge_runtime: { enabled: true, policy: 'per_worker' },
}
async function bootstrap() {
  let existing = false
  try { wsl(['test', '-x', root + '/supabase']); existing = true } catch { /* First run. */ }
  if (!existing) wsl(['sh', '-lc', `set -eu
mkdir -p '${root}'
curl --fail --silent --show-error --location --max-time 120 https://github.com/supabase/cli/releases/download/v3.6.0/supabase_3.6.0_linux_amd64.tar.gz --output '${root}/cli.tar.gz'
curl --fail --silent --show-error --location --max-time 30 https://github.com/supabase/cli/releases/download/v3.6.0/checksums.txt --output '${root}/checksums.txt'
expected=$(awk '$2 == "supabase_3.6.0_linux_amd64.tar.gz" {print $1}' '${root}/checksums.txt')
actual=$(sha256sum '${root}/cli.tar.gz' | cut -d ' ' -f 1)
test -n "$expected" && test "$expected" = "$actual"
tar -xzf '${root}/cli.tar.gz' -C '${root}' supabase`], 180000)
  assert.equal(wsl([root + '/supabase', '--version']).trim(), '3.6.0')
  put(root + '/project/supabase/config.jsonc', JSON.stringify(config, null, 2))
  for (const name of ['migrations/20260928090000_create_private_profiles.sql', 'migrations/20261211090000_player_continuity.sql', 'templates/confirmation.html', 'templates/magic_link.html', 'functions/delete-account/index.ts', 'functions/delete-account/handler.ts', 'tests/private_profiles_rls.test.sql', 'tests/player_continuity_rls.test.sql']) put(root + '/project/supabase/' + name, await readFile('supabase/' + name, 'utf8'))
  // stdout can contain LOCAL privileged keys: retain privately, never print it.
  wsl(['sh', '-lc', `SUPABASE_HOME='${root}/home' SUPABASE_EXPERIMENTAL_STACK_ENABLED=1 '${root}/supabase' stack start --runtime native --stack zp09-isolated --exclude realtime,storage,studio,analytics,pooler --eager --workdir '${root}/project' > '${root}/start.log' 2>&1`], 600000)
}

const checks = [], browsers = []
let stage = 'bootstrap'
let server, status, cleaned = false
const record = text => { checks.push(text); console.log('PASS ' + text) }
const localUrl = value => { const url = new URL(value); assert.equal(url.hostname, '127.0.0.1', 'Hosted endpoints prohibited'); return url }
try {
  console.log('Preparing isolated native Supabase (no hosted writes)…')
  await bootstrap()
  status = JSON.parse(cli(['stack', 'status', '--stack', 'zp09-isolated', '--output-format', 'json']))
  assert.equal(status.runtime, 'native'); assert.equal(status.identity.project_root, root + '/project')
  const { API_URL, PUBLISHABLE_KEY, ANON_KEY, SERVICE_ROLE_KEY, SECRET_KEY, MAILPIT_URL } = status.env
  localUrl(API_URL); localUrl(MAILPIT_URL); localUrl(status.env.DB_URL)
  const publicKey = PUBLISHABLE_KEY || ANON_KEY, privilegedKey = SECRET_KEY || SERVICE_ROLE_KEY
  assert.ok(publicKey && privilegedKey)
  const databaseLog = cli(['test', 'db', '--stack', 'zp09-isolated'])
  await writeFile(new URL('database.log', output), databaseLog)
  assert.match(databaseLog, /Tests=19/); assert.match(databaseLog, /Result: PASS/)
  record('Real Supabase migrations and all 19 pgTAP profile/RLS/revision/cascade assertions')

  const request = (url, options = {}) => fetch(url, { ...options, signal: AbortSignal.timeout(15000) })
  const messages = async () => {
    const response = await request(MAILPIT_URL + '/api/v1/messages'); assert.equal(response.status, 200, 'Local mail capture')
    return (await response.json()).messages ?? []
  }
  const otpAfter = async (email, before) => {
    for (let attempt = 0; attempt < 100; attempt++) {
      const mail = (await messages()).find(message => !before.has(message.ID) && message.To.some(to => to.Address === email))
      if (mail) {
        const response = await request(MAILPIT_URL + '/api/v1/message/' + mail.ID), content = await response.json()
        const code = (content.Text || content.HTML || '').match(/\b\d{6}\b/)?.[0]
        assert.ok(code, 'A real six-digit OTP must arrive in the local mailbox'); return code
      }
      await pause(100)
    }
    throw Error('Local OTP mail did not arrive')
  }
  // This explicit development gate enables prepared sync without enabling it in release builds.
  server = await createServer({ cacheDir: 'node_modules/.cache/zp09-real-supabase-vite', define: { 'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(API_URL), 'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(publicKey), 'import.meta.env.VITE_ACCOUNT_PREVIEW': 'true' }, server: { host: '127.0.0.1', port: 0, hmr: false, watch: { ignored: ['**/output/**', '**/planning/zenplay-2/evidence/**'] } } })
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  const a = await openBrowser(), b = await openBrowser(); browsers.push(a, b)
  const moduleCall = (browser, expression) => browser.evaluate(`(async()=>{const db=await import('/src/persistence/database.ts');const sync=await import('/src/sync/browser.ts');${expression}})()`)
  const save = browser => moduleCall(browser, `return await db.localDatabase.getSave('fifteen')`)
  const sync = async browser => { await moduleCall(browser, 'await sync.continuity.sync()'); await browser.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Up to date')`) }
  const fill = async (browser, selector, value) => { await browser.click(selector); await browser.evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`); await browser.send('Input.insertText', { text: value }) }
  const signIn = async (browser, email) => {
    await browser.waitFor(`!!document.querySelector('#account-email')`)
    const before = new Set((await messages()).map(mail => mail.ID))
    await fill(browser, '#account-email', email); await browser.clickText('Email me a sign-in code')
    await browser.waitFor(`!!document.querySelector('#account-code')`)
    await fill(browser, '#account-code', await otpAfter(email, before)); await browser.clickText('Verify code and sign in')
    await browser.waitFor(`[...document.querySelectorAll('button')].some(button=>button.textContent==='Sign out')`)
  }
  const accountEmail = 'zp09-' + crypto.randomUUID().slice(0, 8) + '@example.test'
  stage = 'guest game and real OTP sign-in'
  await a.viewport(390, 920); await b.viewport(1280, 900)
  await a.navigate(origin + '/games/fifteen/'); await a.waitFor(`!!document.querySelector('.fifteen-board')`); await a.waitFor(async () => !!await save(a))
  const guest = await save(a)
  await a.navigate(origin + '/profile/'); await signIn(a, accountEmail)
  stage = 'first guest connection'
  await a.clickText('Connect this progress'); await sync(a)
  assert.equal((await save(a)).sessionId, guest.sessionId)
  stage = 'second client connection'
  await b.navigate(origin + '/profile/'); await signIn(b, accountEmail); await b.clickText('Connect this progress'); await sync(b)
  assert.deepEqual(await save(b), await save(a))
  record('Two isolated Edge clients sign in with real emailed OTPs and restore the guest save through GoTrue/PostgREST')
  stage = 'concurrent writes and duplicate events'

  // These are ordinary USER sessions. Privileged keys stay in this Node process.
  const sessionOf = browser => moduleCall(browser, 'return (await (await import("/src/lib/supabaseAccountService.ts")).getBrowserSupabaseClient().auth.getSession()).data.session')
  const aSession = await sessionOf(a), bSession = await sessionOf(b)
  assert.ok(aSession.access_token !== bSession.access_token, 'Clients must have independent real sessions')
  const originalClaims = JSON.parse(Buffer.from(aSession.access_token.split('.')[1], 'base64url').toString())
  assert.ok(originalClaims.exp - originalClaims.iat <= 65, 'Only this isolated stack uses short-lived test tokens')
  const options = { auth: { persistSession: false, autoRefreshToken: false } }
  // API probes borrow access tokens only. They must not rotate a browser's refresh token.
  const userA = createClient(API_URL, publicKey, { ...options, global: { headers: { Authorization: 'Bearer ' + aSession.access_token } } })
  const userB = createClient(API_URL, publicKey, { ...options, global: { headers: { Authorization: 'Bearer ' + bSession.access_token } } })
  const admin = createClient(API_URL, privilegedKey, options)
  const owner = aSession.user.id, transportA = supabaseTransport(userA), transportB = supabaseTransport(userB)
  const initial = await transportA.read(owner), left = structuredClone(initial.document), right = structuredClone(initial.document)
  left.values['favourite/solitaire'] = true; right.values['favourite/mahjong'] = true
  const race = await Promise.all([transportA.compareAndSet(owner, initial.revision, left), transportB.compareAndSet(owner, initial.revision, right)])
  assert.equal(race.filter(Boolean).length, 1)
  const won = await transportA.read(owner); assert.equal(won.revision, initial.revision + 1)
  const retry = structuredClone(won.document); retry.values['favourite/solitaire'] = true; retry.values['favourite/mahjong'] = true
  assert.equal(await transportB.compareAndSet(owner, won.revision, retry), true)
  await sync(a); await sync(b)
  record('Concurrent real database CAS calls have one winner; the stale client retries without losing the other change')

  for (const browser of [a, b]) await moduleCall(browser, `const progress=await import('/src/progression/service.ts');const stats=await import('/src/persistence/statistics.ts');await progress.recordSessionCompleted('real-shared-result',{gameId:'fifteen',outcome:'solved',moves:12});await stats.recordGameCompleted('fifteen','real-shared-result',12)`)
  await sync(a); await sync(b); await sync(a)
  for (const browser of [a, b]) assert.equal(await moduleCall(browser, `return (await db.localDatabase.getStatistics('fifteen')).gamesCompleted`), 1)
  record('The same completion from independent real auth sessions counts once')

  const dailyId = await moduleCall(a, `const daily=await import('/src/daily/catalogue.ts'),generation=await import('/src/daily/generation.ts');let definition;for(let day=11;day<18&&!definition;day++)definition=daily.dailyDefinitions('2026-12-'+day).find(d=>d.gameId==='fifteen');const now=new Date().toISOString();await db.challengeDatabase.put(definition.id,{schemaVersion:1,gameId:'fifteen',definition,sessionId:'real-daily',createdAt:now,updatedAt:now,state:generation.generateDailyState(definition)});return definition.id`)
  await sync(a); await sync(b)
  assert.equal(await moduleCall(b, `return (await db.challengeDatabase.get(${JSON.stringify(dailyId)})).sessionId`), 'real-daily')
  await moduleCall(a, `const s=await db.challengeDatabase.get(${JSON.stringify(dailyId)}),p=await import('/src/progression/service.ts');await p.recordGameplayEvent({type:'game-completed',sessionId:s.sessionId,gameId:'fifteen',outcome:'solved',moves:42,challenge:s.definition});await db.challengeDatabase.remove(s.definition.id)`)
  await sync(a); await sync(b)
  assert.equal(await moduleCall(b, `return (await db.progressionDatabase.read()).challenges[${JSON.stringify(dailyId)}].attemptsCompleted`), 1)
  assert.equal((await save(b)).sessionId, guest.sessionId)
  record('Daily saves/completions sync independently of ordinary saves on the real database')
  stage = 'divergent saves'

  for (const [browser, moves] of [[a, 2], [b, 3]]) await moduleCall(browser, `const s=await db.localDatabase.getSave('fifteen');s.state.moves+=${moves};s.updatedAt=new Date().toISOString();await db.localDatabase.putSave(s)`)
  await sync(a); await moduleCall(b, 'await sync.continuity.sync()')
  await b.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Choose what')`)
  assert.equal((await save(b)).state.moves, guest.state.moves + 3)
  await b.evaluate(`document.querySelector('button[aria-label="Dismiss achievement"]')?.click();window.scrollTo(0,0)`)
  await b.screenshot(new URL('real-save-conflict.png', output))
  await b.click('.zen-continuity fieldset button:last-child'); await b.clickText('Continue with these choices'); await sync(b)
  assert.equal((await save(b)).state.moves, guest.state.moves + 2)
  assert.ok(Object.keys((await transportA.read(owner)).document.archive).length >= 2)
  record('Divergent saves require an explicit browser choice and both originals are retained in Supabase')
  stage = 'offline and authentication'

  await a.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await moduleCall(a, `const s=await db.localDatabase.getSave('fifteen');s.state.moves++;await db.localDatabase.putSave(s);await sync.continuity.sync()`)
  await a.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('waiting for connection')`)
  await a.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await sync(a); await sync(b); assert.equal((await save(b)).state.moves, guest.state.moves + 3)
  assert.equal(await moduleCall(a, 'return (await (await import("/src/lib/supabaseAccountService.ts")).getBrowserSupabaseClient().auth.refreshSession()).error === null'), true)
  const invalid = await request(API_URL + '/auth/v1/user', { headers: { apikey: publicKey, Authorization: 'Bearer invalid-expired-session' } })
  assert.ok([401, 403].includes(invalid.status), 'Invalid authentication must be denied')
  record('Offline changes reconnect successfully; real refresh works and invalid authentication is rejected')

  const otherEmail = 'zp09-other-' + crypto.randomUUID().slice(0, 8) + '@example.test', beforeOther = new Set((await messages()).map(message => message.ID))
  const other = createClient(API_URL, publicKey, options)
  assert.equal((await other.auth.signInWithOtp({ email: otherEmail })).error, null)
  assert.equal((await other.auth.verifyOtp({ email: otherEmail, token: await otpAfter(otherEmail, beforeOther), type: 'email' })).error, null)
  const otherOwner = (await other.auth.getUser()).data.user.id
  assert.deepEqual((await other.from('player_continuity').select('*').eq('owner_id', owner)).data, [])
  assert.deepEqual((await other.from('player_continuity').update({ revision: 999 }).eq('owner_id', owner).select()).data, [])
  assert.equal((await other.from('player_continuity').insert({ owner_id: owner, revision: 1, document: { version: 1, values: {}, archive: {} } })).error?.code, '42501')
  const otherTransport = supabaseTransport(other)
  assert.equal(await otherTransport.compareAndSet(otherOwner, 0, { version: 1, values: {}, archive: {} }), true)
  const anonymous = createClient(API_URL, publicKey, options)
  assert.equal((await anonymous.from('player_continuity').select('*')).error?.code, '42501')
  record('Real anonymous and second-account REST requests cannot read, update or forge ownership of another player’s rows')
  stage = 'account switching'

  await b.clickText('Sign out'); await signIn(b, otherEmail)
  await b.waitFor(`document.querySelector('.zen-continuity [role=status]').textContent.includes('Separate progress')`)
  await b.clickText('Use separate progress'); await b.clickText('Open separate progress'); await pause(800)
  assert.equal(await save(b), undefined)
  record('Real account switching keeps the old player’s local game in a separate workspace')

  stage = 'genuine token expiry'
  console.log('Checking expiry of the original short-lived, genuinely issued access token…')
  // PostgREST intentionally allows 30 seconds of clock skew after exp.
  // https://docs.postgrest.org/en/stable/references/auth.html
  while (Date.now() < (originalClaims.exp + 32) * 1000) await pause(200)
  const expired = await request(API_URL + '/rest/v1/player_continuity?select=owner_id', { headers: { apikey: publicKey, Authorization: 'Bearer ' + aSession.access_token } })
  assert.equal(expired.status, 401, 'PostgREST must reject the genuinely expired user token')
  await sync(a); assert.ok(await save(a))
  record('Real token expiry is rejected by the API; browser refresh/retry preserves local progress')
  stage = 'account deletion'

  const deletionSession = await sessionOf(a)
  const deletionClient = createClient(API_URL, publicKey, { ...options, global: { headers: { Authorization: 'Bearer ' + deletionSession.access_token } } })
  const forgedDeletion = await deletionClient.functions.invoke('delete-account', { method: 'POST', body: { userId: otherOwner } })
  assert.equal(forgedDeletion.error?.context?.status, 400, 'Deletion must reject a supplied target identity')
  const badOrigin = await request(API_URL + '/functions/v1/delete-account', { method: 'POST', headers: { apikey: publicKey, Authorization: 'Bearer ' + deletionSession.access_token, Origin: 'https://untrusted.invalid' } })
  assert.equal(badOrigin.status, 403, 'Deletion must reject an unapproved browser origin')
  const deletion = await deletionClient.functions.invoke('delete-account', { method: 'POST' })
  assert.equal(deletion.error, null, 'Real deletion Edge Function must verify its caller')
  assert.equal(deletion.data?.deleted, true)
  assert.deepEqual((await admin.from('player_continuity').select('owner_id').eq('owner_id', owner)).data, [])
  assert.ok((await admin.auth.admin.getUserById(owner)).error)
  assert.ok((await admin.auth.admin.getUserById(otherOwner)).data.user)
  assert.ok(await save(a))
  await moduleCall(a, 'await sync.continuity.sync()')
  assert.notEqual(await moduleCall(a, 'return sync.continuity.state.status'), 'saved')
  record('The actual deletion function removes its verified account and cascades sync data; other accounts and local saves survive')
  assert.deepEqual([...a.events, ...b.events].filter(event => event.method === 'Runtime.exceptionThrown'), [])
} catch (error) {
  process.exitCode = 1
  const message = String(error.message ?? '').split('\n')[0].replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[redacted]').replace(/sb_(secret|publishable)_[\w-]+/g, '[redacted]')
  console.error('Isolated verification failed at', stage, ':', error.name, message)
  const comparison = typeof error.actual === 'number' || typeof error.actual === 'boolean' ? { actual: error.actual, expected: error.expected } : {}
  console.error('Non-secret comparison:', comparison)
  await writeFile(new URL('failure-' + Date.now() + '.json', output), JSON.stringify({ stage, name: error.name, message, ...comparison, completedChecks: checks.length }, null, 2) + '\n')
} finally {
  for (const browser of browsers) browser.close()
  if (server) await server.close()
  if (status) {
    cli(['stack', 'destroy', '--stack', 'zp09-isolated', '--yes'])
    cleaned = true
    if (!process.exitCode) {
      // Linux cleanup stays in one shell, with both canonical-path and prefix checks.
      wsl(['sh', '-lc', `set -eu; task_root='${root}'; test "$(realpath -e "$task_root")" = "$task_root"; case "$task_root" in /home/adam/.cache/zenplay-zp09-*) rm -rf -- "$task_root" ;; *) exit 1 ;; esac`])
      await unlink(pointer)
    }
  }
  await writeFile(new URL('verification.json', output), JSON.stringify({ at: new Date().toISOString(), passed: !process.exitCode, infrastructure: 'Real native Supabase 3.6.0 in disposable WSL Ubuntu; real PostgreSQL/Auth/PostgREST/Edge Functions/mail capture; two isolated Edge clients, not physical devices', checks, databaseAssertions: 19, localStackDestroyed: cleaned, productionWrites: 0, externalEmails: 0, hostedProjectCreated: false }, null, 2) + '\n')
}
if (!process.exitCode) console.log('Real isolated Supabase verification passed; disposable stack destroyed.')
