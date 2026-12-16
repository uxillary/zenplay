// Disposable local PostgreSQL cluster. No remote connection, credentials or hosted writes.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises'
import { resolve, join, sep } from 'node:path'
import { createServer } from 'node:net'
import { createHash } from 'node:crypto'
const output = 'planning/zenplay-2/evidence/profile-hub-20261214/'
await mkdir(output, { recursive: true })
const work = resolve('node_modules/.tmp/profile-showcase-' + crypto.randomUUID())
const { pgBin } = JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json', 'utf8'))
const run = (name, args, options = {}) => { const result = spawnSync(join(pgBin, name + '.exe'), args, { encoding: 'utf8', windowsHide: true, ...options }); if (result.status !== 0) throw Error(name + ': ' + (result.stderr ?? '').slice(0, 600)); return (result.stdout ?? '').trim() }
await mkdir(work, { recursive: true })
const listener = createServer(); await new Promise(done => listener.listen(0, '127.0.0.1', done)); const port = listener.address().port; await new Promise(done => listener.close(done))
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key))), PGHOST: '127.0.0.1', PGPORT: String(port), PGUSER: 'postgres', PGDATABASE: 'postgres', PGSSLMODE: 'disable' }
const query = sql => run('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], { env, input: sql })
const owner = '00000000-0000-4000-8000-000000000001', other = '00000000-0000-4000-8000-000000000002'
const migration = await readFile('supabase/migrations/20261214160000_public_collection_showcases.sql', 'utf8')
const checks = []; let started = false
try {
  run('initdb', ['-D', join(work, 'cluster'), '-U', 'postgres', '--auth=trust', '--encoding=UTF8', '--locale=C'])
  run('pg_ctl', ['-D', join(work, 'cluster'), '-l', join(work, 'postgres.log'), '-o', `-h 127.0.0.1 -p ${port} -c max_connections=10`, '-w', 'start'], { stdio: 'ignore' }); started = true
  query(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); insert into auth.users values('${owner}'),('${other}'); create table public.private_profiles(id uuid primary key,display_name text); insert into public.private_profiles values('${owner}','Private name'),('${other}','Other private name');`)
  query(migration)
  assert.equal(query('select count(*) from public.profile_showcases;'), '0')
  assert.equal(query('select count(*) from public.private_profiles;'), '2')
  for (const role of ['anon', 'authenticated']) {
    assert.equal(query(`select has_table_privilege('${role}','public.profile_showcases','select');`), 'f')
    assert.equal(query(`select has_function_privilege('${role}','public.publish_collection_showcase(uuid,text,boolean,boolean,text)','execute');`), 'f')
    assert.throws(() => query(`set role ${role}; select * from public.profile_showcases;`), /permission denied/)
  }
  checks.push('Migration creates no public profiles; existing private profiles stay exact; anonymous and signed-in clients have no table/RPC access')
  const publish = (id, name) => query(`set role service_role; select slug from public.publish_collection_showcase('${id}','${name}',true,true,'emerald');`)
  const slug = publish(owner, 'Public name'), second = publish(other, 'Other public name')
  assert.match(slug, /^[a-f0-9]{24}$/); assert.notEqual(slug, second)
  assert.equal(publish(owner, 'New public name'), slug)
  assert.equal(query(`select display_name||':'||consent_version from public.profile_showcases where account_id='${owner}';`), 'New public name:2026-12-14-v1')
  assert.equal(query(`select display_name from public.private_profiles where id='${owner}';`), 'Private name')
  checks.push('Service publication stores explicit consent and independent pseudonym; opaque links remain stable and account-specific')
  query(`set role service_role; update public.profile_showcases set published=false where account_id='${owner}';`)
  assert.equal(query(`select count(*) from public.profile_showcases where published and not suspended;`), '1')
  query(`update public.profile_showcases set suspended=true where account_id='${owner}';`)
  publish(owner, 'Still suspended')
  assert.equal(query(`select count(*) from public.profile_showcases where account_id='${owner}' and published and not suspended;`), '0')
  checks.push('Unpublishing affects only the owner; republishing cannot clear administrative suspension')
  query(`delete from auth.users where id='${owner}';`)
  assert.equal(query(`select count(*) from public.profile_showcases where account_id='${owner}';`), '0')
  assert.equal(query(`select count(*) from public.profile_showcases where account_id='${other}';`), '1')
  checks.push('Account deletion cascades to its showcase while preserving other accounts')
} finally {
  if (started) run('pg_ctl', ['-D', join(work, 'cluster'), '-m', 'fast', '-w', 'stop'], { stdio: 'ignore' })
  if (!work.startsWith(resolve('node_modules/.tmp') + sep)) throw Error('Unsafe cleanup target')
  await rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
}
const report = { checks, migrationSha256: createHash('sha256').update(migration).digest('hex'), localOnly: true, productionWritten: false, temporaryClusterRemoved: true }
await writeFile(output + 'database.json', JSON.stringify(report, null, 2)); console.log(JSON.stringify(report))
