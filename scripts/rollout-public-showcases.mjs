import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { database } from './account-sync-rollout-tools.mjs'
import { supabase, target, setServerSecrets } from './hosted-payment-tools.mjs'
const action = process.argv[2] ?? 'preflight'
assert(['preflight','apply','deploy','enable'].includes(action))
assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
const output='planning/zenplay-2/evidence/showcase-hosted-20261214'
await mkdir(output,{recursive:true})
const frozen=resolve('planning/zenplay-2/evidence/profile-hub-20261214/backend-candidate')
const manifest=JSON.parse(await readFile(frozen+'/manifest.json','utf8'))
const sha=b=>createHash('sha256').update(b).digest('hex')
for(const file of manifest)assert.equal(sha(await readFile(frozen+'/'+file.path)),file.sha256)
const path='supabase/migrations/20261214160000_public_collection_showcases.sql'
const migration=await readFile(frozen+'/'+path,'utf8')
assert.equal(sha(migration),'095bd9750c16af86d30de928ef21fe576114b8675e0d80c1cc1ef32ebddcb5ab')
const q=await database(action==='preflight')
const inspect=()=>JSON.parse(q(`select json_build_object('installed',to_regclass('public.profile_showcases') is not null,'registered',exists(select 1 from supabase_migrations.schema_migrations where version='20261214160000'),'payments',(select count(*) from public.support_payments),'events',(select count(*) from public.support_payment_events),'livePayments',(select count(*) from public.support_payments where provider_livemode),'controls',(select row_to_json(c) from(select checkout_enabled,policies_ready,contract_delivery_ready from public.commerce_live_control)c),'starControls',(select row_to_json(c) from(select test_checkout_enabled,live_checkout_enabled from public.profile_star_control)c));`))
const before=inspect();assert.equal(before.livePayments,0)
assert.deepEqual(before.controls,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
assert.deepEqual(before.starControls,{test_checkout_enabled:false,live_checkout_enabled:false})
await writeFile(output+'/preflight.json',JSON.stringify({at:new Date().toISOString(),before},null,2))
console.log(JSON.stringify({action,before}))
if(action==='apply'){
 const backup=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/last-run.json','utf8'))
 assert.equal(backup.status,'complete');assert.equal(backup.encrypted,true);assert.equal(backup.external?.status,'verified');assert.equal(backup.project,target.supabaseProjectRef)
 assert(Date.now()-Date.parse(backup.at)<15*60*1000,'Fresh existing verified recovery point required')
 await writeFile(output+'/existing-backup.json',JSON.stringify(backup,null,2))
 assert.equal(before.installed,before.registered,'Partial schema needs investigation')
 if(!before.installed){
  const protectedTables=['private_profiles','player_continuity','support_payments','support_payment_events','profile_star_purchase_confirmations']
  const fingerprints=`jsonb_build_object(${protectedTables.map(table=>`'${table}',(select md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),'')) from public.${table} t)`).join(',')})`
  const body=migration.replace(/^--.*\n/gm,'').trim().replace(/^begin;/i,'').replace(/commit;\s*$/i,'')
  const quoted=migration.replaceAll("'","''")
  q(`begin isolation level repeatable read; create temp table showcase_preserved as select ${fingerprints} as value; ${body} do $guard$ begin if (select value from showcase_preserved) is distinct from ${fingerprints} then raise exception 'Existing rows changed';end if;end $guard$; insert into supabase_migrations.schema_migrations(version,name,statements) values('20261214160000','public_collection_showcases',array['${quoted}']); commit;`)
 }
 const after=inspect();assert(after.installed&&after.registered)
 for(const field of ['payments','events','livePayments','controls','starControls'])assert.deepEqual(after[field],before[field])
 await writeFile(output+'/migration.json',JSON.stringify({at:new Date().toISOString(),sha256:sha(migration),before,after,existingRowsPreserved:true,backupReused:true},null,2));console.log('PASS isolated showcase migration and historical preservation')
}
if(action==='deploy'){
 assert(before.installed&&before.registered)
 await setServerSecrets({ZENPLAY_PUBLIC_SHOWCASES_ENABLED:'false'})
 supabase(['functions','deploy','profile-showcase','--project-ref',target.supabaseProjectRef,'--workdir',frozen,'--use-api','--no-verify-jwt'])
 await writeFile(output+'/backend.json',JSON.stringify({at:new Date().toISOString(),function:'profile-showcase',enabled:false,source:manifest},null,2));console.log('PASS frozen showcase function deployed disabled')
}
if(action==='enable'){
 assert(before.installed&&before.registered)
 await setServerSecrets({ZENPLAY_PUBLIC_SHOWCASES_ENABLED:'true'})
 await writeFile(output+'/enabled.json',JSON.stringify({at:new Date().toISOString(),enabled:true,livePayments:before.livePayments,checkoutControls:before.controls},null,2));console.log('Enabled owner-approved opt-in showcases; checkout unchanged')
}
