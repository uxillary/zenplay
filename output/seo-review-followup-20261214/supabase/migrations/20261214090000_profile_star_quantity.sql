-- Profile stars: additive quantity support. All NEW checkout controls default OFF.
-- Exact named production approval is required before applying this file.
insert into public.commerce_offers(id,amount_minor,currency,kind,product_id,qualified,rights_approval,owner_approval,live_qualified,live_terms_version)
values('profile_star_2_gbp',200,'GBP','cosmetic','profile-stars',true,
 'Original AI-generated ZenPlay artwork; provenance assets/source/profile-stars/v1 and v2.',
 'Owner accepted the profile design and requested readiness at GBP 2 per star on 2026-12-14.',false,'profile-stars-live-gbp2-20261214-v1');

create table public.profile_star_control (
 singleton boolean primary key default true check(singleton),
 test_checkout_enabled boolean not null default false,
 live_checkout_enabled boolean not null default false,
 test_terms_version text not null, live_terms_version text not null,
 test_terms_text text not null, live_terms_text text not null,
 test_terms_sha256 text not null check(test_terms_sha256=encode(sha256(convert_to(test_terms_text,'UTF8')),'hex')), live_terms_sha256 text not null check(live_terms_sha256=encode(sha256(convert_to(live_terms_text,'UTF8')),'hex'))
);
insert into public.profile_star_control(singleton,test_terms_version,live_terms_version,test_terms_text,live_terms_text,test_terms_sha256,live_terms_sha256)
values(true,'profile-stars-test-gbp2-20261214-v1','profile-stars-live-gbp2-20261214-v1','TEST ONLY — no real charge. Terms version: profile-stars-test-gbp2-20261214-v1
ZenPlay — one decorative profile star
Seller: Adam Johnston trading as Uxillary
14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom
support@adamj.link | +44 7850 478575 | https://adamj.link

Product and total price: ONE decorative star for the signed-in account, GBP 2 total, once. No subscription or delivery charge. Uxillary has confirmed it is not VAT-registered; no VAT is charged. Each separate confirmed purchase adds one star. Stars are profile decoration, not game currency, a donation, an investment, a chance-based prize or a measure of playing skill. They cannot be spent, transferred, resold or exchanged for money.
Eligibility: UK residents aged 18 or over who are authorised to use the payment method; a UK billing address is required. These declarations do not independently verify age or residence. Stripe hosts payment and ZenPlay never receives full card details. A rejected payment can leave a temporary bank authorisation.
Ordering: sign into the intended account, review this product, total price and terms, request immediate delivery, then review and pay in Stripe Checkout. Correct errors before paying. Returning from checkout or a pending authorisation does not prove payment. Restore/check stars before retrying an uncertain order; unfinished checkouts are resumed rather than charged twice.
Delivery: one star is added automatically after a verified payment event. The profile badge evolves according to the verified total. No expiry from time away; access lasts while the supported ZenPlay service is available, with no promise of perpetual service or future forms. Purchase, display and restoration require the same account, the current ZenPlay website in a supported modern browser, internet access and fresh verification. Offline, signed-out or unverified sessions show the free profile appearance. Local profile/game exports cannot prove or transfer ownership. Cloud-save sync and public profiles are not included.
Evolution schedule (owned stars): Amber 1; Rose Quartz 2; Peridot 3; Aquamarine 4; Emerald 5; Garnet 6; Opal 8; Nova 10; Moonstone 12; Amethyst 15; Sapphire 18; Tourmaline 22; Aurora 26; Solstice 30; Starlight 35; Eclipse 40; Nebula 50; Supernova 60; Polaris 75; Celestial 100. At GBP 2 each the last form costs GBP 200 in total. Buying beyond 100 increases the count but unlocks no additional form. You can preview all forms without purchasing. Games, hints, accessibility, local saves and earned rewards remain free and independent.
Refunds and cancellation: request a full, no-reason refund within 14 calendar days of payment. Immediate delivery does not waive cancellation or refund rights. No processing fee is deducted. Any refund, including a partial refund, suspends the ONE star from that payment; other purchases are unaffected. An open or lost dispute also suspends its star. A won dispute restores it only if no refund or other blocking dispute remains. A reduced total can move the badge to an earlier form. Contact support about faults, duplicates, lost access, compatibility changes or service withdrawal at any time; statutory rights are unaffected.
Contact/cancellation: email support@adamj.link or use the postal address/phone above with the payment reference, date and amount. Optional cancellation form: To Adam Johnston trading as Uxillary at the contact details above: I cancel my profile star purchase. Ordered/paid on: ____. Payment reference: ____. Name: ____. Address/email: ____. Date: ____. Signature only on paper. Any clear cancellation request is accepted.
Support targets: acknowledgement within two working days; refund decision within five working days after sufficient information; approved refund submitted within five working days. Working days exclude weekends and Scottish bank holidays. Legal deadlines take priority; bank posting times are outside our control. Refunds normally use the original payment method.
Privacy: account identifier, order, accepted contract version, minimal payment/refund/dispute facts and provider references support delivery, restoration, security and financial records. Necessary accounting records are retained under the published privacy policy, normally five years after the relevant 31 January filing deadline, subject to exceptions and holds; routine support normally 12 months after closure. Account deletion does not issue a refund or erase required financial records. See https://playadfree.games/privacy/ and contact support for privacy requests. Never send card details, passwords or sign-in codes.
Language: English. Your statement may show ADMJSKI and Stripe receipts may show Uxillary. Save these terms and your account order confirmation. A Stripe receipt is separate from the full purchase contract.
','Terms version: profile-stars-live-gbp2-20261214-v1
ZenPlay — one decorative profile star
Seller: Adam Johnston trading as Uxillary
14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom
support@adamj.link | +44 7850 478575 | https://adamj.link

Product and total price: ONE decorative star for the signed-in account, GBP 2 total, once. No subscription or delivery charge. Uxillary has confirmed it is not VAT-registered; no VAT is charged. Each separate confirmed purchase adds one star. Stars are profile decoration, not game currency, a donation, an investment, a chance-based prize or a measure of playing skill. They cannot be spent, transferred, resold or exchanged for money.
Eligibility: UK residents aged 18 or over who are authorised to use the payment method; a UK billing address is required. These declarations do not independently verify age or residence. Stripe hosts payment and ZenPlay never receives full card details. A rejected payment can leave a temporary bank authorisation.
Ordering: sign into the intended account, review this product, total price and terms, request immediate delivery, then review and pay in Stripe Checkout. Correct errors before paying. Returning from checkout or a pending authorisation does not prove payment. Restore/check stars before retrying an uncertain order; unfinished checkouts are resumed rather than charged twice.
Delivery: one star is added automatically after a verified payment event. The profile badge evolves according to the verified total. No expiry from time away; access lasts while the supported ZenPlay service is available, with no promise of perpetual service or future forms. Purchase, display and restoration require the same account, the current ZenPlay website in a supported modern browser, internet access and fresh verification. Offline, signed-out or unverified sessions show the free profile appearance. Local profile/game exports cannot prove or transfer ownership. Cloud-save sync and public profiles are not included.
Evolution schedule (owned stars): Amber 1; Rose Quartz 2; Peridot 3; Aquamarine 4; Emerald 5; Garnet 6; Opal 8; Nova 10; Moonstone 12; Amethyst 15; Sapphire 18; Tourmaline 22; Aurora 26; Solstice 30; Starlight 35; Eclipse 40; Nebula 50; Supernova 60; Polaris 75; Celestial 100. At GBP 2 each the last form costs GBP 200 in total. Buying beyond 100 increases the count but unlocks no additional form. You can preview all forms without purchasing. Games, hints, accessibility, local saves and earned rewards remain free and independent.
Refunds and cancellation: request a full, no-reason refund within 14 calendar days of payment. Immediate delivery does not waive cancellation or refund rights. No processing fee is deducted. Any refund, including a partial refund, suspends the ONE star from that payment; other purchases are unaffected. An open or lost dispute also suspends its star. A won dispute restores it only if no refund or other blocking dispute remains. A reduced total can move the badge to an earlier form. Contact support about faults, duplicates, lost access, compatibility changes or service withdrawal at any time; statutory rights are unaffected.
Contact/cancellation: email support@adamj.link or use the postal address/phone above with the payment reference, date and amount. Optional cancellation form: To Adam Johnston trading as Uxillary at the contact details above: I cancel my profile star purchase. Ordered/paid on: ____. Payment reference: ____. Name: ____. Address/email: ____. Date: ____. Signature only on paper. Any clear cancellation request is accepted.
Support targets: acknowledgement within two working days; refund decision within five working days after sufficient information; approved refund submitted within five working days. Working days exclude weekends and Scottish bank holidays. Legal deadlines take priority; bank posting times are outside our control. Refunds normally use the original payment method.
Privacy: account identifier, order, accepted contract version, minimal payment/refund/dispute facts and provider references support delivery, restoration, security and financial records. Necessary accounting records are retained under the published privacy policy, normally five years after the relevant 31 January filing deadline, subject to exceptions and holds; routine support normally 12 months after closure. Account deletion does not issue a refund or erase required financial records. See https://playadfree.games/privacy/ and contact support for privacy requests. Never send card details, passwords or sign-in codes.
Language: English. Your statement may show ADMJSKI and Stripe receipts may show Uxillary. Save these terms and your account order confirmation. A Stripe receipt is separate from the full purchase contract.
','79bf53f064f21f7dda63324829a619246d7602b5ffd73537e13804eeb41be9c9','b8c45ee36a551b3d7e3618f02d3ec9bc3c748d972fe0774ecae29b5b26ff7fb8');
alter table public.profile_star_control enable row level security;
revoke all on public.profile_star_control from public,anon,authenticated;
grant all on public.profile_star_control to service_role;

-- Immutable per-order contract, available even after a later terms update.
create table public.profile_star_order_contracts (
 payment_id uuid primary key references public.support_payments(id) on delete cascade,
 terms_version text not null, terms_sha256 text not null, terms_text text not null,
 check(terms_sha256=encode(sha256(convert_to(terms_text,'UTF8')),'hex')),
 quantity integer not null default 1 check(quantity=1),
 unit_amount_minor integer not null default 200 check(unit_amount_minor=200),
 created_at timestamptz not null default now()
);
alter table public.profile_star_order_contracts enable row level security;
revoke all on public.profile_star_order_contracts from public,anon,authenticated;
grant select,insert,delete on public.profile_star_order_contracts to service_role;
create function public.keep_star_contract_immutable() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'order contract is immutable'; end; $$;
create trigger star_contract_no_update before update on public.profile_star_order_contracts for each row execute function public.keep_star_contract_immutable();

create function public.reserve_profile_star_checkout(p_account_id uuid,p_livemode boolean,p_terms_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payment public.support_payments%rowtype; offer public.commerce_offers%rowtype; controls public.profile_star_control%rowtype;
 expected_version text; expected_text text; expected_hash text;
begin
 if p_account_id is null or p_livemode is null then raise exception 'account and mode required'; end if;
 select * into controls from public.profile_star_control where singleton for share;
 if not found then return jsonb_build_object('state','unavailable'); end if;
 if p_livemode then
  if not controls.live_checkout_enabled or not exists(select 1 from public.commerce_live_control where checkout_enabled and policies_ready and contract_delivery_ready) then return jsonb_build_object('state','unavailable'); end if;
  expected_version:=controls.live_terms_version; expected_text:=controls.live_terms_text; expected_hash:=controls.live_terms_sha256;
 else
  if not controls.test_checkout_enabled then return jsonb_build_object('state','unavailable'); end if;
  expected_version:=controls.test_terms_version; expected_text:=controls.test_terms_text; expected_hash:=controls.test_terms_sha256;
 end if;
 if p_terms_version is distinct from expected_version then return jsonb_build_object('state','unavailable'); end if;
 select * into offer from public.commerce_offers where id='profile_star_2_gbp' and product_id='profile-stars' and amount_minor=200 and currency='GBP' and kind='cosmetic'
  and ((p_livemode and live_qualified and live_terms_version=expected_version) or (not p_livemode and qualified)) for share;
 if not found then return jsonb_build_object('state','unavailable'); end if;
 perform pg_advisory_xact_lock(hashtextextended(p_account_id::text||':profile-stars:'||p_livemode::text,0));
 perform 1 from public.support_payments where account_id=p_account_id and offer_id=offer.id and provider_livemode=p_livemode order by id for update;
 if exists(select 1 from public.support_payments where account_id=p_account_id and offer_id=offer.id and provider_livemode=p_livemode and status in ('disputed','dispute_lost')) then return jsonb_build_object('state','review'); end if;
 if (select count(*) from public.support_payments where account_id=p_account_id and offer_id=offer.id and provider_livemode=p_livemode and status in ('initiated','failed'))>1 then return jsonb_build_object('state','review'); end if;
 select * into payment from public.support_payments where account_id=p_account_id and offer_id=offer.id and provider_livemode=p_livemode and status in ('initiated','failed') order by created_at,id limit 1;
 if found then
  if payment.terms_version is distinct from expected_version then return jsonb_build_object('state','review'); end if;
  if not exists(select 1 from public.profile_star_order_contracts c where c.payment_id=payment.id and c.terms_version=expected_version and c.terms_sha256=expected_hash) then return jsonb_build_object('state','review'); end if;
 else
  insert into public.support_payments(account_id,offer_id,amount_minor,currency,provider_livemode,terms_version)
   values(p_account_id,offer.id,200,'GBP',p_livemode,expected_version) returning * into payment;
  insert into public.profile_star_order_contracts(payment_id,terms_version,terms_sha256,terms_text)
   values(payment.id,expected_version,expected_hash,expected_text);
 end if;
 return jsonb_build_object('state','available','payment',jsonb_build_object('id',payment.id,'account_id',payment.account_id,'offer_id',payment.offer_id,'amount_minor',payment.amount_minor,'currency',payment.currency,'created_at',payment.created_at,'checkout_session_id',payment.checkout_session_id));
end; $$;
revoke all on function public.reserve_profile_star_checkout(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.reserve_profile_star_checkout(uuid,boolean,text) to service_role;

create function public.read_profile_star_count(p_account_id uuid,p_livemode boolean)
returns integer language sql stable security definer set search_path='' as $$
 select count(*)::integer from public.support_payments p join public.profile_star_order_contracts c on c.payment_id=p.id
 where p.account_id=p_account_id and p.provider_livemode=p_livemode and p.offer_id='profile_star_2_gbp'
  and p.amount_minor=200 and p.currency='GBP' and p.status='paid' and p.paid_at is not null and c.terms_version=p.terms_version;
$$;
revoke all on function public.read_profile_star_count(uuid,boolean) from public,anon,authenticated;
grant execute on function public.read_profile_star_count(uuid,boolean) to service_role;

create function public.read_profile_star_orders(p_account_id uuid,p_livemode boolean)
returns table(id uuid,offer_id text,amount_minor integer,currency text,status text,created_at timestamptz,terms_version text,terms_sha256 text,terms_text text)
language sql stable security definer set search_path='' as $$
 select p.id,p.offer_id,p.amount_minor,p.currency,p.status,p.created_at,c.terms_version,c.terms_sha256,c.terms_text
 from public.support_payments p join public.profile_star_order_contracts c on c.payment_id=p.id
 where p.account_id=p_account_id and p.provider_livemode=p_livemode and p.offer_id='profile_star_2_gbp'
 order by p.created_at desc,p.id desc limit 100;
$$;
revoke all on function public.read_profile_star_orders(uuid,boolean) from public,anon,authenticated;
grant execute on function public.read_profile_star_orders(uuid,boolean) to service_role;

-- Fixed cosmetic entitlements must never collapse a quantity product to a boolean.
create or replace function public.read_verified_cosmetic_entitlements(p_account_id uuid)
returns table("productId" text,"paymentId" uuid) language sql stable security definer set search_path='' as $$
 select distinct on(o.product_id) o.product_id,p.id from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
 where p.account_id=p_account_id and p.status='paid' and p.paid_at is not null and not p.provider_livemode
 and o.kind='cosmetic' and o.qualified and o.product_id<>'profile-stars' order by o.product_id,p.created_at,p.id;
$$;
create or replace function public.read_live_cosmetic_entitlements(p_account_id uuid)
returns table("productId" text,"paymentId" uuid) language sql stable security definer set search_path='' as $$
 select distinct on(o.product_id) o.product_id,p.id from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
 where p.account_id=p_account_id and p.provider_livemode and p.status='paid' and p.paid_at is not null
 and o.kind='cosmetic' and o.live_qualified and o.product_id<>'profile-stars' order by o.product_id,p.created_at,p.id;
$$;
