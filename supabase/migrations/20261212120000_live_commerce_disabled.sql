-- Live infrastructure only. Both activation switches and every live offer stay OFF.
alter table public.commerce_offers add column live_qualified boolean not null default false;
alter table public.commerce_offers add column live_terms_version text;
alter table public.support_payments add column terms_version text;
create table public.commerce_live_control (
  singleton boolean primary key default true check(singleton),
  checkout_enabled boolean not null default false,
  policies_ready boolean not null default false,
  contract_delivery_ready boolean not null default false,
  check(not checkout_enabled or (policies_ready and contract_delivery_ready))
);
insert into public.commerce_live_control(singleton) values(true);
alter table public.commerce_live_control enable row level security;
revoke all on public.commerce_live_control from public,anon,authenticated;
grant all on public.commerce_live_control to service_role;

create function public.reserve_live_profile_checkout(p_account_id uuid,p_offer_id text,p_terms_version text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare payment public.support_payments%rowtype; offer public.commerce_offers%rowtype;
begin
  if not exists(select 1 from public.commerce_live_control where checkout_enabled and policies_ready and contract_delivery_ready) then
    return jsonb_build_object('state','unavailable');
  end if;
  if p_account_id is null or p_offer_id is distinct from 'profile_meadow_2_gbp' then raise exception 'unsupported live offer'; end if;
  select * into offer from public.commerce_offers where id=p_offer_id and live_qualified and kind='cosmetic'
    and amount_minor=200 and currency='GBP' and product_id='profile-meadow'
    and live_terms_version=p_terms_version and p_terms_version is not null;
  if not found then return jsonb_build_object('state','unavailable'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_account_id::text||':profile-meadow:live',0));
  perform 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and p.provider_livemode and o.product_id=offer.product_id order by p.id for update of p;
  if exists(select 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and p.provider_livemode and o.product_id=offer.product_id and p.status='paid') then
    return jsonb_build_object('state','owned');
  end if;
  if exists(select 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and p.provider_livemode and o.product_id=offer.product_id
    and (p.status in ('disputed','dispute_lost') or (p.status in ('initiated','failed') and (p.offer_id<>p_offer_id or p.terms_version is distinct from p_terms_version)))) then
    return jsonb_build_object('state','review');
  end if;
  select * into payment from public.support_payments p where p.account_id=p_account_id and p.provider_livemode
    and p.offer_id=p_offer_id and p.terms_version=p_terms_version and p.status in ('initiated','failed') order by p.created_at,p.id limit 1;
  if not found then
    insert into public.support_payments(account_id,offer_id,amount_minor,currency,provider_livemode,terms_version)
      values(p_account_id,offer.id,offer.amount_minor,offer.currency,true,p_terms_version) returning * into payment;
  end if;
  return jsonb_build_object('state','available','payment',jsonb_build_object('id',payment.id,'account_id',payment.account_id,
    'offer_id',payment.offer_id,'amount_minor',payment.amount_minor,'currency',payment.currency,'created_at',payment.created_at,
    'checkout_session_id',payment.checkout_session_id));
end; $$;
revoke all on function public.reserve_live_profile_checkout(uuid,text,text) from public,anon,authenticated;
grant execute on function public.reserve_live_profile_checkout(uuid,text,text) to service_role;

-- Restoration and financial maintenance continue while new checkout is disabled.
create function public.read_live_cosmetic_entitlements(p_account_id uuid)
returns table("productId" text,"paymentId" uuid)
language sql stable security definer set search_path='' as $$
  select distinct on(o.product_id) o.product_id,p.id from public.support_payments p
  join public.commerce_offers o on o.id=p.offer_id
  where p.account_id=p_account_id and p.provider_livemode and p.status='paid' and p.paid_at is not null
    and o.kind='cosmetic' and o.live_qualified order by o.product_id,p.created_at,p.id;
