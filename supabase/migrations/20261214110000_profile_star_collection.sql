-- Collection checkout: additive upgrade. Apply only with exact named hosted approval.
-- All new sales are switched OFF; historical contracts/confirmations remain immutable.
alter table public.profile_star_order_contracts drop constraint profile_star_order_contracts_quantity_check;
alter table public.profile_star_order_contracts add constraint star_quantity_range check(quantity between 1 and 25);
-- Preserve catalogue enforcement for every fixed-price offer, and the GBP 2 unit price for stars.
alter table public.support_payments add column offer_unit_amount_minor integer generated always as
 (case when offer_id='profile_star_2_gbp' then 200 else amount_minor end) stored;
alter table public.support_payments drop constraint commercial_offer_amount;
alter table public.support_payments add constraint commercial_offer_unit_amount foreign key
 (offer_id,offer_unit_amount_minor,currency) references public.commerce_offers(id,amount_minor,currency);
alter table public.support_payments add constraint star_total_range check(offer_id<>'profile_star_2_gbp' or (amount_minor between 200 and 5000 and amount_minor%200=0));
update public.profile_star_control set test_checkout_enabled=false,live_checkout_enabled=false,
 test_terms_version='profile-stars-test-gbp2-20261214-v2',live_terms_version='profile-stars-live-gbp2-20261214-v2',
 test_terms_text='TEST ONLY — no real charge. Terms version: profile-stars-test-gbp2-20261214-v2
ZenPlay — decorative profile stars
Seller: Adam Johnston trading as Uxillary
14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom
support@adamj.link | +44 7850 478575 | https://adamj.link

Product and total price: Choose 1–25 decorative stars for the signed-in account, GBP 2 per star, once. Total price is the chosen quantity multiplied by GBP 2, from GBP 2 to GBP 50, shown before payment. No subscription or delivery charge. Uxillary has confirmed it is not VAT-registered; no VAT is charged. Each verified purchase adds exactly the chosen quantity. There are no quantity discounts or random bonuses. Stars are profile decoration, not game currency, a donation, an investment, a chance-based prize or a measure of playing skill. They cannot be spent, transferred, resold or exchanged for money.
Eligibility: UK residents aged 18 or over who are authorised to use the payment method; a UK billing address is required. These declarations do not independently verify age or residence. Stripe hosts payment and ZenPlay never receives full card details. A rejected payment can leave a temporary bank authorisation.
Ordering: sign into the intended account, review this product, total price and terms, request immediate delivery, then review and pay in Stripe Checkout. Correct errors before paying. Returning from checkout or a pending authorisation does not prove payment. Restore/check stars before retrying an uncertain order; unfinished checkouts are resumed rather than charged twice.
Delivery: the purchased quantity is added automatically after a verified payment event. The profile badge evolves according to the verified total. You may wear any unlocked earlier form or auto-evolve, and optionally match its profile accent. Appearance and pinned-goal choices are saved on this device for the account; they do not grant ownership. A downloadable profile card is a personal image, not proof of ownership. No expiry from time away; access lasts while the supported ZenPlay service is available, with no promise of perpetual service or future forms. Purchase, display and restoration require the same account, the current ZenPlay website in a supported modern browser, internet access and fresh verification. Offline, signed-out or unverified sessions show the free profile appearance. Local profile/game exports cannot prove or transfer ownership. Cloud-save sync and public profiles are not included.
Evolution schedule (owned stars): Amber 1; Rose Quartz 2; Peridot 3; Aquamarine 4; Emerald 5; Garnet 6; Opal 8; Nova 10; Moonstone 12; Amethyst 15; Sapphire 18; Tourmaline 22; Aurora 26; Solstice 30; Starlight 35; Eclipse 40; Nebula 50; Supernova 60; Polaris 75; Celestial 100. At GBP 2 each the last form costs GBP 200 in total. Buying beyond 100 increases the count but unlocks no additional form. You can preview all forms without purchasing. Games, hints, accessibility, local saves and earned rewards remain free and independent.
Refunds and cancellation: request a full, no-reason refund within 14 calendar days of payment. Immediate delivery does not waive cancellation or refund rights. No processing fee is deducted. Refunds remove one star for every GBP 2 cumulatively refunded from that order, rounded up for a part-star refund, capped at the purchased quantity. For example, a GBP 2 refund from a five-star GBP 10 order removes one star; GBP 2.01 removes two. Earlier v1 orders retain their original any-refund-removes-one-star terms. Other purchases are unaffected. An open or lost dispute suspends every star from that order. A won dispute restores only its unrefunded stars if no other blocking dispute remains. A reduced total can move the badge to an earlier form. Contact support about faults, duplicates, lost access, compatibility changes or service withdrawal at any time; statutory rights are unaffected.
Contact/cancellation: email support@adamj.link or use the postal address/phone above with the payment reference, date and amount. Optional cancellation form: To Adam Johnston trading as Uxillary at the contact details above: I cancel my profile star purchase. Ordered/paid on: ____. Payment reference: ____. Name: ____. Address/email: ____. Date: ____. Signature only on paper. Any clear cancellation request is accepted.
Support targets: acknowledgement within two working days; refund decision within five working days after sufficient information; approved refund submitted within five working days. Working days exclude weekends and Scottish bank holidays. Legal deadlines take priority; bank posting times are outside our control. Refunds normally use the original payment method.
Privacy: account identifier, order, accepted contract version, minimal payment/refund/dispute facts and provider references support delivery, restoration, security and financial records. Necessary accounting records are retained under the published privacy policy, normally five years after the relevant 31 January filing deadline, subject to exceptions and holds; routine support normally 12 months after closure. Account deletion does not issue a refund or erase required financial records. See https://playadfree.games/privacy/ and contact support for privacy requests. Never send card details, passwords or sign-in codes.
Language: English. Your statement may show ADMJSKI and Stripe receipts may show Uxillary. Save these terms and your account order confirmation. A Stripe receipt is separate from the full purchase contract.
',live_terms_text='Terms version: profile-stars-live-gbp2-20261214-v2
ZenPlay — decorative profile stars
Seller: Adam Johnston trading as Uxillary
14 Haughgate Terrace, Leven, KY8 4RZ, Scotland, United Kingdom
support@adamj.link | +44 7850 478575 | https://adamj.link

