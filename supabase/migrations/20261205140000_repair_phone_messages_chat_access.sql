-- Repair the smartphone Messages app chat table API access.
grant select, insert on public.lagos_hustle_chat to authenticated;
alter table public.lagos_hustle_chat enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname='public' and tablename='lagos_hustle_chat' and policyname='lh_chat_send'
  ) then
    create policy lh_chat_send on public.lagos_hustle_chat
      for insert to authenticated
      with check (
        player_id in (select id from public.players where user_id=auth.uid())
      );
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public' and tablename='lagos_hustle_chat'
  ) then
    alter publication supabase_realtime add table public.lagos_hustle_chat;
  end if;
end $$;

notify pgrst, 'reload schema';