$$;
revoke all on function public.read_live_cosmetic_entitlements(uuid) from public,anon,authenticated;
grant execute on function public.read_live_cosmetic_entitlements(uuid) to service_role;

-- Mode-bound event projection; no change to the existing test recorder.
create or replace function public.record_verified_live_payment_event(
  p_provider_event_id text, p_provider_event_type text, p_provider_object_id text,
  p_payment_id uuid, p_account_id uuid, p_event_type text, p_amount_minor integer,
  p_currency text, p_occurred_at timestamptz, p_payment_intent_id text default null
) returns boolean language plpgsql security definer set search_path = '' as $$
declare
  payment public.support_payments%rowtype;
  inserted_count integer;
  paid_time timestamptz;
  refund_amount integer;
  dispute text;
  next_status text;
begin
  if p_payment_id is null then raise exception 'payment association required'; end if;
  select * into payment from public.support_payments where id = p_payment_id for update;
  if not found or payment.account_id is distinct from p_account_id then raise exception 'payment/account association mismatch' using errcode = '23514'; end if;
  if payment.provider_livemode is distinct from true then raise exception 'live-mode payment required'; end if;
  if p_currency is distinct from payment.currency or p_amount_minor is null or p_amount_minor < 0 or p_amount_minor > payment.amount_minor then raise exception 'payment facts mismatch'; end if;
  if p_event_type in ('payment_succeeded','payment_initiated') and p_amount_minor <> payment.amount_minor then raise exception 'payment amount mismatch'; end if;
  if payment.payment_intent_id is not null and p_payment_intent_id is distinct from payment.payment_intent_id then raise exception 'payment intent mismatch'; end if;
  insert into public.support_payment_events(provider, provider_livemode, provider_event_id, provider_event_type, provider_object_id,
    payment_id, account_id, event_type, amount_minor, currency, occurred_at)
  values('stripe', true, p_provider_event_id, p_provider_event_type, p_provider_object_id,
    p_payment_id, p_account_id, p_event_type, p_amount_minor, p_currency, p_occurred_at)
  on conflict (provider, provider_event_id) do nothing;
  get diagnostics inserted_count = row_count;
  if inserted_count = 0 then return false; end if;
  select min(occurred_at) into paid_time from public.support_payment_events where payment_id = p_payment_id and event_type = 'payment_succeeded';
  select coalesce(max(amount_minor),0) into refund_amount from public.support_payment_events where payment_id = p_payment_id and event_type in ('refund_partial','refund_full');
  -- Resolve each dispute independently; a won dispute never clears another open/lost one.
  select case when bool_or(state = 'dispute_lost') then 'dispute_lost'
              when bool_or(state = 'dispute_opened') then 'disputed' else null end into dispute
  from (select distinct on (provider_object_id) event_type as state
    from public.support_payment_events where payment_id = p_payment_id and event_type like 'dispute_%'
    order by provider_object_id, occurred_at desc,
      case event_type when 'dispute_lost' then 3 when 'dispute_won' then 2 else 1 end desc) latest;
  next_status := case when dispute is not null then dispute
    when refund_amount >= payment.amount_minor then 'refunded'
    when refund_amount > 0 then 'partially_refunded'
    when paid_time is not null then 'paid'
    when exists(select 1 from public.support_payment_events where payment_id = p_payment_id and event_type = 'payment_failed') then 'failed'
    when exists(select 1 from public.support_payment_events where payment_id = p_payment_id and event_type = 'payment_cancelled') then 'cancelled'
    else 'initiated' end;
  update public.support_payments set status = next_status, pre_dispute_status = null,
    payment_intent_id = coalesce(payment_intent_id, p_payment_intent_id), paid_at = paid_time, updated_at = now()
    where id = p_payment_id;
  return true;
end;
$$;
revoke all on function public.record_verified_live_payment_event(text,text,text,uuid,uuid,text,integer,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.record_verified_live_payment_event(text,text,text,uuid,uuid,text,integer,text,timestamptz,text) to service_role;
