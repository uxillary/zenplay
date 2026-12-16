-- Preserve review registrations for existing test users, including users without payments.
-- No eligibility dates, provider guards or deletion permissions are broadened.
create or replace function public.run_commerce_retention(p_dry_run boolean default true,p_limit integer default 200,p_test_only boolean default false)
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
    delete from public.commerce_retention_subjects s
      where not exists(select 1 from public.support_payments p where p.account_id=s.account_id)
        and not exists(select 1 from auth.users u where u.id=s.account_id);
    delete from public.commerce_retention_runs where ran_at<now()-interval '30 days';
    insert into public.commerce_retention_runs(dry_run,counts) values(false,result);
  end if;
  return result;
end;
$$;
revoke all on function public.run_commerce_retention(boolean,integer,boolean) from public,anon,authenticated;
grant execute on function public.run_commerce_retention(boolean,integer,boolean) to service_role;