Product and total price: Choose 1–25 decorative stars for the signed-in account, GBP 2 per star, once. Total price is the chosen quantity multiplied by GBP 2, from GBP 2 to GBP 50, shown before payment. No subscription or delivery charge. Uxillary has confirmed it is not VAT-registered; no VAT is charged. Each verified purchase adds exactly the chosen quantity. There are no quantity discounts or random bonuses. Stars are profile decoration, not game currency, a donation, an investment, a chance-based prize or a measure of playing skill. They cannot be spent, transferred, resold or exchanged for money.
Eligibility: UK residents aged 18 or over who are authorised to use the payment method; a UK billing address is required. These declarations do not independently verify age or residence. Stripe hosts payment and ZenPlay never receives full card details. A rejected payment can leave a temporary bank authorisation.
Ordering: sign into the intended account, review this product, total price and terms, request immediate delivery, then review and pay in Stripe Checkout. Correct errors before paying. Returning from checkout or a pending authorisation does not prove payment. Restore/check stars before retrying an uncertain order; unfinished checkouts are resumed rather than charged twice.
Delivery: the purchased quantity is added automatically after a verified payment event. The profile badge evolves according to the verified total. You may wear any unlocked earlier form or auto-evolve, and optionally match its profile accent. Appearance and pinned-goal choices are saved on this device for the account; they do not grant ownership. A downloadable profile card is a personal image, not proof of ownership. No expiry from time away; access lasts while the supported ZenPlay service is available, with no promise of perpetual service or future forms. Purchase, display and restoration require the same account, the current ZenPlay website in a supported modern browser, internet access and fresh verification. Offline, signed-out or unverified sessions show the free profile appearance. Local profile/game exports cannot prove or transfer ownership. Cloud-save sync and public profiles are not included.
Evolution schedule (owned stars): Amber 1; Rose Quartz 2; Peridot 3; Aquamarine 4; Emerald 5; Garnet 6; Opal 8; Nova 10; Moonstone 12; Amethyst 15; Sapphire 18; Tourmaline 22; Aurora 26; Solstice 30; Starlight 35; Eclipse 40; Nebula 50; Supernova 60; Polaris 75; Celestial 100. At GBP 2 each the last form costs GBP 200 in total. Buying beyond 100 increases the count but unlocks no additional form. You can preview all forms without purchasing. Games, hints, accessibility, local saves and earned rewards remain free and independent.
Refunds and cancellation: request a full, no-reason refund within 14 calendar days of payment. Immediate delivery does not waive cancellation or refund rights. No processing fee is deducted. Refunds remove one star for every GBP 2 cumulatively refunded from that order, rounded up for a part-star refund, capped at the purchased quantity. For example, a GBP 2 refund from a five-star GBP 10 order removes one star; GBP 2.01 removes two. Earlier v1 orders retain their original any-refund-removes-one-star terms. Other purchases are unaffected. An open or lost dispute suspends every star from that order. A won dispute restores only its unrefunded stars if no other blocking dispute remains. A reduced total can move the badge to an earlier form. Contact support about faults, duplicates, lost access, compatibility changes or service withdrawal at any time; statutory rights are unaffected.
Contact/cancellation: email support@adamj.link or use the postal address/phone above with the payment reference, date and amount. Optional cancellation form: To Adam Johnston trading as Uxillary at the contact details above: I cancel my profile star purchase. Ordered/paid on: ____. Payment reference: ____. Name: ____. Address/email: ____. Date: ____. Signature only on paper. Any clear cancellation request is accepted.
Support targets: acknowledgement within two working days; refund decision within five working days after sufficient information; approved refund submitted within five working days. Working days exclude weekends and Scottish bank holidays. Legal deadlines take priority; bank posting times are outside our control. Refunds normally use the original payment method.
Privacy: account identifier, order, accepted contract version, minimal payment/refund/dispute facts and provider references support delivery, restoration, security and financial records. Necessary accounting records are retained under the published privacy policy, normally five years after the relevant 31 January filing deadline, subject to exceptions and holds; routine support normally 12 months after closure. Account deletion does not issue a refund or erase required financial records. See https://playadfree.games/privacy/ and contact support for privacy requests. Never send card details, passwords or sign-in codes.
Language: English. Your statement may show ADMJSKI and Stripe receipts may show Uxillary. Save these terms and your account order confirmation. A Stripe receipt is separate from the full purchase contract.
',
 test_terms_sha256='08f34fe48d67fae1d0a1e91ac179d659964c1cd2af72775e3c1a77f8ec82a2cd',live_terms_sha256='d27b362e2b8810c8de5918e6c8c9b51ed9891ccd7af70bd83ec3824a9cc5353d';
