// Execute only against a disposable loopback cluster; never a provider database.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {createServer} from 'node:net'
import {createHash} from 'node:crypto'
import {resolve,join,sep} from 'node:path'
const output='planning/zenplay-2/evidence/star-activation-preparation-20261214'
const actions=JSON.parse(await readFile(output+'/activation-plan/actions.json','utf8'))
const readySql=await readFile(output+'/activation-plan/stage-ready.sql','utf8'),openSql=await readFile(output+'/activation-plan/open-checkout.sql','utf8'),closeSql=await readFile(output+'/activation-plan/close-new-checkout.sql','utf8')
const sha=x=>createHash('sha256').update(x).digest('hex')
assert.equal(sha(readySql),actions.stageSqlSha256);assert.equal(sha(openSql),actions.openSqlSha256)
const work=resolve('node_modules/.tmp/star-activation-plan-'+crypto.randomUUID())
assert(work.startsWith(resolve('node_modules/.tmp')+sep));await mkdir(work,{recursive:true})
const {pgBin}=JSON.parse(await readFile(join(process.env.LOCALAPPDATA,'ZenPlayBackup/settings.json'),'utf8'))
const listener=createServer();await new Promise(r=>listener.listen(0,'127.0.0.1',r));const port=listener.address().port;await new Promise(r=>listener.close(r))
const env={...Object.fromEntries(Object.entries(process.env).filter(([key])=>!/^PG/i.test(key))),PGHOST:'127.0.0.1',PGPORT:String(port),PGUSER:'postgres',PGDATABASE:'postgres',PGSSLMODE:'disable'}
const run=(name,args,options={})=>{const r=spawnSync(join(pgBin,name+'.exe'),args,{encoding:'utf8',windowsHide:true,...options});if(r.status!==0)throw Error((r.stderr??'').slice(0,500));return(r.stdout??'').trim()}
const query=sql=>run('psql',['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:sql})
const globalOpen=()=>query('select checkout_enabled from public.commerce_live_control;')==='t'
const reserve=()=>JSON.parse(query(`select public.reserve_profile_star_collection_checkout('00000000-0000-4000-8000-000000000001',true,'${actions.termsVersion}',5);`))
const checks=[];let started=false
try{
 run('initdb',['-D',join(work,'cluster'),'-U','postgres','--auth=trust','--encoding=UTF8','--locale=C'])
 run('pg_ctl',['-D',join(work,'cluster'),'-l',join(work,'postgres.log'),'-o',`-h 127.0.0.1 -p ${port}`,'-w','start'],{stdio:'ignore'});started=true
 query('create role anon;create role authenticated;create role service_role bypassrls;')
 for(const name of ['20261004090000_create_support_payment_ledger.sql','20261211100000_commercial_foundations.sql','20261212110000_profile_checkout_reservation.sql','20261212120000_live_commerce_disabled.sql','20261214090000_profile_star_quantity.sql','20261214100000_profile_star_confirmations.sql','20261214110000_profile_star_collection.sql'])query(await readFile('supabase/migrations/'+name,'utf8'))
 assert.throws(()=>query(openSql),/not staged/);assert.equal(globalOpen(),false)
 checks.push('Final opening transaction rejects unstaged readiness and leaves checkout closed')
 query("update public.commerce_offers set live_qualified=true where id='support_2_gbp';")
 assert.throws(()=>query(readySql),/Only stars/);assert.equal(globalOpen(),false)
 query("update public.commerce_offers set live_qualified=false where id='support_2_gbp';")
 checks.push('Unrelated live-qualified offers block the star-only activation plan')
 query(readySql);assert.equal(globalOpen(),false);assert.equal(reserve().state,'unavailable')
 checks.push('Accepted policies/contract/star qualification can be staged while the database still refuses new live reservations')
 query(openSql);assert.equal(globalOpen(),true)
 const reserved=reserve();assert.equal(reserved.state,'available');assert.equal(reserved.payment.amount_minor,1000);assert.equal(reserved.payment.star_quantity,5)
 assert.equal(Number(query("select count(*) from public.commerce_offers where live_qualified and id<>'profile_star_2_gbp';")),0)
 checks.push('Exact final transaction opens only the approved star offer; five synthetic units reserve GBP 10 with v2 terms')
 query(closeSql);assert.equal(globalOpen(),false);assert.equal(reserve().state,'unavailable')
 assert.equal(Number(query('select count(*) from public.support_payments;')),1)
 assert.throws(()=>query(openSql),/inspect existing live payments/)
 checks.push('Emergency stop closes reservations, preserves the synthetic financial row and prevents accidental repeat initial activation')
}finally{
 if(started)run('pg_ctl',['-D',join(work,'cluster'),'-m','fast','-w','stop'],{stdio:'ignore'})
 assert(work.startsWith(resolve('node_modules/.tmp')+sep));await rm(work,{recursive:true,force:true,maxRetries:10,retryDelay:100})
}
const report={at:new Date().toISOString(),checks,candidateSha256:actions.candidateSha256,stageSqlSha256:sha(readySql),openSqlSha256:sha(openSql),closeSqlSha256:sha(closeSql),loopbackOnly:true,productionWritten:false,providerCalls:0,temporaryClusterStoppedAndRemoved:true}
await writeFile(output+'/database.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({checks:checks.length,productionWritten:false,providerCalls:0}))
