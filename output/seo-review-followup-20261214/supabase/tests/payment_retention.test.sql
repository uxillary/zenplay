begin;
set local search_path=public,extensions;
select no_plan();
select is(commerce_accounting_expiry('2026-04-05T22:59:59Z'), '2032-02-01T00:00:00Z'::timestamptz,'5 April UK tax-year boundary retains through January 2032');
select is(commerce_accounting_expiry('2026-04-05T23:00:00Z'), '2033-02-01T00:00:00Z'::timestamptz,'6 April in British Summer Time starts next tax year');
select is(commerce_accounting_expiry('2026-12-12T12:00:00Z'), '2033-02-01T00:00:00Z'::timestamptz,'December payment retained past relevant filing deadline plus five years');

insert into public.support_payments(id,account_id,provider_livemode,offer_id,amount_minor,currency,status,created_at,updated_at,paid_at,retention_provider_reviewed_at)
select ('71000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
       ('70000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,
       n>=4,case when n=8 then 'collection_pilot_gbp' else 'support_2_gbp' end,case when n=8 then 299 else 200 end,'GBP',
       case when n=4 then 'failed' when n=6 then 'disputed' when n=9 then 'initiated' else 'paid' end,
       case when n in (5,6,7,8,11) then '2015-01-01'::timestamptz when n=10 then now() else now()-interval '100 days' end,
       case when n in (5,6,7,8,11) then '2015-01-01'::timestamptz when n=10 then now() else now()-interval '100 days' end,
       case when n in (4,9) then null when n in (5,6,7,8,11) then '2015-01-01'::timestamptz when n=10 then now() else now()-interval '100 days' end,
       case when n=11 then now()-interval '20 days' else now() end
from generate_series(1,11) n;
insert into public.support_payment_events(provider,provider_livemode,provider_event_id,provider_event_type,payment_id,account_id,event_type,amount_minor,currency,occurred_at,ingested_at)
select 'stripe',p.provider_livemode,'evt_retention_'||p.id,'payment_intent.succeeded',p.id,p.account_id,'payment_succeeded',p.amount_minor,'GBP',p.paid_at,
  case when p.id='71000000-0000-4000-8000-000000000011' then now() else p.paid_at end
from public.support_payments p where p.id::text like '71000000-%' and p.paid_at is not null;
insert into public.commerce_retention_subjects(account_id,deleted_at,test_cleanup_after) values
('70000000-0000-4000-8000-000000000001',now()-interval '31 days',null),
('70000000-0000-4000-8000-000000000002',null,now()-interval '1 day');
insert into public.commerce_retention_holds(payment_id,reason_code,review_due_at) values
('71000000-0000-4000-8000-000000000007','legal',now()-interval '1 day');

select is((select action from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000001'),'unlink','deleted account link eligible after thirty days');
select is((select action from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000002'),'purge','registered old disposable test data is eligible');
select is((select count(*)::integer from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000003'),0,'unregistered test data cannot be purged automatically');
select is((select action from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000004'),'purge','closed unpaid real checkout eligible after ninety days');
select is((select action from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000005'),'purge','settled support past accounting period eligible');
select is((select count(*)::integer from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000006'),0,'open dispute blocks expiry regardless of age');
select is((select count(*)::integer from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000007'),0,'overdue hold review does not silently release legal hold');
select is((select count(*)::integer from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000008'),0,'future cosmetic ownership is never erased by support retention');
select is((select count(*)::integer from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000009'),0,'unresolved initiated payment requires reconciliation rather than deletion');
select is((select count(*)::integer from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000010'),0,'recent real payment retains accounting facts');
select ok((select provider_review_required from plan_commerce_retention() where payment_id='71000000-0000-4000-8000-000000000011'),'late delivery invalidates earlier provider-data review');

insert into auth.users(id,email) values('70000000-0000-4000-8000-000000000013','retention-empty-fixture@example.test');
insert into commerce_retention_subjects(account_id,test_cleanup_after)
values('70000000-0000-4000-8000-000000000013',now()+interval '30 days');

set local role authenticated;
select throws_ok($$select run_commerce_retention(false)$$,'42501',null,'browser cannot run retention');
select throws_ok($$select * from plan_commerce_retention()$$,'42501',null,'browser cannot inspect other accounts retention candidates');
select throws_ok($$select * from commerce_retention_holds$$,'42501',null,'browser cannot read legal holds');
reset role;
set local role anon;
select throws_ok($$select run_commerce_retention(false)$$,'42501',null,'anonymous role cannot run retention');
reset role;
set local role service_role;
select set_config('zenplay.retention_operation','on',true);
select throws_ok($$update public.support_payment_events set account_id=null where provider_event_id='evt_retention_71000000-0000-4000-8000-000000000001'$$,'42501',null,'service-role caller cannot forge maintenance privilege with a session setting');
select set_config('zenplay.retention_operation','',true);
select is((run_commerce_retention()->>'purge')::integer,3,'default dry-run counts only reviewed eligible purges');
select is((run_commerce_retention(true,200,true)->>'purge')::integer,1,'test-only operator run excludes live-mode purge candidates');
select throws_ok($$select confirm_commerce_provider_review('71000000-0000-4000-8000-000000000011','2000-01-01')$$,'23514','retention facts changed; review again','provider review cannot approve stale ledger facts');
select is((select count(*)::integer from support_payments where id::text like '71000000-%'),11,'dry run preserves payment rows');
select is((select count(*)::integer from commerce_retention_runs),0,'dry run stores no data or audit rows');
select throws_ok($$select run_commerce_retention(false,0)$$,'P0001','invalid retention run','invalid batch limit rejected');
select is((run_commerce_retention(false)->>'unlink')::integer,1,'maintenance unlinks one eligible deleted account');
reset role;
select ok(exists(select 1 from commerce_retention_subjects where account_id='70000000-0000-4000-8000-000000000013'),'existing test user without payments keeps its review registration');
select is((select count(*)::integer from support_payments where id in ('71000000-0000-4000-8000-000000000002','71000000-0000-4000-8000-000000000004','71000000-0000-4000-8000-000000000005')),0,'eligible payments purged');
select is((select count(*)::integer from support_payment_events where payment_id='71000000-0000-4000-8000-000000000002'),0,'payment event child rows purged with expired payment');
select ok((select account_id is null and account_unlinked_at is not null and status='paid' and amount_minor=200 from support_payments where id='71000000-0000-4000-8000-000000000001'),'unlink preserves financial status and amount');
select ok((select account_id is null and event_type='payment_succeeded' and amount_minor=200 from support_payment_events where payment_id='71000000-0000-4000-8000-000000000001'),'unlink removes event account link without rewriting financial facts');
select ok(exists(select 1 from support_payments where id='71000000-0000-4000-8000-000000000011'),'missing current provider review blocks physical deletion');
select is((select count(*)::integer from commerce_retention_runs),1,'apply records aggregate audit result');
select ok((select not counts::text like '%71000000%' from commerce_retention_runs limit 1),'audit counts do not retain deleted payment identifiers');

insert into auth.users(id,email) values('70000000-0000-4000-8000-000000000012','retention-fixture@example.test');
insert into support_payments(account_id,offer_id,amount_minor,currency) values('70000000-0000-4000-8000-000000000012','support_2_gbp',200,'GBP');
delete from auth.users where id='70000000-0000-4000-8000-000000000012';
select ok(exists(select 1 from commerce_retention_subjects where account_id='70000000-0000-4000-8000-000000000012' and deleted_at is not null),'account deletion queues financial links for review in the same transaction');

set local role service_role;
select lives_ok($$select record_verified_support_payment_event('evt_retention_late','payment_intent.succeeded','pi_retention','71000000-0000-4000-8000-000000000001',null,'payment_succeeded',200,'GBP',now(),'pi_retention')$$,'late verified payment fact remains processable after unlink');
select is((select count(*)::integer from read_verified_cosmetic_entitlements('70000000-0000-4000-8000-000000000001')),0,'old identity gains no restored purchase after unlink');
select is((run_commerce_retention(false)->>'purge')::integer,0,'repeated maintenance is idempotent');
reset role;
select * from finish();
rollback;
