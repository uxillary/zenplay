// Synthetic loopback PostgreSQL only. No remote database or credential accepted.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { resolve, join, sep } from 'node:path'
import { createServer } from 'node:net'
import { createHash } from 'node:crypto'
const repository = process.cwd(), work = resolve('node_modules/.tmp/garden-reservation-' + crypto.randomUUID())
const { pgBin } = JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json', 'utf8'))
const run = (name, args, options = {}) => {
  const r = spawnSync(join(pgBin, name + '.exe'), args, { encoding: 'utf8', windowsHide: true, ...options })
  if (r.status !== 0) throw Error(`${name} failed: ${(r.stderr ?? '').slice(0, 700)}`)
  return (r.stdout ?? '').trim()
}
await mkdir(work, { recursive: true })
const listener = createServer(); await new Promise(r => listener.listen(0, '127.0.0.1', r))
const port = listener.address().port; await new Promise(r => listener.close(r))
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^PG/i.test(k))), PGHOST: '127.0.0.1', PGPORT: String(port), PGUSER: 'postgres', PGDATABASE: 'postgres', PGSSLMODE: 'disable' }
const args = ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1']
const query = sql => run('psql', args, { env, input: sql })
const concurrent = sql => new Promise((resolve, reject) => {
  const child = spawn(join(pgBin, 'psql.exe'), args, { env, windowsHide: true }); let output = '', error = ''
  child.stdout.on('data', b => { output += b }); child.stderr.on('data', b => { error += b })
  child.on('error', reject); child.on('exit', code => code === 0 ? resolve(output.trim()) : reject(Error(error))); child.stdin.end(sql)
})
const owner = '00000000-0000-4000-8000-000000000001', other = '00000000-0000-4000-8000-000000000002'
const offer = 'collection_english_garden_gbp'
const reserve = (account, id = offer) => `select public.reserve_test_collection_checkout('${account}','${id}');`
const checks = []; let started = false
try {
  run('initdb', ['-D', join(work, 'cluster'), '-U', 'postgres', '--auth=trust', '--encoding=UTF8', '--locale=C'])
  run('pg_ctl', ['-D', join(work, 'cluster'), '-l', join(work, 'postgres.log'), '-o', `-h 127.0.0.1 -p ${port} -c max_connections=20`, '-w', 'start'], { stdio: 'ignore' }); started = true
  query('create role anon; create role authenticated; create role service_role bypassrls;')
  for (const name of ['20261004090000_create_support_payment_ledger.sql', '20261211100000_commercial_foundations.sql', '20261212110000_profile_checkout_reservation.sql', '20261212120000_live_commerce_disabled.sql']) query(await readFile('supabase/migrations/' + name, 'utf8'))
  query(`select public.reserve_test_profile_checkout('${owner}');`)
  const meadow = query("select json_agg(p order by id)::text from public.support_payments p;")
  query(await readFile('supabase/migrations/20261212130000_english_garden_test_bundle.sql', 'utf8'))
  assert.equal(query("select json_agg(p order by id)::text from public.support_payments p;"), meadow)
  assert.equal(query("select live_qualified from public.commerce_offers where id='collection_english_garden_gbp';"), 'f')
  assert.equal(query('select checkout_enabled from public.commerce_live_control;'), 'f')
  checks.push('Migration preserves Meadow rows and leaves live product/control disabled')
  const permissions = JSON.parse(query("select json_build_object('anon',has_function_privilege('anon','public.reserve_test_collection_checkout(uuid,text)','execute'),'authenticated',has_function_privilege('authenticated','public.reserve_test_collection_checkout(uuid,text)','execute'),'service',has_function_privilege('service_role','public.reserve_test_collection_checkout(uuid,text)','execute'));"))
  assert.deepEqual(permissions, { anon: false, authenticated: false, service: true })
  assert.equal(query("select has_table_privilege('authenticated','public.commerce_offers','select');"), 'f')
  checks.push('Only service role can reserve; catalogue and ownership remain inaccessible to browser roles')
  const payments = (await Promise.all(Array.from({ length: 8 }, () => concurrent(reserve(owner))))).map(s => JSON.parse(s).payment)
  const id = payments[0].id
  assert.equal(new Set(payments.map(p => p.id)).size, 1); assert.equal(payments[0].amount_minor, 400)
  assert.equal(payments[0].offer_id, offer); assert.equal(payments[0].currency, 'GBP')
  checks.push('Eight concurrent connections reserve one canonical GBP 4 bundle payment')
  const second = JSON.parse(query(reserve(other))).payment
  assert.notEqual(second.id, id)
  assert.equal(JSON.parse(query(reserve(owner, 'profile_meadow_2_gbp'))).state, 'unavailable')
  checks.push('Accounts and products stay separate; Meadow cannot use the Garden reservation')
  query(`update public.support_payments set checkout_session_id='cs_test_garden',status='failed' where id='${id}';`)
  assert.equal(JSON.parse(query(reserve(owner))).payment.checkout_session_id, 'cs_test_garden')
  checks.push('Retry keeps the payment/session association rather than creating another checkout')
  const updating = concurrent(`begin;update public.support_payments set status='paid',paid_at=now() where id='${id}';select pg_sleep(.3);commit;`)
  await new Promise(r => setTimeout(r, 100)); const during = concurrent(reserve(owner)); await updating
  assert.equal(JSON.parse(await during).state, 'owned')
  assert.equal(query(`select count(*) from public.read_verified_cosmetic_entitlements('${owner}') where "productId"='collection-english-garden';`), '1')
  assert.equal(query(`select count(*) from public.read_verified_cosmetic_entitlements('${other}') where "productId"='collection-english-garden';`), '0')
  checks.push('Paid webhook race cannot create a second reservation; ownership is account-scoped')
  for (const status of ['partially_refunded', 'disputed', 'dispute_lost']) {
    query(`update public.support_payments set status='${status}' where id='${id}';`)
    assert.equal(JSON.parse(query(reserve(owner))).state, 'review')
    assert.equal(query(`select count(*) from public.read_verified_cosmetic_entitlements('${owner}') where "productId"='collection-english-garden';`), '0')
  }
  checks.push('Partial refunds and open/lost disputes remove the bundle and prevent another charge pending review')
  query(`update public.support_payments set status='initiated',paid_at=null,payment_intent_id=null where id='${id}';`)
  const event = (eventId, type, amount, object = 'ch_test') => `select public.record_verified_support_payment_event('${eventId}','test.fixture','${object}','${id}','${owner}','${type}',${amount},'GBP',now(),'pi_test_garden');`
  assert.equal(query(event('evt_paid', 'payment_succeeded', 400)), 't')
  assert.equal(query(event('evt_refund', 'refund_full', 400)), 't')
  assert.equal(query(event('evt_late', 'payment_succeeded', 400)), 't')
  assert.equal(query(event('evt_late', 'payment_succeeded', 400)), 'f')
  assert.equal(query(`select status from public.support_payments where id='${id}';`), 'refunded')
  assert.equal(query(`select count(*) from public.read_verified_cosmetic_entitlements('${owner}') where "productId"='collection-english-garden';`), '0')
  assert.notEqual(JSON.parse(query(reserve(owner))).payment.id, id)
  checks.push('Real ledger projection retains refund removal through late success/replay; a new purchase uses a new reservation')
  query(`update public.commerce_offers set qualified=false where id='${offer}';`)
  assert.equal(JSON.parse(query(reserve(other))).state, 'unavailable')
  checks.push('Withdrawing test qualification blocks checkout without removing free play')
  assert.equal(query('select count(*) from public.support_payments where provider_livemode;'), '0')
  assert.equal(query("select json_agg(p order by id)::text from public.support_payments p where offer_id='profile_meadow_2_gbp';"), meadow)
  checks.push('All existing Meadow financial rows remain exact; no live payment is created')
} finally {
  if (started) run('pg_ctl', ['-D', join(work, 'cluster'), '-m', 'fast', '-w', 'stop'], { stdio: 'ignore' })
  if (!work.startsWith(resolve(repository, 'node_modules/.tmp') + sep)) throw Error('Refusing cleanup outside isolated test area')
  await rm(work, { recursive: true, force: true, maxRetries: 30, retryDelay: 100 })
}
const migrationSha256 = createHash('sha256').update(await readFile('supabase/migrations/20261212130000_english_garden_test_bundle.sql')).digest('hex')
const report = { at: new Date().toISOString(), checks, migrationSha256, mode: 'Synthetic loopback PostgreSQL; eight independent connections', productionWritten: false, temporaryClusterStoppedAndRemoved: true }
await mkdir('planning/zenplay-2/evidence/english-garden-hosted-20261212', { recursive: true })
await writeFile('planning/zenplay-2/evidence/english-garden-hosted-20261212/reservation-db.json', JSON.stringify(report, null, 2) + '\n')
console.log(`PASS Garden database: ${checks.length} groups; temporary cluster stopped and removed`)
