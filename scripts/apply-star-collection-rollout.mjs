// Executes only the owner-approved frozen collection snapshot; never opens sales.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { supabase, target } from './hosted-payment-tools.mjs'
const approved='62c6926103e4582819ce33f62d0dfc77e1cd5130a887fce03e06b44f434239e9'
assert.deepEqual(process.argv.slice(2),['--apply-approved='+approved])
assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
const evidence='planning/zenplay-2/evidence/star-collection-hosted-20261214'
await mkdir(evidence,{recursive:true})
const manifest=JSON.parse(await readFile('planning/zenplay-2/evidence/star-sales-preparation-20261214/rollout-candidate.json','utf8'))
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(manifest.snapshotSha256,approved)
assert.equal(sha(JSON.stringify(manifest.sourceSha256)),approved)
assert.equal(manifest.migrationSha256,'5dcfdd385c1db48ba29a43b1c2145e6653fa81630caadc845150b6ba84d6db5e')
for(const [path,hash] of Object.entries(manifest.sourceSha256)){
 assert(!path.includes('..'));assert.equal(sha(await readFile(join(manifest.snapshot,path))),hash,'Frozen source changed: '+path)
}
const backup=JSON.parse(await readFile(join(process.env.LOCALAPPDATA,'ZenPlayBackup/last-run.json'),'utf8'))
assert.equal(backup.status,'complete');assert.equal(backup.encrypted,true);assert.equal(backup.external?.status,'verified');assert.equal(backup.project,target.supabaseProjectRef)
const age=Date.now()-Date.parse(backup.at);assert(age>=0&&age<15*60*1000,'Fresh verified PC/E: backup required')
await writeFile(evidence+'/backup-before.json',JSON.stringify(backup,null,2)+'\n')
const {pgBin}=JSON.parse(await readFile(join(process.env.LOCALAPPDATA,'ZenPlayBackup/settings.json'),'utf8'))
const dry=supabase(['db','dump','--linked','--project-ref',target.supabaseProjectRef,'--schema','public','--dry-run','--agent','no'])
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGSSLMODE:'require',PGCONNECT_TIMEOUT:'20',PGOPTIONS:'-c statement_timeout=60000'}
for(const name of ['PGHOST','PGPORT','PGUSER','PGPASSWORD','PGDATABASE']){
 const value=dry.match(new RegExp(`^export ${name}="([^\\n]*)"\\s*$`,'m'))?.[1]
 assert(value&&!/[\r\n]/.test(value));env[name]=value.replace(/\\(["\\$`])/g,'$1')
}
assert(env.PGHOST.endsWith('.supabase.com'));assert.equal(env.PGDATABASE,'postgres')
const query=sql=>{
 const r=spawnSync(join(pgBin,'psql.exe'),['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:'set role postgres; '+sql,windowsHide:true,encoding:'utf8',timeout:120000})
 if(r.status!==0)throw Error('Collection migration/query failed; private provider output withheld')
 return r.stdout.trim()
}
const inventory=()=>JSON.parse(query(`select json_build_object(
 'installed',to_regprocedure('public.reserve_profile_star_collection_checkout(uuid,boolean,text,integer)') is not null,
 'registered',exists(select 1 from supabase_migrations.schema_migrations where version='20261214110000'),
 'payments',(select count(*) from public.support_payments),'events',(select count(*) from public.support_payment_events),
 'confirmations',(select count(*) from public.profile_star_purchase_confirmations),
 'livePayments',(select count(*) from public.support_payments where provider_livemode),
 'unfinishedStars',(select count(*) from public.support_payments where offer_id='profile_star_2_gbp' and status in ('initiated','failed')),
 'global',(select row_to_json(c) from (select checkout_enabled,policies_ready,contract_delivery_ready from public.commerce_live_control)c),
 'stars',(select row_to_json(c) from (select test_checkout_enabled,live_checkout_enabled,test_terms_version,live_terms_version from public.profile_star_control)c),
 'qualified',(select count(*) from public.commerce_offers where live_qualified));`))
const assertOff=value=>{
 assert.equal(value.livePayments,0);assert.equal(value.qualified,0)
 assert.deepEqual(value.global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
 assert.equal(value.stars.test_checkout_enabled,false);assert.equal(value.stars.live_checkout_enabled,false)
}
const before=inventory();assertOff(before);assert.equal(before.unfinishedStars,0)
assert.equal(before.installed,before.registered,'Unexpected partial schema state')
await writeFile(evidence+'/migration-preflight.json',JSON.stringify({at:new Date().toISOString(),before,snapshotSha256:approved},null,2)+'\n')
if(!before.installed){
 assert.equal(before.stars.test_terms_version,'profile-stars-test-gbp2-20261214-v1')
 query(await readFile(join(manifest.snapshot,'apply-collection.sql'),'utf8'))
} else {
 assert.equal(query("select statements[1] from supabase_migrations.schema_migrations where version='20261214110000';"),
  (await readFile(join(manifest.snapshot,'supabase/migrations',manifest.migration),'utf8')).trim())
}
const after=inventory();assertOff(after);assert(after.installed&&after.registered)
for(const field of ['payments','events','confirmations','unfinishedStars'])assert.equal(after[field],before[field])
assert.equal(after.stars.test_terms_version,'profile-stars-test-gbp2-20261214-v2')
assert.equal(after.stars.live_terms_version,'profile-stars-live-gbp2-20261214-v2')
await writeFile(evidence+'/migration-applied.json',JSON.stringify({at:new Date().toISOString(),migration:manifest.migration,sha256:manifest.migrationSha256,snapshotSha256:approved,applied:!before.installed,before,after,historicalFactsPreservedInTransaction:true},null,2)+'\n')
console.log('PASS exact collection migration, historical fingerprints and disabled controls')
const deployed=[]
for(const name of manifest.functions){
 supabase(['functions','deploy',name,'--project-ref',target.supabaseProjectRef,'--workdir',resolve(manifest.snapshot),'--use-api',...(name.includes('webhook')?['--no-verify-jwt']:[])])
 deployed.push(name)
 await writeFile(evidence+'/functions-deployed.json',JSON.stringify({at:new Date().toISOString(),snapshotSha256:approved,functions:deployed,completed:deployed.length===6,liveCheckoutEnabled:false,serverSecretsChanged:false},null,2)+'\n')
 console.log('Deployed approved function: '+name)
}
assertOff(inventory())
console.log('PASS six frozen payment functions deployed; all sales switches remain OFF')
