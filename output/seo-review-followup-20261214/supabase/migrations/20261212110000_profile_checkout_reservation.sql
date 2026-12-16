-- Prepared for owner approval. TEST ONLY; no live grants/configuration.
-- Keep historical £1.99 rows and financial facts unchanged when pricing changes.
alter table public.commerce_offers drop constraint commerce_offers_product_id_key;
create index commerce_offers_product on public.commerce_offers(product_id);
insert into public.commerce_offers(id,amount_minor,currency,kind,product_id,qualified,rights_approval,owner_approval)
values('profile_meadow_2_gbp',200,'GBP','cosmetic','profile-meadow',true,
  'Original ZenPlay CSS geometry; no external artwork. Test qualification only.',
  'Owner chose Meadow at GBP 2 one time and 14-day full refund, 2026-12-12. Live activation not approved.');

create function public.reserve_test_profile_checkout(p_account_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare payment public.support_payments%rowtype;
begin
  if p_account_id is null then raise exception 'account required'; end if;
  -- Every request for this account/product shares the same transaction lock.
  perform pg_advisory_xact_lock(hashtextextended(p_account_id::text || ':profile-meadow:test',0));
  -- Lock existing financial rows too, so a concurrent webhook cannot change an
  -- initiated row to paid between our ownership check and reservation lookup.
  perform 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and not p.provider_livemode and o.product_id='profile-meadow'
    order by p.id for update of p;
  if not exists(select 1 from public.commerce_offers where id='profile_meadow_2_gbp' and amount_minor=200
    and currency='GBP' and kind='cosmetic' and product_id='profile-meadow' and qualified) then
    return jsonb_build_object('state','unavailable');
  end if;
  if exists(select 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and not p.provider_livemode and o.product_id='profile-meadow' and p.status='paid') then
    return jsonb_build_object('state','owned');
  end if;
  if exists(select 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and not p.provider_livemode and o.product_id='profile-meadow'
      and (p.status in ('disputed','dispute_lost') or (p.status in ('initiated','failed') and p.offer_id<>'profile_meadow_2_gbp'))) then
    return jsonb_build_object('state','review');
  end if;
  select * into payment from public.support_payments p where p.account_id=p_account_id
    and not p.provider_livemode and p.offer_id='profile_meadow_2_gbp' and p.status in ('initiated','failed')
    order by p.created_at,p.id limit 1;
  if not found then
    insert into public.support_payments(account_id,offer_id,amount_minor,currency,provider_livemode)
      values(p_account_id,'profile_meadow_2_gbp',200,'GBP',false) returning * into payment;
  end if;
  return jsonb_build_object('state','available','payment',jsonb_build_object('id',payment.id,
    'account_id',payment.account_id,'offer_id',payment.offer_id,'amount_minor',payment.amount_minor,'currency',payment.currency,
    'checkout_session_id',payment.checkout_session_id,'created_at',payment.created_at));
end;
$$;
revoke all on function public.reserve_test_profile_checkout(uuid) from public,anon,authenticated;
grant execute on function public.reserve_test_profile_checkout(uuid) to service_role;
