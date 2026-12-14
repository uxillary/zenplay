-- FINAL opening step, only after provider/webhook/build checks and explicit approval.
begin;
lock table public.commerce_live_control,public.profile_star_control,public.commerce_offers in share row exclusive mode;
do $$begin
if exists(select 1 from public.support_payments where provider_livemode) then raise exception 'Initial launch only: inspect existing live payments';end if;
if exists(select 1 from public.commerce_offers where live_qualified and id<>'profile_star_2_gbp') then raise exception 'Only stars may be qualified';end if;
if not exists(select 1 from public.profile_star_control where singleton and not test_checkout_enabled and live_terms_version='profile-stars-live-gbp2-20261214-v2' and md5(live_terms_text)='2c248f94b47d0d1a07fb1e0ca17f086e') then raise exception 'Accepted star contract changed';end if;
if not exists(select 1 from public.commerce_offers where id='profile_star_2_gbp' and amount_minor=200 and currency='GBP' and product_id='profile-stars' and live_terms_version='profile-stars-live-gbp2-20261214-v2') then raise exception 'Accepted offer changed';end if;
if not exists(select 1 from public.commerce_live_control where singleton and not checkout_enabled and policies_ready and contract_delivery_ready) or not exists(select 1 from public.profile_star_control where singleton and live_checkout_enabled) or not exists(select 1 from public.commerce_offers where id='profile_star_2_gbp' and live_qualified) then raise exception 'Launch prerequisites not staged';end if;end$$;
update public.commerce_live_control set checkout_enabled=true where singleton;
commit;
