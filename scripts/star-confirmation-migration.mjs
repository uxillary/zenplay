// Read-only by default. Exactly one reviewed migration, never db push.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {supabase,target} from './hosted-payment-tools.mjs'
const migration='20261214100000_profile_star_confirmations.sql',output='planning/zenplay-2/evidence/star-confirmation-20261214/'
const sql=await readFile('supabase/migrations/'+migration,'utf8'),sha256=createHash('sha256').update(sql).digest('hex')
const args=process.argv.slice(2);assert(args.length<=1&&args.every(x=>/^--apply-approved=[a-f0-9]{64}$/.test(x)))
const apply=args.length===1;if(apply)assert.equal(args[0],'--apply-approved='+sha256)
assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
const proof=JSON.parse(await readFile(output+'database.json','utf8'));assert.equal(proof.migrationSha256,sha256);assert.equal(proof.productionWritten,false);assert(proof.checks.length>=7)
const backup=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/last-run.json','utf8'))
if(apply){assert.equal(backup.status,'complete');assert.equal(backup.encrypted,true);assert.equal(backup.external?.status,'verified');assert.equal(backup.project,target.supabaseProjectRef);const age=Date.now()-Date.parse(backup.at);assert(age>=0&&age<=15*60*1000,'Refresh existing encrypted PC/E: backup before applying')}
const {pgBin}=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json','utf8'))
const dry=supabase(['db','dump','--linked','--project-ref',target.supabaseProjectRef,'--schema','public','--dry-run','--agent','no'])
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGSSLMODE:'require',PGCONNECT_TIMEOUT:'20',PGOPTIONS:`-c statement_timeout=30000${apply?'':' -c default_transaction_read_only=on'}`}
for(const name of ['PGHOST','PGPORT','PGUSER','PGPASSWORD','PGDATABASE']){const v=dry.match(new RegExp(`^export ${name}="([^\\n]*)"\\s*$`,'m'))?.[1];assert(v&&!/[\r\n]/.test(v));env[name]=v.replace(/\\(["\\$`])/g,'$1')}
assert(env.PGHOST.endsWith('.supabase.com'));assert.equal(env.PGDATABASE,'postgres')
const query=statement=>{const r=spawnSync(join(pgBin,'psql.exe'),['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:'set role postgres; '+statement,windowsHide:true,encoding:'utf8',timeout:120000});if(r.status!==0)throw Error('Confirmation migration/preflight failed; provider credentials and row output withheld');return r.stdout.trim()}
const inventory=()=>JSON.parse(query(`select json_build_object(
 'installed',to_regclass('public.profile_star_purchase_confirmations') is not null,
 'starPayments',(select count(*) from public.support_payments where offer_id='profile_star_2_gbp'),
 'paidStarOrders',(select count(*) from public.support_payments where offer_id='profile_star_2_gbp' and paid_at is not null),
 'payments',(select count(*) from public.support_payments),'events',(select count(*) from public.support_payment_events),
 'livePayments',(select count(*) from public.support_payments where provider_livemode),
 'global',(select row_to_json(c) from (select checkout_enabled,policies_ready,contract_delivery_ready from public.commerce_live_control)c),
 'stars',(select row_to_json(c) from (select test_checkout_enabled,live_checkout_enabled from public.profile_star_control)c),
 'liveQualified',(select live_qualified from public.commerce_offers where id='profile_star_2_gbp'));`))
const before=inventory()
assert.deepEqual(before.global,{checkout_enabled:false,policies_ready:false,contract_delivery_ready:false});assert.deepEqual(before.stars,{test_checkout_enabled:false,live_checkout_enabled:false});assert.equal(before.livePayments,0);assert.equal(before.liveQualified,false)
const fingerprintTables=['public.support_payments','public.support_payment_events','auth.users','public.commerce_offers','public.profile_star_order_contracts','public.profile_star_control','public.commerce_live_control']
const fingerprints=()=>fingerprintTables.map((t,i)=>`(select md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),'')) from ${t} t) f${i}`).join(',')
if(apply&&!before.installed){
 const same=fingerprintTables.map((t,i)=>`f${i} is distinct from (select md5(coalesce(string_agg(to_jsonb(t)::text,'' order by to_jsonb(t)::text),'')) from ${t} t)`).join(' or ')
 query(`begin;create temp table confirmation_before as select ${fingerprints()};${sql}
 do $$begin if exists(select 1 from confirmation_before where ${same}) then raise exception 'existing records or controls changed';end if;end$$;
 insert into supabase_migrations.schema_migrations(version,name,statements) values('20261214100000','profile_star_confirmations',array['${sql.replaceAll("'","''")}']);commit;`)
}
const after=inventory();assert.equal(after.livePayments,0);assert.deepEqual(after.global,before.global);assert.deepEqual(after.stars,before.stars);assert.equal(after.liveQualified,false)
if(apply){assert(after.installed);assert.equal(after.payments,before.payments);assert.equal(after.events,before.events);assert.equal(Number(query('select count(*) from public.profile_star_purchase_confirmations;')),after.paidStarOrders)}
const report={at:new Date().toISOString(),migration,sha256,mode:apply?'Explicitly approved single migration':'Read-only hosted preflight',applied:apply&&!before.installed,before,after,paidServicesAdded:false,liveCheckoutEnabled:false}
await mkdir(output,{recursive:true});await writeFile(output+(apply?'migration-applied.json':'migration-preflight.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
