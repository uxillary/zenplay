// Synthetic local PostgreSQL only. No remote database/credential is accepted.
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {resolve,join,sep} from 'node:path'
import {createServer} from 'node:net'
const repository=process.cwd(),work=resolve('node_modules/.tmp/profile-checkout-'+crypto.randomUUID())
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
  for(const name of ['20261004090000_create_support_payment_ledger.sql','20261211100000_commercial_foundations.sql'])query(await readFile('supabase/migrations/'+name,'utf8'))
  query("insert into public.commerce_offers values('profile_meadow_gbp',199,'GBP','cosmetic','profile-meadow',true,'original CSS test','test authorisation');")
  query(await readFile('supabase/migrations/20261212110000_profile_checkout_reservation.sql','utf8'))
  const rows=await Promise.all(Array.from({length:8},()=>concurrent(reserve(owner))))
  const payments=rows.map(s=>JSON.parse(s).payment)
  assert.equal(new Set(payments.map(p=>p.id)).size,1);assert.equal(query('select count(*) from public.support_payments;'),'1')
  assert.equal(payments[0].amount_minor,200);assert.equal(payments[0].offer_id,'profile_meadow_2_gbp')
  checks.push('Eight concurrent PostgreSQL connections reserve one canonical GBP 2 payment')
  const permissions=JSON.parse(query("select json_build_object('anon',has_function_privilege('anon','public.reserve_test_profile_checkout(uuid)','execute'),'authenticated',has_function_privilege('authenticated','public.reserve_test_profile_checkout(uuid)','execute'),'service',has_function_privilege('service_role','public.reserve_test_profile_checkout(uuid)','execute'));"))
  assert.deepEqual(permissions,{anon:false,authenticated:false,service:true});checks.push('Browser roles cannot call reservation; service role can')
  const separate=JSON.parse(query(reserve(other)));assert.notEqual(separate.payment.id,payments[0].id);checks.push('Account reservations remain separate')
  const id=payments[0].id
  query(`update public.support_payments set status='failed' where id='${id}';`)
  assert.equal(JSON.parse(query(reserve(owner))).payment.id,id);checks.push('Failed provider attempt retains the same pending reservation')
  const updating=concurrent(`begin;update public.support_payments set status='paid',paid_at=now() where id='${id}';select pg_sleep(.3);commit;`)
  await new Promise(r=>setTimeout(r,100))
  const during=concurrent(reserve(owner));await updating
  assert.equal(JSON.parse(await during).state,'owned');checks.push('Concurrent paid projection cannot slip between ownership and pending lookup')
  query(`update public.support_payments set status='disputed' where id='${id}';`)
  assert.equal(JSON.parse(query(reserve(owner))).state,'review');checks.push('Dispute requires review before another payment')
  query(`update public.support_payments set status='refunded' where id='${id}';`)
  assert.notEqual(JSON.parse(query(reserve(owner))).payment.id,id);checks.push('Refunded payment permits a new independent reservation')
  query(`insert into public.support_payments(account_id,offer_id,amount_minor,currency,status,paid_at) values('${legacy}','profile_meadow_gbp',199,'GBP','paid',now());`)
  assert.equal(JSON.parse(query(reserve(legacy))).state,'owned')
  assert.equal(query("select amount_minor from public.support_payments where offer_id='profile_meadow_gbp';"),'199')
  checks.push('Historical GBP 1.99 ownership and amounts survive versioned GBP 2 price')
  query("update public.commerce_offers set qualified=false where id='profile_meadow_2_gbp';")
  assert.equal(JSON.parse(query(reserve(other))).state,'unavailable');checks.push('Withdrawn qualification blocks checkout')
} finally {
  if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop'],{stdio:'ignore'})
  if(!work.startsWith(resolve(repository,'node_modules/.tmp')+sep))throw Error('Refusing cleanup outside isolated test area')
  await rm(work,{recursive:true,force:true,maxRetries:30,retryDelay:100})
}
const report={at:new Date().toISOString(),checks,postgres:'Local PostgreSQL synthetic schema/data; eight independent connections',productionWritten:false,liveCheckoutEnabled:false,temporaryClusterStoppedAndRemoved:true}
await mkdir('planning/zenplay-2/evidence/profile-live-readiness-20261212',{recursive:true})
await writeFile('planning/zenplay-2/evidence/profile-live-readiness-20261212/reservation-db.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
