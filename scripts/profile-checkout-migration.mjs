// Only this named migration, never db push or the deferred continuity migration.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {supabase,target,assertStripeTestIdentity} from './hosted-payment-tools.mjs'
const apply=process.argv.includes('--apply-approved')
assert(process.argv.slice(2).every(a=>a==='--apply-approved'))
assertStripeTestIdentity();assert.equal(target.supabaseProjectRef,'lwdgvjyodnzmfcdrpsbl')
const {pgBin}=JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json','utf8'))
const dry=supabase(['db','dump','--linked','--project-ref',target.supabaseProjectRef,'--schema','public','--dry-run','--agent','no'])
const env={...Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k))),PGSSLMODE:'require',PGCONNECT_TIMEOUT:'20',PGOPTIONS:`-c statement_timeout=30000${apply?'':' -c default_transaction_read_only=on'}`}
for(const name of ['PGHOST','PGPORT','PGUSER','PGPASSWORD','PGDATABASE']){const value=dry.match(new RegExp(`^export ${name}="([^\\n]*)"\\s*$`,'m'))?.[1];assert(value&&!/[\r\n]/.test(value));env[name]=value.replace(/\\(["\\$`])/g,'$1')}
assert(env.PGHOST.endsWith('.supabase.com'));assert.equal(env.PGDATABASE,'postgres')
const query=sql=>{const r=spawnSync(join(pgBin,'psql.exe'),['-X','-qAt','-v','ON_ERROR_STOP=1'],{env,input:'set role postgres; '+sql,windowsHide:true,encoding:'utf8',timeout:120000});if(r.status!==0)throw Error('Profile migration/preflight failed; credential/data output withheld');return r.stdout.trim()}
const migration='20261212110000_profile_checkout_reservation.sql'
const inventory=()=>JSON.parse(query("select json_build_object('reservationInstalled',to_regprocedure('public.reserve_test_profile_checkout(uuid)') is not null,'newOfferRows',(select count(*) from public.commerce_offers where id='profile_meadow_2_gbp'),'livePayments',(select count(*) from public.support_payments where provider_livemode),'unfinishedProfilePayments',(select count(*) from public.support_payments p join public.commerce_offers o on o.id=p.offer_id where o.product_id='profile-meadow' and p.status in ('initiated','failed','disputed','dispute_lost')));"))
const before=inventory();assert.equal(before.livePayments,0)
if(apply&&!before.reservationInstalled){
  const sql=await readFile('supabase/migrations/'+migration,'utf8')
  query(`begin;create temp table profile_before as select (select md5(coalesce(string_agg(p::text,'' order by id),'')) from public.support_payments p) payments,(select md5(coalesce(string_agg(e::text,'' order by id),'')) from public.support_payment_events e) events,(select md5(coalesce(string_agg(u::text,'' order by id),'')) from auth.users u) users;
${sql}
do $$begin if exists(select 1 from profile_before where payments is distinct from (select md5(coalesce(string_agg(p::text,'' order by id),'')) from public.support_payments p) or events is distinct from (select md5(coalesce(string_agg(e::text,'' order by id),'')) from public.support_payment_events e) or users is distinct from (select md5(coalesce(string_agg(u::text,'' order by id),'')) from auth.users u)) then raise exception 'existing financial/account records changed';end if;end$$;
insert into supabase_migrations.schema_migrations(version,name,statements) values('20261212110000','profile_checkout_reservation',array['${sql.replaceAll("'","''")}']);commit;`)
}
const after=inventory()
if(apply){assert.equal(after.reservationInstalled,true);assert.equal(after.newOfferRows,1)}
const report={at:new Date().toISOString(),migration,applied:apply&&!before.reservationInstalled,before,after,liveCheckoutEnabled:false,paidServicesAdded:false,mode:apply?'Explicitly approved single migration':'Read-only hosted preflight; no DDL executed'}
await mkdir('planning/zenplay-2/evidence/profile-live-readiness-20261212',{recursive:true})
await writeFile('planning/zenplay-2/evidence/profile-live-readiness-20261212/'+(apply?'migration-applied':'migration-preflight')+'.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
