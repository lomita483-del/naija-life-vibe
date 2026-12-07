-- Phone "Updates" app: one feed of personal system notices, government announcements and admin broadcasts.
create or replace function public.updates_feed() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); loc uuid;
begin
  select location_id into loc from public.players where id=me;
  return coalesce((select json_agg(x order by x.at desc) from (
    select * from (
      select 'p'||n.id::text as id,'system' as kind,n.title,n.body,n.created_at as at from public.rp_notify n where n.player_id=me order by n.id desc limit 40
    ) a
    union all
    select * from (
      select 'g'||g.id::text,'government',g.title||case when g.author_title is not null then ' ('||g.author_title||')' else '' end,g.body,g.created_at from public.gov_announcements g order by g.created_at desc limit 40
    ) b
    union all
    select * from (
      select 'a'||a.id::text,case when lower(coalesce(a.priority,'')) in ('urgent','high','critical') then 'server' else 'broadcast' end,a.title,a.body,a.created_at
        from public.admin_announcements a
       where a.active and coalesce(a.starts_at,a.created_at)<=now() and (a.ends_at is null or a.ends_at>now())
         and (a.location_id is null or a.location_id=loc) and lower(coalesce(a.audience,'all')) not like '%admin%'
       order by a.created_at desc limit 40
    ) c
  ) x),'[]'::json);
end $$;
revoke all on function public.updates_feed() from public, anon;
grant execute on function public.updates_feed() to authenticated;
