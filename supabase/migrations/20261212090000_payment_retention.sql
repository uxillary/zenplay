-- ZP11 retention controls. Apply only after the hosted retention plan is approved.
-- Ordinary financial facts remain immutable; only this owner-controlled routine
-- may remove an unnecessary account link or erase records past their policy date.
alter table public.support_payments add column account_unlinked_at timestamptz;
alter table public.support_payments add column retention_provider_reviewed_at timestamptz;
alter table public.support_payments add column retention_test_cleanup_after timestamptz;

create table public.commerce_retention_subjects (
  account_id uuid primary key,
  deleted_at timestamptz,
  test_cleanup_after timestamptz,
  check (deleted_at is not null or test_cleanup_after is not null)
);
create table public.commerce_retention_holds (
  payment_id uuid primary key references public.support_payments(id) on delete restrict,
  reason_code text not null check (reason_code in ('dispute','refund','tax','legal','security','provider_review')),
  review_due_at timestamptz not null,
  released_at timestamptz
);
create table public.commerce_retention_runs (
  id uuid primary key default gen_random_uuid(),
  ran_at timestamptz not null default now(),
  dry_run boolean not null,
  counts jsonb not null
);
alter table public.commerce_retention_subjects enable row level security;
alter table public.commerce_retention_holds enable row level security;
alter table public.commerce_retention_runs enable row level security;
revoke all on public.commerce_retention_subjects, public.commerce_retention_holds, public.commerce_retention_runs from public,anon,authenticated;
grant all on public.commerce_retention_subjects, public.commerce_retention_holds, public.commerce_retention_runs to service_role;

create function public.queue_deleted_commerce_account() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from public.support_payments where account_id=old.id) then
    insert into public.commerce_retention_subjects(account_id,deleted_at) values(old.id,now())
    on conflict(account_id) do update set deleted_at=coalesce(commerce_retention_subjects.deleted_at,excluded.deleted_at);
  end if;
  return old;
end;
$$;
revoke all on function public.queue_deleted_commerce_account() from public,anon,authenticated,service_role;
create trigger queue_deleted_commerce_account after delete on auth.users
for each row execute function public.queue_deleted_commerce_account();
-- Capture pre-existing deleted account links too, conservatively starting review now.
insert into public.commerce_retention_subjects(account_id,deleted_at)
select distinct p.account_id,now() from public.support_payments p
where p.account_id is not null and not exists(select 1 from auth.users u where u.id=p.account_id);

create function public.commerce_accounting_expiry(p_activity timestamptz) returns timestamptz
language sql immutable set search_path='' as $$
  select make_timestamptz(
    extract(year from p_activity at time zone 'Europe/London')::integer
    + case when to_char(p_activity at time zone 'Europe/London','MMDD')>='0406' then 7 else 6 end,
    2,1,0,0,0,'Europe/London');
$$;
revoke all on function public.commerce_accounting_expiry(timestamptz) from public,anon,authenticated;
grant execute on function public.commerce_accounting_expiry(timestamptz) to service_role;

create function public.plan_commerce_retention(p_at timestamptz default now())
returns table(payment_id uuid,action text,reason text,provider_review_required boolean,
  account_id uuid,provider_livemode boolean,checkout_session_id text,payment_intent_id text,last_activity timestamptz)
language sql stable security definer set search_path='' as $$
with facts as (
  select p.*,o.kind,s.deleted_at,s.test_cleanup_after,
    greatest(p.created_at,p.updated_at,coalesce(max(e.ingested_at),p.created_at),coalesce(max(e.occurred_at),p.created_at)) as last_activity,
    greatest(p.created_at,coalesce(p.paid_at,p.created_at),coalesce(max(e.occurred_at) filter(where e.event_type in
      ('payment_succeeded','refund_partial','refund_full','dispute_won','dispute_lost')),p.created_at)) as financial_activity
  from public.support_payments p join public.commerce_offers o on o.id=p.offer_id
  left join public.commerce_retention_subjects s on s.account_id=p.account_id
  left join public.support_payment_events e on e.payment_id=p.id
  where not exists(select 1 from public.commerce_retention_holds h where h.payment_id=p.id and h.released_at is null)
    and p.status<>'disputed'
  group by p.id,o.kind,s.deleted_at,s.test_cleanup_after
), choices as (
  select f.*,case
    when not f.provider_livemode and coalesce(f.retention_test_cleanup_after,f.test_cleanup_after)<=p_at
      and f.last_activity<=p_at-interval '30 days' then 'purge'
    when f.provider_livemode and f.kind='support' and f.paid_at is null and f.status in ('failed','cancelled')
      and not exists(select 1 from public.support_payment_events e where e.payment_id=f.id and e.event_type in
        ('payment_succeeded','refund_partial','refund_full','dispute_opened','dispute_won','dispute_lost'))
      and f.last_activity<=p_at-interval '90 days' then 'purge'
    when f.provider_livemode and f.kind='support' and f.paid_at is not null
      and public.commerce_accounting_expiry(f.financial_activity)<=p_at then 'purge'
    when f.deleted_at<=p_at-interval '30 days' and f.account_id is not null and f.account_unlinked_at is null then 'unlink'
    else null end as next_action
  from facts f
)
select c.id,c.next_action,case when c.next_action='unlink' then 'deleted_account_30_days'
  when not c.provider_livemode then 'registered_test_data_30_days'
  when c.paid_at is null and c.status in ('failed','cancelled') then 'closed_unpaid_90_days'
  else 'accounting_period_elapsed' end,
  c.retention_provider_reviewed_at is null or c.retention_provider_reviewed_at<c.last_activity,
  c.account_id,c.provider_livemode,c.checkout_session_id,c.payment_intent_id,c.last_activity
