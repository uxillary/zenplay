// Disposable loopback PostgreSQL only. No production connection is accepted.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {createServer} from 'node:net'
const output='planning/zenplay-2/evidence/star-confirmation-20261214/'
await mkdir(output,{recursive:true})
const work=resolve('node_modules/.tmp/star-confirmation-'+crypto.randomUUID())
assert(work.startsWith(resolve('node_modules/.tmp')+sep))
const {pgBin}=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json','utf8'))
const run=(name,args,options={})=>{const r=spawnSync(join(pgBin,name+'.exe'),args,{encoding:'utf8',windowsHide:true,...options});if(r.status!==0)throw Error(name+' failed: '+(r.stderr??'').slice(0,500));return (r.stdout??'').trim()}
await mkdir(work,{recursive:true})
const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r))
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGDATABASE:'postgres',PGSSLMODE:'disable'}
const query=sql=>run('psql',['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:sql})
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002'
const migration='20261214100000_profile_star_confirmations.sql',sql=await readFile('supabase/migrations/'+migration,'utf8')
const checks=[];let started=false
try{
 run('initdb',['-D',join(work,'cluster'),'-U','postgres','--auth=trust','--encoding=UTF8','--locale=C'])
 run('pg_ctl',['-D',join(work,'cluster'),'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port}`,'-w','start'],{stdio:'ignore'});started=true
 query('create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);')
 for(const name of ['20261004090000_create_support_payment_ledger.sql','20261211100000_commercial_foundations.sql','20261212090000_payment_retention.sql','20261212110000_profile_checkout_reservation.sql','20261212120000_live_commerce_disabled.sql','20261214090000_profile_star_quantity.sql'])query(await readFile('supabase/migrations/'+name,'utf8'))
 query('update public.profile_star_control set test_checkout_enabled=true;')
 const reserve=(live=false)=>{const p=JSON.parse(query(`select public.reserve_profile_star_checkout('${owner}',${live},'profile-stars-${live?'live':'test'}-gbp2-20261214-v1');`)).payment;assert(p);query(`update public.support_payments set checkout_session_id='cs_${live?'live':'test'}_${p.id.replaceAll('-','')}' where id='${p.id}';`);return p.id}
 const event=(id,key,type='payment_succeeded',live=false)=>query(`select public.${live?'record_verified_live_payment_event':'record_verified_support_payment_event'}('${key}','fixture','fixture','${id}','${owner}','${type}',200,'GBP',now(),'pi_${id.replaceAll('-','')}');`)
 const count=(live=false)=>Number(query(`select public.read_profile_star_count('${owner}',${live});`))
 const old=reserve();event(old,'evt_before_confirmation')
 const fingerprint=()=>query("select md5((select jsonb_agg(p order by id)::text from public.support_payments p)||(select jsonb_agg(e order by id)::text from public.support_payment_events e));")
 const before=fingerprint();query(sql);assert.equal(fingerprint(),before)
 assert.equal(query(`select issue_kind from public.profile_star_purchase_confirmations where payment_id='${old}';`),'historical_copy')
 checks.push('Migration preserves existing financial facts and accepted contracts; old copies are honestly labelled historical')
 const id=reserve();event(id,'evt_new_confirmation');assert.equal(count(),2)
 const frozen=()=>JSON.parse(query(`select row_to_json(f) from public.profile_star_purchase_confirmations f where payment_id='${id}';`))
 const f=frozen();assert.equal(f.issue_kind,'at_payment');assert.match(f.confirmation_text,/Quantity: 1 star/);assert.match(f.confirmation_text,/Total paid: GBP 2.00/)
 assert.match(f.confirmation_text,/COMPLETE ACCEPTED PURCHASE CONTRACT/);assert.match(f.confirmation_text,/Cancellation rights waived: no/)
 assert.equal(f.confirmation_sha256,createHash('sha256').update(f.confirmation_text).digest('hex'))
 checks.push('A verified payment atomically freezes the full confirmation before the star count can increase')
 event(id,'evt_new_confirmation');event(id,'evt_confirmation_refund','refund_full');assert.equal(count(),1);assert.deepEqual(frozen(),f)
 assert.throws(()=>query(`update public.profile_star_purchase_confirmations set confirmation_text='edited' where payment_id='${id}';`))
 checks.push('Duplicate events, refunds and attempted edits cannot replace the original confirmation')
 const broken=reserve();query(`delete from public.profile_star_order_contracts where payment_id='${broken}';`)
 assert.throws(()=>event(broken,'evt_broken_confirmation'))
 assert.equal(query(`select status from public.support_payments where id='${broken}';`),'initiated')
 assert.equal(query("select count(*) from public.support_payment_events where provider_event_id='evt_broken_confirmation';"),'0')
 query(`insert into public.profile_star_order_contracts(payment_id,terms_version,terms_sha256,terms_text) select '${broken}',test_terms_version,test_terms_sha256,test_terms_text from public.profile_star_control;`)
 event(broken,'evt_broken_confirmation');assert.equal(count(),2)
 checks.push('A confirmation failure rolls back the financial projection and grants no star; the same signed event can safely retry')
 assert.equal(query("select has_table_privilege('authenticated','public.profile_star_purchase_confirmations','select');"),'f')
 assert.equal(query("select has_function_privilege('anon','public.freeze_profile_star_confirmation(uuid,boolean)','execute');"),'f')
 assert.equal(query(`select count(*) from public.read_profile_star_confirmed_orders('${other}',false,'${id}');`),'0')
 assert.equal(query(`select count(*) from public.read_profile_star_confirmed_orders('${owner}',true,'${id}');`),'0')
 assert.equal(query(`select count(*) from public.read_profile_star_confirmed_orders('${owner}',false,'${id}');`),'1')
 checks.push('Confirmation access is service-only and scoped to authenticated account plus provider mode, including old-order lookup')
 query("update public.commerce_live_control set checkout_enabled=true,policies_ready=true,contract_delivery_ready=true;update public.profile_star_control set live_checkout_enabled=true;update public.commerce_offers set live_qualified=true where id='profile_star_2_gbp';")
 const live=reserve(true);event(live,'evt_live_confirmation','payment_succeeded',true);assert.equal(count(true),1)
 assert(!query(`select confirmation_text from public.profile_star_purchase_confirmations where payment_id='${live}';`).startsWith('TEST ONLY'))
 assert.throws(()=>event(live,'evt_wrong_confirmation_mode'))
 query('update public.commerce_live_control set checkout_enabled=false,policies_ready=false,contract_delivery_ready=false;update public.profile_star_control set live_checkout_enabled=false,test_checkout_enabled=false;')
 assert.equal(query(`select count(*) from public.read_profile_star_confirmed_orders('${owner}',true,'${live}');`),'1')
 checks.push('Synthetic live/test copies remain separate; disabling checkout preserves existing confirmation access')
 query(`update public.support_payments set account_id=null where id='${id}';`)
 assert.equal(query(`select count(*) from public.read_profile_star_confirmed_orders('${owner}',false,'${id}');`),'0')
 assert(!f.confirmation_text.includes(owner))
 // Seed an aged synthetic order to exercise the real 30-day cleanup, rather
 // than weakening the immutable event guard to change a fresh event's age.
 query('update public.profile_star_control set test_checkout_enabled=true;')
 const aged=reserve();query(`update public.support_payments set status='paid',payment_intent_id='pi_aged_confirmation_fixture',created_at=now()-interval '31 days',updated_at=now()-interval '31 days',paid_at=now()-interval '31 days',retention_test_cleanup_after=now()-interval '1 day' where id='${aged}';`)
 assert.equal(query(`select count(*) from public.profile_star_purchase_confirmations where payment_id='${aged}';`),'1')
 query('select public.run_commerce_retention(false,200,true);')
 assert.equal(query(`select count(*) from public.profile_star_purchase_confirmations where payment_id='${aged}';`),'1','Provider review must block cleanup')
 query(`update public.support_payments set retention_provider_reviewed_at=now() where id='${aged}';`)
 query('select public.run_commerce_retention(false,200,true);')
 assert.equal(query(`select count(*) from public.profile_star_purchase_confirmations where payment_id='${aged}';`),'0')
 checks.push('Account unlinking removes access without retaining buyer identity in the copy; approved payment deletion cascades to its confirmation')
 await writeFile(output+'synthetic-confirmation.txt',f.confirmation_text)
}finally{if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop']);await rm(work,{recursive:true,force:true,maxRetries:10,retryDelay:100})}
const report={at:new Date().toISOString(),migration,migrationSha256:createHash('sha256').update(sql).digest('hex'),checks,productionWritten:false,localSyntheticDatabaseOnly:true,realProviderCalls:0,temporaryClusterRemoved:true}
await writeFile(output+'database.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
