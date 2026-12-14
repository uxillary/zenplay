// One additive migration, with historical-data checks in the same transaction.
export const collectionMigration = '20261214110000_profile_star_collection.sql'
export function collectionRolloutSQL(sql, { registerMigration = false } = {}) {
  return `begin;
set local lock_timeout='10s';
set local statement_timeout='60s';
lock table public.support_payments, public.support_payment_events,
 public.profile_star_order_contracts, public.profile_star_purchase_confirmations,
 public.profile_star_control, public.commerce_offers, public.commerce_live_control
 in share row exclusive mode;
create function pg_temp.collection_fingerprint(t regclass, omitted text[] default '{}') returns text
language plpgsql as $$declare result text; begin
 if t is null then return null; end if;
 execute format('select md5(coalesce(string_agg(row::text, %L order by row::text), %L)) from (select to_jsonb(r)-$1 as row from %s r) s', '', '', t)
 into result using omitted; return result;
end$$;
create temp view collection_facts as select
 pg_temp.collection_fingerprint('public.support_payments',array['offer_unit_amount_minor']) payments,
 pg_temp.collection_fingerprint('public.support_payment_events') events,
 pg_temp.collection_fingerprint('public.profile_star_order_contracts') contracts,
 pg_temp.collection_fingerprint('public.profile_star_purchase_confirmations') confirmations,
 pg_temp.collection_fingerprint('public.commerce_live_control') global_controls,
 pg_temp.collection_fingerprint(to_regclass('auth.users')) users,
 pg_temp.collection_fingerprint(to_regclass('public.private_profiles')) profiles,
 (select md5(coalesce(string_agg(to_jsonb(o)::text,'' order by id),'')) from public.commerce_offers o where id<>'profile_star_2_gbp') other_offers,
 (select md5((to_jsonb(o)-array['live_terms_version','live_qualified'])::text) from public.commerce_offers o where id='profile_star_2_gbp') star_offer;
create temp table collection_before as select * from collection_facts;
do $$begin
 if not exists(select 1 from public.commerce_live_control where not checkout_enabled and not policies_ready and not contract_delivery_ready)
 or not exists(select 1 from public.profile_star_control where not test_checkout_enabled and not live_checkout_enabled)
 or exists(select 1 from public.commerce_offers where live_qualified)
 or exists(select 1 from public.support_payments where provider_livemode)
 then raise exception 'Expected disabled pre-live environment'; end if;
end$$;
${sql}
do $$begin
 if (select to_jsonb(b) from collection_before b) is distinct from (select to_jsonb(a) from collection_facts a)
 then raise exception 'Historical financial/account/catalogue facts changed'; end if;
 if not exists(select 1 from public.profile_star_control where not test_checkout_enabled and not live_checkout_enabled
 and test_terms_version='profile-stars-test-gbp2-20261214-v2' and live_terms_version='profile-stars-live-gbp2-20261214-v2')
 or not exists(select 1 from public.commerce_offers where id='profile_star_2_gbp' and not live_qualified and live_terms_version='profile-stars-live-gbp2-20261214-v2')
 then raise exception 'Collection controls or terms not safely staged'; end if;
end$$;
${registerMigration ? `insert into supabase_migrations.schema_migrations(version,name,statements)
values('20261214110000','profile_star_collection',array['${sql.replaceAll("'", "''")}']);` : ''}
commit;`
}
