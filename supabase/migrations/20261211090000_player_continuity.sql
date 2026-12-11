-- ZP09. Prepared for an ISOLATED database first. No production application authorised.
create table public.player_continuity (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  document jsonb not null check (
    jsonb_typeof(document) = 'object' and document ?& array['version','values','archive'] and document->'version' = '1'::jsonb
    and jsonb_typeof(document->'values') = 'object'
    and jsonb_typeof(document->'archive') = 'object'
    and octet_length(document::text) <= 8388608
  )
);
alter table public.player_continuity enable row level security;
revoke all on public.player_continuity from public, anon, authenticated;
grant select on public.player_continuity to authenticated;
grant insert (revision, document), update (revision, document) on public.player_continuity to authenticated;
create policy continuity_read on public.player_continuity for select to authenticated using ((select auth.uid()) = owner_id);
create policy continuity_insert on public.player_continuity for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy continuity_update on public.player_continuity for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create function public.sync_player_continuity(expected_revision bigint, next_document jsonb)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null or expected_revision < 0 then raise exception 'Authentication and valid revision required'; end if;
  if expected_revision = 0 then
    insert into public.player_continuity(revision, document) values (1, next_document) on conflict do nothing;
    return found;
  end if;
  update public.player_continuity set revision = revision + 1, document = next_document
    where owner_id = auth.uid() and revision = expected_revision;
  return found;
end;
$$;
revoke all on function public.sync_player_continuity(bigint, jsonb) from public, anon;
grant execute on function public.sync_player_continuity(bigint, jsonb) to authenticated;

-- Bring the older private favourite selector into line with all eight games.
alter table public.private_profiles drop constraint private_profiles_favourite_game_id_check;
alter table public.private_profiles add constraint private_profiles_favourite_game_id_check check (
  favourite_game_id is null or favourite_game_id in ('solitaire','sudoku','pairs','word-search','noughts-crosses','fifteen','mahjong','flags')
);