update public.commerce_offers set live_qualified=false,live_terms_version='profile-stars-live-gbp2-20261214-v2' where id='profile_star_2_gbp';

create function public.reserve_profile_star_collection_checkout(p_account_id uuid,p_livemode boolean,p_terms_version text,p_quantity integer default 1)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payment public.support_payments%rowtype; offer public.commerce_offers%rowtype; controls public.profile_star_control%rowtype;
 expected_version text; expected_text text; expected_hash text;
begin
 if p_quantity is null or p_quantity<1 or p_quantity>25 then raise exception 'quantity must be 1-25'; end if;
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
  if payment.terms_version is distinct from expected_version or payment.amount_minor<>p_quantity*200 then return jsonb_build_object('state','review'); end if;
  if not exists(select 1 from public.profile_star_order_contracts c where c.payment_id=payment.id and c.terms_version=expected_version and c.terms_sha256=expected_hash and c.quantity=p_quantity and c.unit_amount_minor*p_quantity=payment.amount_minor) then return jsonb_build_object('state','review'); end if;
 else
  insert into public.support_payments(account_id,offer_id,amount_minor,currency,provider_livemode,terms_version)
   values(p_account_id,offer.id,200*p_quantity,'GBP',p_livemode,expected_version) returning * into payment;
  insert into public.profile_star_order_contracts(payment_id,terms_version,terms_sha256,terms_text,quantity)
   values(payment.id,expected_version,expected_hash,expected_text,p_quantity);
 end if;
 return jsonb_build_object('state','available','payment',jsonb_build_object('id',payment.id,'account_id',payment.account_id,'offer_id',payment.offer_id,'amount_minor',payment.amount_minor,'currency',payment.currency,'created_at',payment.created_at,'checkout_session_id',payment.checkout_session_id,'star_quantity',p_quantity));
end; $$;
revoke all on function public.reserve_profile_star_collection_checkout(uuid,boolean,text,integer) from public,anon,authenticated;
grant execute on function public.reserve_profile_star_collection_checkout(uuid,boolean,text,integer) to service_role;


-- Retire the old reservation path safely. A stale deployed endpoint cannot reserve against new terms.
create or replace function public.reserve_profile_star_checkout(p_account_id uuid,p_livemode boolean,p_terms_version text)
returns jsonb language sql security definer set search_path='' as $$
 select jsonb_build_object('state','unavailable');
$$;

