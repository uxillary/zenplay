-- Exact named approval required before applying to the existing hosted project.
-- No checkout/policy/delivery switch or offer qualification is enabled here.
create table public.profile_star_purchase_confirmations (
 payment_id uuid primary key references public.support_payments(id) on delete cascade,
 issued_at timestamptz not null,
 issue_kind text not null check(issue_kind in ('at_payment','historical_copy')),
 confirmation_text text not null,
 confirmation_sha256 text not null check(confirmation_sha256=encode(sha256(convert_to(confirmation_text,'UTF8')),'hex'))
);
alter table public.profile_star_purchase_confirmations enable row level security;
revoke all on public.profile_star_purchase_confirmations from public,anon,authenticated;
grant select,insert,delete on public.profile_star_purchase_confirmations to service_role;
create trigger star_confirmation_no_update before update on public.profile_star_purchase_confirmations
 for each row execute function public.keep_star_contract_immutable();

create function public.freeze_profile_star_confirmation(p_payment_id uuid,p_historical boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare p public.support_payments%rowtype; c public.profile_star_order_contracts%rowtype;
 issued timestamptz:=clock_timestamp(); body text; kind text;
begin
 select * into p from public.support_payments where id=p_payment_id for update;
 if not found or p.offer_id<>'profile_star_2_gbp' or p.paid_at is null then raise exception 'verified star payment required'; end if;
 if not p_historical and p.status<>'paid' then raise exception 'successful payment required'; end if;
 if exists(select 1 from public.profile_star_purchase_confirmations where payment_id=p.id) then return; end if;
 select * into c from public.profile_star_order_contracts where payment_id=p.id;
 if not found or c.terms_version is distinct from p.terms_version or p.amount_minor<>200 or p.currency<>'GBP'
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
  ||E'\nProduct: one decorative profile star\nQuantity: 1 star\nUnit price: GBP 2.00\nTotal paid: GBP 2.00\nDelivery charge: GBP 0.00\nNo subscription. Uxillary is not VAT-registered; no VAT is charged.'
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

-- Preserve old orders and terms. Replacement copies are labelled honestly.
do $$declare p record;begin
 for p in select id from public.support_payments where offer_id='profile_star_2_gbp' and paid_at is not null
 loop perform public.freeze_profile_star_confirmation(p.id,true);end loop;
end;$$;

create function public.freeze_paid_star_confirmation() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.offer_id='profile_star_2_gbp' and new.status='paid' and new.paid_at is not null then
  perform public.freeze_profile_star_confirmation(new.id,false);
 end if;
 return new;
end; $$;
revoke all on function public.freeze_paid_star_confirmation() from public,anon,authenticated;
create trigger star_confirmation_before_delivery after insert or update of status,paid_at,payment_intent_id on public.support_payments
 for each row execute function public.freeze_paid_star_confirmation();

create or replace function public.read_profile_star_count(p_account_id uuid,p_livemode boolean)
returns integer language sql stable security definer set search_path='' as $$
 select count(*)::integer from public.support_payments p
 join public.profile_star_order_contracts c on c.payment_id=p.id
 join public.profile_star_purchase_confirmations f on f.payment_id=p.id
 where p.account_id=p_account_id and p.provider_livemode=p_livemode and p.offer_id='profile_star_2_gbp'
 and p.amount_minor=200 and p.currency='GBP' and p.status='paid' and p.paid_at is not null and c.terms_version=p.terms_version;
$$;

create function public.read_profile_star_confirmed_orders(p_account_id uuid,p_livemode boolean,p_payment_id uuid default null)
returns table(id uuid,amount_minor integer,currency text,status text,created_at timestamptz,terms_version text,terms_sha256 text,terms_text text,
 confirmation_text text,confirmation_sha256 text,confirmation_issued_at timestamptz,confirmation_kind text)
language sql stable security definer set search_path='' as $$
 select p.id,p.amount_minor,p.currency,p.status,p.created_at,c.terms_version,c.terms_sha256,c.terms_text,
 f.confirmation_text,f.confirmation_sha256,f.issued_at,f.issue_kind
 from public.support_payments p join public.profile_star_order_contracts c on c.payment_id=p.id
 left join public.profile_star_purchase_confirmations f on f.payment_id=p.id
 where p.account_id=p_account_id and p.provider_livemode=p_livemode and p.offer_id='profile_star_2_gbp'
 and (p_payment_id is null or p.id=p_payment_id)
 order by p.created_at desc,p.id desc limit 100;
$$;
revoke all on function public.read_profile_star_confirmed_orders(uuid,boolean,uuid) from public,anon,authenticated;
grant execute on function public.read_profile_star_confirmed_orders(uuid,boolean,uuid) to service_role;
