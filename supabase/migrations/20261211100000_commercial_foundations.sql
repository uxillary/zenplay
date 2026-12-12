-- ZP11 local preparation only. Do not apply to production without owner approval.
create table public.commerce_offers (
  id text primary key,
  amount_minor integer not null check (amount_minor > 0),
  currency text not null check (currency = 'GBP'),
  kind text not null check (kind in ('support', 'cosmetic')),
  product_id text unique,
  qualified boolean not null default false,
  rights_approval text,
  owner_approval text,
  check (kind = 'support' or product_id is not null),
  check (not qualified or kind = 'support' or (rights_approval is not null and owner_approval is not null)),
  unique (id, amount_minor, currency)
);
insert into public.commerce_offers(id, amount_minor, currency, kind, qualified) values
  ('support_2_gbp',200,'GBP','support',true),
  ('support_5_gbp',500,'GBP','support',true),
  ('support_10_gbp',1000,'GBP','support',true);
-- Proposed pricing only; checkout does not accept this offer. No assets or rights invented.
insert into public.commerce_offers(id, amount_minor, currency, kind, product_id) values
  ('collection_pilot_gbp',299,'GBP','cosmetic','collection-pilot');
alter table public.commerce_offers enable row level security;
revoke all on public.commerce_offers from public, anon, authenticated;
grant all on public.commerce_offers to service_role;
alter table public.support_payments drop constraint support_payments_offer_id_check;
alter table public.support_payments drop constraint support_payment_offer_amount;
alter table public.support_payments add constraint commercial_offer_amount
  foreign key (offer_id, amount_minor, currency) references public.commerce_offers(id, amount_minor, currency);

-- Restoration is a projection of trusted financial records, never a client-writable grant.
-- Conservative pilot policy: any refund suspends access; an open/lost dispute blocks it.
create function public.read_verified_cosmetic_entitlements(p_account_id uuid)
returns table ("productId" text, "paymentId" uuid)
language sql stable security definer set search_path = '' as $$
  select distinct on (o.product_id) o.product_id, p.id
  from public.support_payments p join public.commerce_offers o on o.id = p.offer_id
  where p.account_id = p_account_id and p.provider_livemode = false and p.status = 'paid' and p.paid_at is not null
    and o.kind = 'cosmetic' and o.qualified
  order by o.product_id, p.created_at, p.id;
$$;
revoke all on function public.read_verified_cosmetic_entitlements(uuid) from public, anon, authenticated;
grant execute on function public.read_verified_cosmetic_entitlements(uuid) to service_role;

-- Retain the existing append-only receipt transaction and unique provider-event boundary.
-- Recompute from all facts so webhook arrival order cannot restore refunded ownership.
create or replace function public.record_verified_support_payment_event(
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
  if payment.provider_livemode is distinct from false then raise exception 'test-mode payment required'; end if;
  if p_currency is distinct from payment.currency or p_amount_minor is null or p_amount_minor < 0 or p_amount_minor > payment.amount_minor then raise exception 'payment facts mismatch'; end if;
  if p_event_type in ('payment_succeeded','payment_initiated') and p_amount_minor <> payment.amount_minor then raise exception 'payment amount mismatch'; end if;
  if payment.payment_intent_id is not null and p_payment_intent_id is distinct from payment.payment_intent_id then raise exception 'payment intent mismatch'; end if;
  insert into public.support_payment_events(provider, provider_event_id, provider_event_type, provider_object_id,
    payment_id, account_id, event_type, amount_minor, currency, occurred_at)
  values('stripe', p_provider_event_id, p_provider_event_type, p_provider_object_id,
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
revoke all on function public.record_verified_support_payment_event(text,text,text,uuid,uuid,text,integer,text,timestamptz,text) from public, anon, authenticated;
grant execute on function public.record_verified_support_payment_event(text,text,text,uuid,uuid,text,integer,text,timestamptz,text) to service_role;