create or replace function public.freeze_profile_star_confirmation(p_payment_id uuid,p_historical boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare p public.support_payments%rowtype; c public.profile_star_order_contracts%rowtype;
 issued timestamptz:=clock_timestamp(); body text; kind text;
begin
 select * into p from public.support_payments where id=p_payment_id for update;
 if not found or p.offer_id<>'profile_star_2_gbp' or p.paid_at is null then raise exception 'verified star payment required'; end if;
 -- paid_at comes only from a verified success, even if a refund arrived first.
 if not p_historical and p.paid_at is null then raise exception 'successful payment required'; end if;
 if exists(select 1 from public.profile_star_purchase_confirmations where payment_id=p.id) then return; end if;
 select * into c from public.profile_star_order_contracts where payment_id=p.id;
 if not found or c.terms_version is distinct from p.terms_version or p.amount_minor<>c.quantity*c.unit_amount_minor or p.currency<>'GBP'
  or p.payment_intent_id is null or p.payment_intent_id!~'^pi_[A-Za-z0-9_]+$'
  or p.checkout_session_id is null or p.checkout_session_id!~(case when p.provider_livemode then '^cs_live_' else '^cs_test_' end)
 then raise exception 'frozen contract and provider association required'; end if;
 kind:=case when p_historical then 'historical_copy' else 'at_payment' end;
 body:=case when p.provider_livemode then '' else E'TEST ONLY — no real charge\n' end
  ||E'ZenPlay — full profile-star purchase confirmation\nConfirmation reference: '||p.id::text
  ||E'\nIssued (UTC): '||to_char(issued at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ||E'\nIssued for: the purchaser of this private ZenPlay order'
  ||E'\nOrder placed (UTC): '||to_char(p.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ||E'\nPayment first verified (UTC): '||to_char(p.paid_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  ||E'\nPayment reference: '||p.payment_intent_id
  ||E'\nProduct: decorative profile stars\nQuantity: '||c.quantity::text||E' stars\nUnit price: GBP 2.00\nTotal paid: GBP '||to_char(p.amount_minor::numeric/100,'FM999999990.00')||E'\nDelivery charge: GBP 0.00\nNo subscription. Uxillary is not VAT-registered; no VAT is charged.'
  ||E'\nImmediate delivery requested: yes. Cancellation rights waived: no.'
  ||E'\nTerms version: '||c.terms_version||E'\nTerms SHA-256: '||c.terms_sha256
  ||E'\nConfirmation type: '||kind
  ||case when p_historical then E'\nThis is a replacement historical copy, not evidence of when an original confirmation was delivered.' else E'\nThis confirmation was frozen with the verified payment before the star became available.' end
  ||E'\nDelivery: a fixed, personally addressed copy is provided in your private Profile orders while your account and the supported service remain available. Save or print it for your own records before deleting your account.'
  ||E'\nThis records the original successful payment and accepted contract. Later refunds or disputes can change ownership; check your current account status separately.'
  ||E'\n\nCOMPLETE ACCEPTED PURCHASE CONTRACT\n'||c.terms_text;
 insert into public.profile_star_purchase_confirmations(payment_id,issued_at,issue_kind,confirmation_text,confirmation_sha256)
 values(p.id,issued,kind,body,encode(sha256(convert_to(body,'UTF8')),'hex'));
end; $$;
revoke all on function public.freeze_profile_star_confirmation(uuid,boolean) from public,anon,authenticated;
grant execute on function public.freeze_profile_star_confirmation(uuid,boolean) to service_role;


create or replace function public.read_profile_star_count(p_account_id uuid,p_livemode boolean)
returns integer language sql stable security definer set search_path='' as $$
 select coalesce(sum(greatest(0,c.quantity-ceil(coalesce(r.refunded,0)::numeric/200)::integer)),0)::integer
 from public.support_payments p
 join public.profile_star_order_contracts c on c.payment_id=p.id
 join public.profile_star_purchase_confirmations f on f.payment_id=p.id
 left join lateral (select max(e.amount_minor) refunded from public.support_payment_events e
  where e.payment_id=p.id and e.provider_livemode=p_livemode and e.event_type in ('refund_partial','refund_full')) r on true
 where p.account_id=p_account_id and p.provider_livemode=p_livemode and p.offer_id='profile_star_2_gbp'
 and p.amount_minor=c.quantity*c.unit_amount_minor and p.currency='GBP' and p.status in ('paid','partially_refunded')
 and p.paid_at is not null and c.terms_version=p.terms_version;
$$;

-- Refund-before-success must also freeze the original verified purchase contract.
create or replace function public.freeze_paid_star_confirmation() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.offer_id='profile_star_2_gbp' and new.paid_at is not null then
  perform public.freeze_profile_star_confirmation(new.id,false);
 end if;
 return new;
end; $$;

notify pgrst, 'reload schema';
