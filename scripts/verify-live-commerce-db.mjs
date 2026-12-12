// Synthetic local PostgreSQL only. No remote database/credential is accepted.
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {createServer} from 'node:net'
const repository=process.cwd(),work=resolve('node_modules/.tmp/live-commerce-'+crypto.randomUUID())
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
const reserve=id=>`select public.reserve_test_profile_checkout('${id}');`
let started=false
const checks=[]
try {
  run('initdb',['-D',join(work,'cluster'),'-U','postgres','--auth=trust','--encoding=UTF8','--locale=C'])
  run('pg_ctl',['-D',join(work,'cluster'),'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port} -c max_connections=20`,'-w','start'],{stdio:'ignore'});started=true
  query('create role anon; create role authenticated; create role service_role bypassrls;')
  for(const name of ['20261004090000_create_support_payment_ledger.sql','20261211100000_commercial_foundations.sql','20261212110000_profile_checkout_reservation.sql','20261212120000_live_commerce_disabled.sql'])query(await readFile('supabase/migrations/'+name,'utf8'))
  const call=`select public.reserve_live_profile_checkout('${owner}','profile_meadow_2_gbp','meadow-live-gbp2-20261212-v1');`
  assert.equal(JSON.parse(query(call)).state,'unavailable');assert.equal(query('select count(*) from public.support_payments;'),'0')
  checks.push('Migration defaults to disabled and creates no live payment')
  assert.equal(query("select has_function_privilege('authenticated','public.reserve_live_profile_checkout(uuid,text,text)','execute');"),'f')
  assert.equal(query("select has_function_privilege('anon','public.read_live_cosmetic_entitlements(uuid)','execute');"),'f')
  checks.push('Browser roles cannot reserve or directly project live ownership')
  assert.throws(()=>query('update public.commerce_live_control set checkout_enabled=true;'))
  query('update public.commerce_live_control set policies_ready=true,contract_delivery_ready=true,checkout_enabled=true;')
  assert.equal(JSON.parse(query(call)).state,'unavailable');checks.push('A separately unqualified live offer stays closed even if the control is enabled locally')
  query(`insert into public.support_payments(account_id,offer_id,amount_minor,currency,status,paid_at) values('${owner}','profile_meadow_2_gbp',200,'GBP','paid',now());`)
  assert.equal(query(`select count(*) from public.read_live_cosmetic_entitlements('${owner}');`),'0')
  query("update public.commerce_offers set live_qualified=true,live_terms_version='meadow-live-gbp2-20261212-v1' where id='profile_meadow_2_gbp';")
  const reservations=await Promise.all(Array.from({length:8},()=>concurrent(call))),ids=reservations.map(r=>JSON.parse(r).payment.id)
  assert.equal(new Set(ids).size,1);const id=ids[0]
  assert.equal(query('select count(*) from public.support_payments where provider_livemode;'),'1');checks.push('Eight independent local connections reserve one live-mode row independently of test ownership')
  const event=(eventId,type,amount=200)=>`select public.record_verified_live_payment_event('${eventId}','fixture','object','${id}','${owner}','${type}',${amount},'GBP',now(),'pi_live_fixture');`
  query(event('evt_live_success','payment_succeeded'))
  assert.equal(query(`select count(*) from public.read_live_cosmetic_entitlements('${owner}');`),'1')
  assert.equal(query("select provider_livemode from public.support_payment_events where provider_event_id='evt_live_success';"),'t')
  checks.push('Verified live facts grant only live ownership and event mode is persisted correctly')
  const testId=query('select id from public.support_payments where not provider_livemode limit 1;')
  assert.throws(()=>query(`select public.record_verified_live_payment_event('evt_wrong_live','fixture','object','${testId}','${owner}','payment_succeeded',200,'GBP',now(),'pi_test_fixture');`))
  assert.throws(()=>query(`select public.record_verified_support_payment_event('evt_wrong_test','fixture','object','${id}','${owner}','payment_succeeded',200,'GBP',now(),'pi_live_fixture');`))
  checks.push('Test and live recorder functions reject each other’s financial rows')
  query('update public.commerce_live_control set checkout_enabled=false;')
  query(event('evt_live_refund','refund_full'));assert.equal(query(`select count(*) from public.read_live_cosmetic_entitlements('${owner}');`),'0')
  assert.equal(query(event('evt_live_success','payment_succeeded')),'f');assert.equal(query(`select status from public.support_payments where id='${id}';`),'refunded')
  assert.equal(query(`select count(*) from public.read_verified_cosmetic_entitlements('${owner}');`),'1')
  checks.push('Disabling new checkout preserves refunds and replay cannot restore a refunded live item or alter test ownership')
  assert.equal(query(`select count(*) from public.read_live_cosmetic_entitlements('${other}');`),'0');checks.push('Live account ownership is isolated')
} finally {
  if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop'],{stdio:'ignore'})
  if(!work.startsWith(resolve(repository,'node_modules/.tmp')+sep))throw Error('Unsafe local test cleanup target')
  await rm(work,{recursive:true,force:true,maxRetries:10,retryDelay:100})
}
const report={at:new Date().toISOString(),checks,localSyntheticDatabaseOnly:true,productionWritten:false,realProviderCalls:0,temporaryClusterStoppedAndRemoved:true}
await mkdir('planning/zenplay-2/evidence/live-mode-disabled-20261212',{recursive:true})
await writeFile('planning/zenplay-2/evidence/live-mode-disabled-20261212/database.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