from choices c where c.next_action is not null;
$$;
revoke all on function public.plan_commerce_retention(timestamptz) from public,anon,authenticated;
grant execute on function public.plan_commerce_retention(timestamptz) to service_role;

create function public.confirm_commerce_provider_review(p_payment_id uuid,p_expected_activity timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare actual timestamptz;
begin
  perform 1 from public.support_payments where id=p_payment_id for update;
  if not found then raise exception 'payment unavailable';end if;
  select last_activity into actual from public.plan_commerce_retention() where payment_id=p_payment_id;
  if actual is null or actual is distinct from p_expected_activity then
    raise exception 'retention facts changed; review again' using errcode='23514';
  end if;
  update public.support_payments set retention_provider_reviewed_at=now() where id=p_payment_id;
end;
$$;
revoke all on function public.confirm_commerce_provider_review(uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.confirm_commerce_provider_review(uuid,timestamptz) to service_role;

create or replace function public.reject_support_payment_event_mutation() returns trigger
language plpgsql set search_path='' as $$
begin
  -- A browser/service-role caller cannot forge current_user=postgres by setting
  -- a custom GUC. Only the security-definer retention routine enables this path.
  if current_user='postgres' and current_setting('zenplay.retention_operation',true)='on' then
    if tg_op='DELETE' then return old; end if;
    if new.account_id is null and (to_jsonb(new)-'account_id')=(to_jsonb(old)-'account_id') then return new; end if;
  end if;
  raise exception 'support payment events are immutable' using errcode='42501';
end;
$$;
revoke all on function public.reject_support_payment_event_mutation() from public,anon,authenticated,service_role;

create function public.run_commerce_retention(p_dry_run boolean default true,p_limit integer default 200,p_test_only boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  item record; checked record; previous_setting text;
  purged integer:=0; unlinked integer:=0; blocked integer:=0; candidates integer:=0;
  result jsonb;
begin
  if p_dry_run is null or p_test_only is null or p_limit is null or p_limit<1 or p_limit>1000 then raise exception 'invalid retention run'; end if;
  if not pg_try_advisory_xact_lock(91212090000) then raise exception 'retention already running'; end if;
  previous_setting:=current_setting('zenplay.retention_operation',true);
  perform set_config('zenplay.retention_operation','on',true);
  for item in select * from public.plan_commerce_retention() where not p_test_only or provider_livemode=false order by provider_review_required,payment_id limit p_limit loop
    perform 1 from public.support_payments where id=item.payment_id for update skip locked;
    if not found then continue; end if;
    -- Recheck after taking the payment lock; webhook facts/holds can change.
    select * into checked from public.plan_commerce_retention() where payment_id=item.payment_id;
    if not found then continue; end if;
    candidates:=candidates+1;
    if checked.provider_review_required then blocked:=blocked+1;continue;end if;
    if checked.action='purge' then
      purged:=purged+1;
      if not p_dry_run then
        delete from public.commerce_retention_holds where payment_id=checked.payment_id and released_at is not null;
        delete from public.support_payment_events where payment_id=checked.payment_id;
        delete from public.support_payments where id=checked.payment_id;
      end if;
    else
      unlinked:=unlinked+1;
      if not p_dry_run then
        update public.support_payment_events set account_id=null where payment_id=checked.payment_id;
        update public.support_payments p set account_id=null,account_unlinked_at=now(),
          retention_test_cleanup_after=coalesce(p.retention_test_cleanup_after,
            (select s.test_cleanup_after from public.commerce_retention_subjects s where s.account_id=p.account_id))
          where id=checked.payment_id;
      end if;
    end if;
  end loop;
  perform set_config('zenplay.retention_operation',coalesce(previous_setting,''),true);
  result:=jsonb_build_object('candidates',candidates,'purge',purged,'unlink',unlinked,'blocked_provider_review',blocked,'dry_run',p_dry_run);
  if not p_dry_run then
    delete from public.commerce_retention_subjects s where not exists(select 1 from public.support_payments p where p.account_id=s.account_id);
    delete from public.commerce_retention_runs where ran_at<now()-interval '30 days';
    insert into public.commerce_retention_runs(dry_run,counts) values(false,result);
  end if;
  return result;
end;
$$;
revoke all on function public.run_commerce_retention(boolean,integer,boolean) from public,anon,authenticated;
grant execute on function public.run_commerce_retention(boolean,integer,boolean) to service_role;
-- No destructive schedule is enabled by this migration. Activation is separate,
-- after dry-run review. Provider review/holds remain mandatory for eligible rows.
