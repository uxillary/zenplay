-- Prepared for the isolated Supabase test database. All fixtures roll back.
begin;
select plan(18);
set local role service_role;
insert into public.support_payments(id,account_id,offer_id,amount_minor,currency) values
 ('40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','collection_pilot_gbp',299,'GBP');
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')),0,'unpaid unqualified proposal grants nothing');
select public.record_verified_support_payment_event('evt_pilot_paid','checkout.session.completed','cs_test_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','payment_succeeded',299,'GBP','2026-12-11 12:00Z','pi_pilot');
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')),0,'payment alone cannot qualify an unfinished product');
select throws_ok($$update public.commerce_offers set qualified=true where id='collection_pilot_gbp'$$,'23514',null,'rights and owner decisions are required');
update public.commerce_offers set rights_approval='SQL fixture only',owner_approval='SQL fixture only',qualified=true where id='collection_pilot_gbp';
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')),1,'trusted paid/qualified record restores purchase');
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000002')),0,'different account has no ownership');
insert into public.support_payments(id,account_id,offer_id,amount_minor,currency,provider_livemode,status,paid_at) values
 ('40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','collection_pilot_gbp',299,'GBP',true,'paid',now());
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000002')),0,'live-mode row cannot grant test-mode ownership');
select throws_ok($$select public.record_verified_support_payment_event('evt_wrong_mode','payment_intent.succeeded','pi_live_fixture','40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000002','payment_succeeded',299,'GBP',now(),'pi_live_fixture')$$,'P0001','test-mode payment required','test event cannot change live-mode payment');
select is(public.record_verified_support_payment_event('evt_pilot_paid','checkout.session.completed','cs_test_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','payment_succeeded',299,'GBP','2026-12-11 12:00Z','pi_pilot'),false,'duplicate delivery is ignored');
select is((select count(*)::integer from public.support_payment_events where payment_id='40000000-0000-4000-8000-000000000001'),1,'one event receipt only');
-- Deliver close before open to exercise out-of-order arrival.
select public.record_verified_support_payment_event('evt_won','charge.dispute.closed','dp_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','dispute_won',299,'GBP','2026-12-11 12:02Z','pi_pilot');
select public.record_verified_support_payment_event('evt_open','charge.dispute.created','dp_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','dispute_opened',299,'GBP','2026-12-11 12:01Z','pi_pilot');
select is((select status from public.support_payments where id='40000000-0000-4000-8000-000000000001'),'paid','delayed opening cannot undo a won dispute');
select public.record_verified_support_payment_event('evt_partial','charge.refunded','ch_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','refund_partial',100,'GBP','2026-12-11 12:03Z','pi_pilot');
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')),0,'partial refund suspends ownership under pilot policy');
select public.record_verified_support_payment_event('evt_full','charge.refunded','ch_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','refund_full',299,'GBP','2026-12-11 12:04Z','pi_pilot');
select public.record_verified_support_payment_event('evt_late_paid','payment_intent.succeeded','pi_pilot','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','payment_succeeded',299,'GBP','2026-12-11 12:00Z','pi_pilot');
select is((select status from public.support_payments where id='40000000-0000-4000-8000-000000000001'),'refunded','late success cannot restore full refund');
select is((select count(*)::integer from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')),0,'full refund revokes purchase');
reset role;
set local role authenticated;
select throws_ok($$select * from public.commerce_offers$$,'42501',null,'browser cannot read internal catalogue');
select throws_ok($$update public.commerce_offers set qualified=true$$,'42501',null,'browser cannot qualify products');
select throws_ok($$select * from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')$$,'42501',null,'browser cannot select another account through RPC');
select throws_ok($$insert into public.support_payments(account_id,offer_id,amount_minor,currency) values('50000000-0000-4000-8000-000000000001','collection_pilot_gbp',299,'GBP')$$,'42501',null,'browser cannot forge purchase records');
reset role;
set local role anon;
select throws_ok($$select * from public.read_verified_cosmetic_entitlements('50000000-0000-4000-8000-000000000001')$$,'42501',null,'anonymous role cannot restore purchases');
reset role;
select * from finish();
rollback;
