-- Instant delivery: let participants read their own messages and publish dm_msgs to Realtime.
drop policy if exists dm_msgs_select_own on public.dm_msgs;
create policy dm_msgs_select_own on public.dm_msgs for select to authenticated
  using (sender in (select id from public.players where user_id=(select auth.uid())) or receiver in (select id from public.players where user_id=(select auth.uid())));
alter table public.dm_msgs replica identity full;
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='dm_msgs') then
    alter publication supabase_realtime add table public.dm_msgs;
  end if;
end $$;
revoke all on function public._dm_num(uuid), public._dm_need_sim(uuid), public._dm_online(uuid) from public, anon, authenticated;
