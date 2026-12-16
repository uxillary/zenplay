-- Prepared only. Accounts remain private; this separate table stores explicit showcase consent.
begin;
create table public.profile_showcases (
  account_id uuid primary key references auth.users(id) on delete cascade,
  slug text not null unique default substr(replace(gen_random_uuid()::text,'-',''),1,24),
  display_name text not null check (char_length(display_name) between 2 and 32),
  published boolean not null default false,
  suspended boolean not null default false,
  show_stars boolean not null default false,
  show_collections boolean not null default false,
  worn_star text,
  consent_version text not null,
  consent_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profile_showcases enable row level security;
revoke all on public.profile_showcases from anon,authenticated;
grant select,insert,update,delete on public.profile_showcases to service_role;

create function public.publish_collection_showcase(p_account_id uuid,p_name text,p_stars boolean,p_collections boolean,p_worn text)
returns setof public.profile_showcases language sql security definer set search_path='' as $$
  insert into public.profile_showcases(account_id,display_name,published,show_stars,show_collections,worn_star,consent_version)
  values(p_account_id,p_name,true,p_stars,p_collections,p_worn,'2026-12-14-v1')
  on conflict(account_id) do update set display_name=excluded.display_name,published=true,show_stars=excluded.show_stars,
    show_collections=excluded.show_collections,worn_star=excluded.worn_star,consent_version=excluded.consent_version,consent_at=now(),updated_at=now()
  returning *;
$$;
revoke all on function public.publish_collection_showcase(uuid,text,boolean,boolean,text) from public,anon,authenticated;
grant execute on function public.publish_collection_showcase(uuid,text,boolean,boolean,text) to service_role;
commit;
