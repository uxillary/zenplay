import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {database,inventorySql,output,projectRef,cloudflare} from './account-sync-rollout-tools.mjs'
assert.deepEqual(process.argv.slice(2),['--apply-approved'])
const preflight=JSON.parse(await readFile(output+'/preflight.json','utf8'))
assert.equal((await cloudflare()).canonical_deployment.id,preflight.deploymentId)
const backup=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/last-run.json','utf8'))
const restore=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/last-restore-check.json','utf8'))
assert.equal(backup.status,'complete');assert.equal(backup.external.status,'verified');assert.equal(backup.project,projectRef)
assert.equal(restore.passed,true);assert.equal(restore.backup,backup.backup);assert.equal(restore.restoredFrom,'external-HDD')
assert(Date.now()-Date.parse(backup.at)<15*60*1000,'Refresh backup before applying')
const proof=JSON.parse(await readFile('planning/zenplay-2/evidence/zp09-supabase-20261214/verification.json','utf8'));assert.equal(proof.passed,true);assert.equal(proof.databaseAssertions,19)
const path='supabase/migrations/20261211090000_player_continuity.sql',sql=await readFile(path,'utf8'),sha256=createHash('sha256').update(sql).digest('hex')
const query=await database(false),before=JSON.parse(query(inventorySql))
assert.equal(before.continuityInstalled,false);assert.equal(before.migrationRecorded,false);assert.equal(before.syncFunctionInstalled,false)
assert.deepEqual(before.liveControls,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false})
const tables=['auth.users','public.private_profiles','public.support_payments','public.support_payment_events','public.commerce_offers','public.commerce_live_control','public.profile_star_control','public.profile_star_order_contracts','public.profile_star_purchase_confirmations']
const digest=t=>`(select md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),'')) from ${t} t)`
query(`begin isolation level repeatable read;create temp table sync_before as select ${tables.map((t,i)=>digest(t)+' f'+i).join(',')};${sql}
do $$begin if exists(select 1 from sync_before where ${tables.map((t,i)=>'f'+i+' is distinct from '+digest(t)).join(' or ')}) then raise exception 'Existing data changed';end if;end$$;
insert into supabase_migrations.schema_migrations(version,name,statements) values('20261211090000','player_continuity',array['${sql.replaceAll("'","''")}']);commit;`)
const after=JSON.parse(query(inventorySql));assert(after.continuityInstalled&&after.syncFunctionInstalled&&after.migrationRecorded);assert.equal(after.livePayments,0)
const report={at:new Date().toISOString(),path,sha256,approvedByOwner:true,backup:backup.backup,restoreVerified:true,before,after,existingRecordFingerprintsPreserved:true,onlyOneMigrationApplied:true}
await writeFile(output+'/migration-applied.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
