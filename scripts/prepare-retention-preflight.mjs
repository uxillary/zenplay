import {readFile,writeFile} from 'node:fs/promises'
import {readState,privateDirectory} from './hosted-payment-tools.mjs'
const state=await readState()
if(state.purpose!=='zenplay-payment-verification'||state.users.length!==2||state.users.some(u=>!/^\w{8}-(\w{4}-){3}\w{12}$/.test(u.id)))throw Error('Unexpected disposable-user scope')
const ids=state.users.map(u=>`'${u.id}'::uuid`).join(',')
const registration=`insert into public.commerce_retention_subjects(account_id,test_cleanup_after)
select id,now()+interval '30 days' from auth.users where id in (${ids}) and raw_app_meta_data->>'purpose'='zenplay-payment-verification'
on conflict(account_id) do update set test_cleanup_after=coalesce(commerce_retention_subjects.test_cleanup_after,excluded.test_cleanup_after);`
await writeFile(`${privateDirectory}/register-retention-test-users.sql`,registration)
const migration=await readFile('supabase/migrations/20261212090000_payment_retention.sql','utf8')
const sql=`begin;
create temp table retention_preflight(result jsonb);
do $preflight$
declare report jsonb; before_payments text; before_events text; unchanged boolean;
begin
 select md5(coalesce(string_agg(p::text,'' order by id),'')) into before_payments from public.support_payments p;
 select md5(coalesce(string_agg(e::text,'' order by id),'')) into before_events from public.support_payment_events e;
 begin
  ${migration}
  ${registration}
  report:=jsonb_build_object('dryRun',public.run_commerce_retention(),'registeredTestAccounts',(select count(*) from public.commerce_retention_subjects where test_cleanup_after is not null),
   'earliestTestReview',(select min(test_cleanup_after) from public.commerce_retention_subjects where test_cleanup_after is not null),
   'livePaymentRows',(select count(*) from public.support_payments where provider_livemode=true));
  raise exception using errcode='ZP012',message='rollback retention preflight';
 exception when sqlstate 'ZP012' then null;
 end;
 select before_payments=md5(coalesce(string_agg(p::text,'' order by id),'')) into unchanged from public.support_payments p;
 report:=report||jsonb_build_object('existingPaymentsPreserved',unchanged,'schemaRolledBack',to_regclass('public.commerce_retention_holds') is null);
 select before_events=md5(coalesce(string_agg(e::text,'' order by id),'')) into unchanged from public.support_payment_events e;
 insert into pg_temp.retention_preflight values(report||jsonb_build_object('existingEventsPreserved',unchanged));
end $preflight$;
commit;
select result as report from pg_temp.retention_preflight;`
await writeFile(`${privateDirectory}/retention-preflight.sql`,sql)
console.log('Prepared retention dry-run and purpose-checked registration for the two approved disposable users.')
