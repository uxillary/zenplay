// Synthetic local PostgreSQL only. No remote database/credential is accepted.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {createServer} from 'node:net'
const repository=process.cwd(),work=resolve('node_modules/.tmp/star-commerce-'+crypto.randomUUID())
const {pgBin}=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json','utf8'))
const exe=name=>join(pgBin,name+'.exe')
const run=(name,args,options={})=>{const r=spawnSync(exe(name),args,{encoding:'utf8',windowsHide:true,...options});if(r.status!==0)throw Error(`${name} failed: ${(r.stderr??'').slice(0,700)}`);return (r.stdout??'').trim()}
await mkdir(work,{recursive:true})
const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r))
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGDATABASE:'postgres',PGSSLMODE:'disable'}
const args=['-X','-qAt','-v','ON_ERROR_STOP=1']
const query=sql=>run('psql',args,{env,input:sql})
const concurrent=sql=>new Promise((resolve,reject)=>{const child=spawn(exe('psql'),args,{env,windowsHide:true});let output='',error='';child.stdout.on('data',b=>{output+=b});child.stderr.on('data',b=>{error+=b});child.on('error',reject);child.on('exit',code=>code===0?resolve(output.trim()):reject(Error(error)));child.stdin.end(sql)})
const owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',legacy='00000000-0000-4000-8000-000000000003'
let started=false;const checks=[]
try {
 run('initdb',['-D',join(work,'cluster'),'-U','postgres','--auth=trust','--encoding=UTF8','--locale=C'])
 run('pg_ctl',['-D',join(work,'cluster'),'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -c max_connections=20`,'-w','start'],{stdio:'ignore'});started=true
 query('create role anon;create role authenticated;create role service_role bypassrls;')
 for(const name of ['20261004090000_create_support_payment_ledger.sql','20261211100000_commercial_foundations.sql','20261212110000_profile_checkout_reservation.sql','20261212120000_live_commerce_disabled.sql','20261214090000_profile_star_quantity.sql'])query(await readFile('supabase/migrations/'+name,'utf8'))
 const terms=`profile-stars-test-gbp2-20261214-v1`,liveTerms='profile-stars-live-gbp2-20261214-v1'
 const reserve=(live=false,id=owner)=>`select public.reserve_profile_star_checkout('${id}',${live},'${live?liveTerms:terms}');`
 const count=(live=false,id=owner)=>Number(query(`select public.read_profile_star_count('${id}',${live});`))
 assert.equal(JSON.parse(query(reserve())).state,'unavailable');assert.equal(JSON.parse(query(reserve(true))).state,'unavailable');assert.equal(count(),0)
 assert.equal(query("select has_function_privilege('authenticated','public.reserve_profile_star_checkout(uuid,boolean,text)','execute');"),'f')
 assert.equal(query("select has_function_privilege('anon','public.read_profile_star_count(uuid,boolean)','execute');"),'f')
 assert.equal(query("select has_table_privilege('authenticated','public.profile_star_order_contracts','select');"),'f')
 checks.push('Migration preserves disabled checkout; browser roles cannot reserve, count or read contracts directly')
 query('update public.profile_star_control set test_checkout_enabled=true;')
 const rows=await Promise.all(Array.from({length:8},()=>concurrent(reserve()))),first=JSON.parse(rows[0]).payment.id
 assert.equal(new Set(rows.map(row=>JSON.parse(row).payment.id)).size,1)
 assert.equal(Number(query('select count(*) from public.profile_star_order_contracts;')),1)
 checks.push('Eight independent requests reserve exactly one unfinished payment and one frozen order contract')
 const event=(id,eventId,type,amount=200,live=false,obj='fixture',time='2026-12-14 12:00:00+00')=>query(`select public.${live?'record_verified_live_payment_event':'record_verified_support_payment_event'}('${eventId}','fixture','${obj}','${id}','${owner}','${type}',${amount},'GBP','${time}','pi_${id.replaceAll('-','')}');`)
 event(first,'evt_star_one','payment_succeeded');assert.equal(count(),1);event(first,'evt_star_one','payment_succeeded');assert.equal(count(),1)
 const second=JSON.parse(query(reserve())).payment.id;assert.notEqual(second,first);event(second,'evt_star_two','payment_succeeded');assert.equal(count(),2)
 assert.equal(Number(query(`select count(*) from public.read_verified_cosmetic_entitlements('${owner}');`)),0)
 checks.push('One paid order adds one star; repeated orders add stars; duplicate events do not; fixed entitlements exclude quantities')
 event(second,'evt_star_partial','refund_partial',50);assert.equal(count(),1);event(second,'evt_star_late','payment_succeeded');assert.equal(count(),1)
 event(first,'evt_star_dispute','dispute_opened',200,false,'dispute_a');assert.equal(count(),0)
 event(first,'evt_star_won','dispute_won',200,false,'dispute_a','2026-12-14 13:00:00+00');assert.equal(count(),1)
 checks.push('Partial refund removes only its star; replay cannot undo it; dispute win restores only the eligible payment')
 assert.equal(count(false,other),0)
 assert.throws(()=>query(`update public.profile_star_order_contracts set terms_text='edited' where payment_id='${first}';`))
 assert.throws(()=>query("update public.profile_star_control set test_terms_text='edited';"))
 checks.push('Account reads are isolated; per-order terms are immutable; contract hashes reject mismatched edits')
 query('update public.commerce_live_control set policies_ready=true,contract_delivery_ready=true,checkout_enabled=true;update public.profile_star_control set live_checkout_enabled=true;')
 assert.equal(JSON.parse(query(reserve(true))).state,'unavailable')
 query("update public.commerce_offers set live_qualified=true where id='profile_star_2_gbp';")
 const liveRows=await Promise.all(Array.from({length:8},()=>concurrent(reserve(true)))),liveId=JSON.parse(liveRows[0]).payment.id
 assert.equal(new Set(liveRows.map(row=>JSON.parse(row).payment.id)).size,1)
 assert.equal(count(true),0);event(liveId,'evt_star_live','payment_succeeded',200,true);assert.equal(count(true),1);assert.equal(count(),1)
 assert.throws(()=>event(liveId,'evt_cross_mode','payment_succeeded'))
 checks.push('Live qualification is separately gated; live/test reservations and ownership are isolated; wrong-mode events are rejected')
 query('update public.commerce_live_control set checkout_enabled=false;update public.profile_star_control set live_checkout_enabled=false,test_checkout_enabled=false;')
 assert.equal(JSON.parse(query(reserve(true))).state,'unavailable');assert.equal(count(true),1)
 event(liveId,'evt_star_live_refund','refund_full',200,true);assert.equal(count(true),0)
 assert.equal(Number(query(`select count(*) from public.read_profile_star_orders('${other}',true);`)),0)
 checks.push('Disabling checkout preserves ownership reads and refund processing; contracts never cross accounts or modes')
 query('update public.profile_star_control set test_checkout_enabled=true;')
 for(let i=0;i<55;i++){const id=JSON.parse(query(reserve())).payment.id;event(id,'evt_bulk_'+i,'payment_succeeded')}
 assert.equal(count(),56)
 assert.equal(Number(query(`select count(*) from public.read_profile_star_orders('${owner}',false);`)),57)
 checks.push('Verified total uses the full ledger, not a fifty-row payment history; all order contracts remain readable')
} finally {
 if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop'],{stdio:'ignore'})
 if(!work.startsWith(resolve(repository,'node_modules/.tmp')+sep))throw Error('Unsafe test cleanup target')
 await rm(work,{recursive:true,force:true,maxRetries:10,retryDelay:100})
}
const migrationSha256=createHash('sha256').update(await readFile('supabase/migrations/20261214090000_profile_star_quantity.sql','utf8')).digest('hex')
const report={at:new Date().toISOString(),migrationSha256,checks,localSyntheticDatabaseOnly:true,productionWritten:false,realProviderCalls:0,temporaryClusterStoppedAndRemoved:true}
await writeFile('planning/zenplay-2/evidence/profile-stars-live-ready-20261214/database.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
