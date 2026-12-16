// Disposable loopback PostgreSQL only; never accepts a remote connection.
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {createServer} from 'node:net'
import {createHash} from 'node:crypto'
import {collectionRolloutSQL} from './star-collection-rollout-sql.mjs'
const output=process.env.ZENPLAY_STAR_DB_EVIDENCE || 'planning/zenplay-2/evidence/profile-stars-collection-20261214/'
await mkdir(output,{recursive:true})
const work=resolve('node_modules/.tmp/star-collection-'+crypto.randomUUID())
const {pgBin}=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json','utf8'))
const run=(name,args,options={})=>{const r=spawnSync(join(pgBin,name+'.exe'),args,{encoding:'utf8',windowsHide:true,...options});if(r.status!==0)throw Error(name+' failed: '+(r.stderr??'').slice(0,600));return (r.stdout??'').trim()}
await mkdir(work,{recursive:true})
const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r))
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGDATABASE:'postgres',PGSSLMODE:'disable'}
const args=['-X','-qAt','-v','ON_ERROR_STOP=1']
const query=sql=>run('psql',args,{env,input:sql})
const concurrent=sql=>new Promise((resolve,reject)=>{const child=spawn(join(pgBin,'psql.exe'),args,{env,windowsHide:true});let output='',error='';child.stdout.on('data',b=>{output+=b});child.stderr.on('data',b=>{error+=b});child.on('error',reject);child.on('exit',code=>code===0?resolve(output.trim()):reject(Error(error)));child.stdin.end(sql)})
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002'
const checks=[];let started=false
try {
 run('initdb',['-D',join(work,'cluster'),'-U','postgres','--auth=trust','--encoding=UTF8','--locale=C'])
 run('pg_ctl',['-D',join(work,'cluster'),'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -c max_connections=20`,'-w','start'],{stdio:'ignore'});started=true
 query('create role anon;create role authenticated;create role service_role bypassrls;')
 for(const name of ['20261004090000_create_support_payment_ledger.sql','20261211100000_commercial_foundations.sql','20261212110000_profile_checkout_reservation.sql','20261212120000_live_commerce_disabled.sql','20261214090000_profile_star_quantity.sql','20261214100000_profile_star_confirmations.sql'])query(await readFile('supabase/migrations/'+name,'utf8'))
 const event=(id,key,type='payment_succeeded',amount=200,live=false,obj='fixture',time='2026-12-14 12:00:00+00')=>query(`select public.${live?'record_verified_live_payment_event':'record_verified_support_payment_event'}('${key}','fixture','${obj}','${id}','${owner}','${type}',${amount},'GBP','${time}','pi_${id.replaceAll('-','')}');`)
 const count=(live=false,id=owner)=>Number(query(`select public.read_profile_star_count('${id}',${live});`))
 const associate=(id,live=false)=>query(`update public.support_payments set checkout_session_id='cs_${live?'live':'test'}_${id.replaceAll('-','')}' where id='${id}';`)
 query('update public.profile_star_control set test_checkout_enabled=true;')
 const old=JSON.parse(query(`select public.reserve_profile_star_checkout('${owner}',false,'profile-stars-test-gbp2-20261214-v1');`)).payment.id
 associate(old);event(old,'evt_old')
 const frozenOld=query(`select confirmation_sha256 from public.profile_star_purchase_confirmations where payment_id='${old}';`)
 query('update public.profile_star_control set test_checkout_enabled=false;')
 query('create schema supabase_migrations;create table supabase_migrations.schema_migrations(version text primary key,name text,statements text[]);')
 const migration=await readFile('supabase/migrations/20261214110000_profile_star_collection.sql','utf8')
 assert.throws(()=>query(collectionRolloutSQL(migration+`\nupdate public.support_payments set created_at=created_at+interval '1 second' where id='${old}';`,{registerMigration:true})),/Historical financial\/account\/catalogue facts changed/)
 assert.equal(query("select to_regprocedure('public.reserve_profile_star_collection_checkout(uuid,boolean,text,integer)') is null;"),'t')
 assert.equal(query('select count(*) from supabase_migrations.schema_migrations;'),'0')
 query(collectionRolloutSQL(migration,{registerMigration:true}))
 assert.equal(query("select name from supabase_migrations.schema_migrations where version='20261214110000';"),'profile_star_collection')
 checks.push('Exact rollout transaction rejects a changed historical payment and rolls back all DDL/registration; correct migration registers once')
 const reserve=(qty=5,live=false,id=owner)=>`select public.reserve_profile_star_collection_checkout('${id}',${live},'profile-stars-${live?'live':'test'}-gbp2-20261214-v2',${qty});`
 assert.equal(JSON.parse(query(reserve())).state,'unavailable');assert.equal(count(),1)
 assert.equal(query(`select confirmation_sha256 from public.profile_star_purchase_confirmations where payment_id='${old}';`),frozenOld)
 assert.equal(query("select has_function_privilege('authenticated','public.reserve_profile_star_collection_checkout(uuid,boolean,text,integer)','execute');"),'f')
 checks.push('Additive migration keeps sales OFF, old ownership and frozen confirmations intact, new reservation service-only')
 query('update public.profile_star_control set test_checkout_enabled=true;')
 const rows=await Promise.all(Array.from({length:8},()=>concurrent(reserve()))),first=JSON.parse(rows[0]).payment.id
 assert.equal(new Set(rows.map(row=>JSON.parse(row).payment.id)).size,1)
 assert.equal(JSON.parse(query(reserve(3))).state,'review')
 assert.equal(Number(query(`select quantity from public.profile_star_order_contracts where payment_id='${first}';`)),5)
 associate(first);event(first,'evt_five','payment_succeeded',1000);assert.equal(count(),6)
 const frozen=query(`select confirmation_text from public.profile_star_purchase_confirmations where payment_id='${first}';`)
 assert.match(frozen,/Quantity: 5 stars/);assert.match(frozen,/Total paid: GBP 10.00/)
 event(first,'evt_five','payment_succeeded',1000);assert.equal(count(),6)
 checks.push('Eight concurrent requests share one five-star order; different quantity needs review; success adds five and freezes the correct confirmation')
 event(first,'evt_refund_200','refund_partial',200);assert.equal(count(),5)
 event(first,'evt_refund_201','refund_partial',201);assert.equal(count(),4)
 event(first,'evt_refund_late','refund_partial',100);assert.equal(count(),4)
 event(first,'evt_success_late','payment_succeeded',1000);assert.equal(count(),4)
 event(first,'evt_dispute','dispute_opened',1000,false,'dispute_one');assert.equal(count(),1)
 event(first,'evt_dispute_won','dispute_won',1000,false,'dispute_one','2026-12-14 13:00:00+00');assert.equal(count(),4)
 assert.equal(query(`select confirmation_text from public.profile_star_purchase_confirmations where payment_id='${first}';`),frozen)
 checks.push('Cumulative fractional refunds remove rounded units; stale/duplicate facts cannot restore them; won dispute restores unrefunded units only')
 const second=JSON.parse(query(reserve(3))).payment.id;associate(second)
 event(second,'evt_refund_first','refund_partial',200);assert.equal(count(),4)
 event(second,'evt_success_after_refund','payment_succeeded',600);assert.equal(count(),6)
 checks.push('Refund-before-success freezes confirmation and grants only two unrefunded stars')
 assert.throws(()=>query(reserve(0)));assert.throws(()=>query(reserve(26)))
 assert.throws(()=>query(`update public.profile_star_order_contracts set quantity=1 where payment_id='${first}';`))
 assert.throws(()=>query("insert into public.support_payments(account_id,offer_id,amount_minor,currency) values(null,'support_2_gbp',400,'GBP');"))
 assert.throws(()=>query("insert into public.support_payments(account_id,offer_id,amount_minor,currency) values(null,'profile_star_2_gbp',201,'GBP');"))
 assert.equal(count(false,other),0);assert.equal(count(true),0)
 checks.push('Quantity limits, other fixed-price offers, immutable contracts, account and mode isolation enforced in PostgreSQL')
 query("update public.commerce_live_control set checkout_enabled=true,policies_ready=true,contract_delivery_ready=true;update public.profile_star_control set live_checkout_enabled=true;update public.commerce_offers set live_qualified=true where id='profile_star_2_gbp';")
 const live=JSON.parse(query(reserve(25,true))).payment.id;associate(live,true);event(live,'evt_live25','payment_succeeded',5000,true);assert.equal(count(true),25)
 query('update public.profile_star_control set live_checkout_enabled=false,test_checkout_enabled=false;')
 event(live,'evt_live_refund','refund_full',5000,true);assert.equal(count(true),0)
 checks.push('Synthetic 25-star live order and refund remain isolated; closing checkout preserves financial event processing')
} finally {
 if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop'],{stdio:'ignore'})
 if(!work.startsWith(resolve('node_modules/.tmp')+sep))throw Error('Unsafe cleanup target')
 await rm(work,{recursive:true,force:true,maxRetries:10,retryDelay:100})
}
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const report={at:new Date().toISOString(),migrationSha256:hash(await readFile('supabase/migrations/20261214110000_profile_star_collection.sql')),rolloutGuardSha256:hash(await readFile('scripts/star-collection-rollout-sql.mjs')),checks,localSyntheticDatabaseOnly:true,productionWritten:false,realProviderCalls:0,temporaryClusterStoppedAndRemoved:true}
await writeFile(output+'database.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
