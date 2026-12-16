-- Prepared for explicit owner approval; not a live qualification or activation.
-- Apply only this migration after its local concurrency/RLS checks and a fresh backup.
insert into public.commerce_offers
  (id,amount_minor,currency,kind,product_id,qualified,rights_approval,owner_approval)
values ('collection_english_garden_gbp',400,'GBP','cosmetic','collection-english-garden',true,
  'Original ZenPlay SVG/CSS botanical study; controlled test evaluation only. Commercial artwork qualification remains separate.',
  'Owner approved hosted TEST setup and selected GBP 4 once on 2026-12-12. No live activation authorised.');

create function public.reserve_test_collection_checkout(p_account_id uuid,p_offer_id text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare payment public.support_payments%rowtype; offer public.commerce_offers%rowtype;
begin
  if p_account_id is null then raise exception 'account required'; end if;
  if p_offer_id is distinct from 'collection_english_garden_gbp' then
    return jsonb_build_object('state','unavailable');
  end if;
  select * into offer from public.commerce_offers where id=p_offer_id
    and product_id='collection-english-garden' and amount_minor=400 and currency='GBP'
    and kind='cosmetic' and qualified for share;
  if not found then return jsonb_build_object('state','unavailable'); end if;
  perform pg_advisory_xact_lock(hashtextextended(p_account_id::text || ':' || offer.product_id || ':test',0));
  -- Serialize against financial projection updates as well as other checkouts.
  perform 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and not p.provider_livemode and o.product_id=offer.product_id
    order by p.id for update of p;
  if exists(select 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and not p.provider_livemode and o.product_id=offer.product_id and p.status='paid') then
    return jsonb_build_object('state','owned');
  end if;
  if exists(select 1 from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
    where p.account_id=p_account_id and not p.provider_livemode and o.product_id=offer.product_id
      and (p.status in ('partially_refunded','disputed','dispute_lost')
        or (p.status in ('initiated','failed') and p.offer_id<>p_offer_id))) then
    return jsonb_build_object('state','review');
  end if;
  if (select count(*) from public.support_payments p where p.account_id=p_account_id
    and not p.provider_livemode and p.offer_id=p_offer_id and p.status in ('initiated','failed')) > 1 then
    return jsonb_build_object('state','review');
  end if;
  select * into payment from public.support_payments p where p.account_id=p_account_id
    and not p.provider_livemode and p.offer_id=p_offer_id and p.status in ('initiated','failed')
    order by p.created_at,p.id limit 1;
  if not found then
    insert into public.support_payments(account_id,offer_id,amount_minor,currency,provider_livemode)
      values(p_account_id,offer.id,offer.amount_minor,offer.currency,false) returning * into payment;
  end if;
  return jsonb_build_object('state','available','payment',jsonb_build_object('id',payment.id,
    'account_id',payment.account_id,'offer_id',payment.offer_id,'amount_minor',payment.amount_minor,
    'currency',payment.currency,'checkout_session_id',payment.checkout_session_id,'created_at',payment.created_at));
end;
$$;
revoke all on function public.reserve_test_collection_checkout(uuid,text) from public,anon,authenticated;
grant execute on function public.reserve_test_collection_checkout(uuid,text) to service_role;
