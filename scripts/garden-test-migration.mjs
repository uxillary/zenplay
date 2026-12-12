// Default: read-only hosted preflight. A single named migration, never db push.
// --apply-approved=SHA256 is reserved for subsequent explicit owner approval.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { supabase, target } from './hosted-payment-tools.mjs'
const migration = '20261212130000_english_garden_test_bundle.sql'
const sql = await readFile('supabase/migrations/' + migration, 'utf8')
const sha256 = createHash('sha256').update(sql).digest('hex')
const args = process.argv.slice(2)
assert(args.length <= 1 && args.every(arg => /^--apply-approved=[a-f0-9]{64}$/.test(arg)), 'Unknown argument')
const apply = args.length === 1
if (apply) assert.equal(args[0], '--apply-approved=' + sha256, 'Migration changed since review')
assert.equal(target.supabaseProjectRef, 'lwdgvjyodnzmfcdrpsbl')
const output = 'planning/zenplay-2/evidence/english-garden-hosted-20261212/'
const proof = JSON.parse(await readFile(output + 'reservation-db.json', 'utf8'))
assert.equal(proof.migrationSha256, sha256, 'Run the local DB check for this exact migration first')
assert.equal(proof.productionWritten, false); assert(proof.checks.length >= 10)
const backup = JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/last-run.json', 'utf8'))
if (apply) {
  assert.equal(backup.status, 'complete'); assert.equal(backup.encrypted, true)
  assert.equal(backup.external?.status, 'verified'); assert.equal(backup.project, target.supabaseProjectRef)
  const age = Date.now() - Date.parse(backup.at)
  assert(age >= 0 && age <= 15 * 60 * 1000, 'Run the existing encrypted PC/HDD backup immediately before applying')
}
const { pgBin } = JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json', 'utf8'))
const dry = supabase(['db', 'dump', '--linked', '--project-ref', target.supabaseProjectRef, '--schema', 'public', '--dry-run', '--agent', 'no'])
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^PG/i.test(k))), PGSSLMODE: 'require', PGCONNECT_TIMEOUT: '20', PGOPTIONS: `-c statement_timeout=30000${apply ? '' : ' -c default_transaction_read_only=on'}` }
for (const name of ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD', 'PGDATABASE']) {
  const value = dry.match(new RegExp(`^export ${name}="([^\\n]*)"\\s*$`, 'm'))?.[1]
  assert(value && !/[\r\n]/.test(value)); env[name] = value.replace(/\\(["\\$`])/g, '$1')
}
assert(env.PGHOST.endsWith('.supabase.com')); assert.equal(env.PGDATABASE, 'postgres')
const query = statement => {
  const r = spawnSync(join(pgBin, 'psql.exe'), ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], { env, input: 'set role postgres; ' + statement, windowsHide: true, encoding: 'utf8', timeout: 120000 })
  if (r.status !== 0) throw Error('Garden migration/preflight failed; credentials and data output withheld')
  return r.stdout.trim()
}
const inventory = () => {
  const result = JSON.parse(query("select json_build_object('reservationInstalled',to_regprocedure('public.reserve_test_collection_checkout(uuid,text)') is not null,'gardenOfferRows',(select count(*) from public.commerce_offers where id='collection_english_garden_gbp'),'gardenPayments',(select count(*) from public.support_payments where offer_id='collection_english_garden_gbp'),'livePayments',(select count(*) from public.support_payments where provider_livemode),'liveControlInstalled',to_regclass('public.commerce_live_control') is not null,'paymentCount',(select count(*) from public.support_payments),'eventCount',(select count(*) from public.support_payment_events));"))
  result.liveCheckoutEnabled = result.liveControlInstalled ? query('select checkout_enabled from public.commerce_live_control;') === 't' : false
  return result
}
const before = inventory()
assert.equal(before.liveCheckoutEnabled, false, 'This operator is only for the pre-live test stage')
assert.equal(before.livePayments, 0)
if (apply && !before.reservationInstalled) {
  assert.equal(before.gardenOfferRows, 0); assert.equal(before.gardenPayments, 0)
  query(`begin;
create temp table garden_before as select
  (select md5(coalesce(string_agg(p::text,'' order by id),'')) from public.support_payments p) payments,
  (select md5(coalesce(string_agg(e::text,'' order by id),'')) from public.support_payment_events e) events,
  (select md5(coalesce(string_agg(u::text,'' order by id),'')) from auth.users u) users,
  (select md5(coalesce(string_agg(o::text,'' order by id),'')) from public.commerce_offers o where id<>'collection_english_garden_gbp') offers;
${sql}
do $$begin if exists(select 1 from garden_before where
 payments is distinct from (select md5(coalesce(string_agg(p::text,'' order by id),'')) from public.support_payments p)
 or events is distinct from (select md5(coalesce(string_agg(e::text,'' order by id),'')) from public.support_payment_events e)
 or users is distinct from (select md5(coalesce(string_agg(u::text,'' order by id),'')) from auth.users u)
 or offers is distinct from (select md5(coalesce(string_agg(o::text,'' order by id),'')) from public.commerce_offers o where id<>'collection_english_garden_gbp')) then
 raise exception 'existing account/financial/offer records changed'; end if;end$$;
insert into supabase_migrations.schema_migrations(version,name,statements)
values('20261212130000','english_garden_test_bundle',array['${sql.replaceAll("'", "''")}']);commit;`)
}
const after = inventory()
if (apply) {
  assert.equal(after.reservationInstalled, true); assert.equal(after.gardenOfferRows, 1)
  assert.equal(after.paymentCount, before.paymentCount); assert.equal(after.eventCount, before.eventCount)
  assert.equal(after.liveCheckoutEnabled, false)
}
const report = { at: new Date().toISOString(), migration, sha256, mode: apply ? 'Explicitly approved single migration' : 'Read-only hosted preflight; no DDL executed', applied: apply && !before.reservationInstalled, before, after, backup: { at: backup.at, status: backup.status, externalVerified: backup.external?.status === 'verified' }, liveCheckoutEnabled: false, paidServicesAdded: false }
await mkdir(output, { recursive: true }); await writeFile(output + (apply ? 'migration-applied.json' : 'migration-preflight.json'), JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
