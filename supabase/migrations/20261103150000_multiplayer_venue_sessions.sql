-- Shared, server-authoritative venue sessions for gym workouts, stadium football and club socials.
create table if not exists public.lagos_venue_group_sessions (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  activity_kind text not null check (activity_kind in ('gym','football','club')),
  host_player_id uuid not null references public.players(id) on delete cascade,
  status text not null default 'open' check (status in ('open','completed','cancelled')),
  created_at timestamptz not null default now(),
  ready_at timestamptz not null,
  completed_at timestamptz
);
create index if not exists lagos_venue_group_sessions_open_idx
  on public.lagos_venue_group_sessions(location_id, activity_kind, created_at desc)
  where status='open';
create table if not exists public.lagos_venue_group_participants (
  session_id uuid not null references public.lagos_venue_group_sessions(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  joined_at timestamptz not null default now(),
  rewarded_at timestamptz,
  primary key(session_id,player_id)
);
create index if not exists lagos_venue_group_participants_player_idx
  on public.lagos_venue_group_participants(player_id, joined_at desc);
alter table public.lagos_venue_group_sessions enable row level security;
alter table public.lagos_venue_group_participants enable row level security;
revoke all on public.lagos_venue_group_sessions, public.lagos_venue_group_participants from anon, authenticated;

create or replace function public.lagos_venue_group_start(_location_id uuid, _kind text)
returns json language plpgsql security definer set search_path=''
as $$
declare v_player uuid; v_session uuid; v_ready timestamptz;
begin
  if auth.uid() is null then raise exception 'Sign in to start a group activity.'; end if;
  if _kind not in ('gym','football','club') then raise exception 'Unsupported group activity.'; end if;
  select p.id into v_player from public.players p
    where p.user_id=(select auth.uid()) and p.location_id=_location_id for update;
  if v_player is null then raise exception 'You must be inside this venue to start a group activity.'; end if;
  if exists(select 1 from public.lagos_venue_group_participants gp
    join public.lagos_venue_group_sessions gs on gs.id=gp.session_id
    where gp.player_id=v_player and gs.status='open' and gs.ready_at>now()) then
    raise exception 'You are already in an active group activity.';
  end if;
  v_ready:=now()+case _kind when 'gym' then interval '45 seconds' when 'football' then interval '60 seconds' else interval '40 seconds' end;
  insert into public.lagos_venue_group_sessions(location_id,activity_kind,host_player_id,ready_at)
    values(_location_id,_kind,v_player,v_ready) returning id into v_session;
  insert into public.lagos_venue_group_participants(session_id,player_id) values(v_session,v_player);
  return json_build_object('session_id',v_session,'kind',_kind,'ready_at',v_ready,'participant_count',1);
end $$;

create or replace function public.lagos_venue_group_join(_session_id uuid)
returns json language plpgsql security definer set search_path=''
as $$
declare v_player uuid; v_session public.lagos_venue_group_sessions;
begin
  if auth.uid() is null then raise exception 'Sign in to join a group activity.'; end if;
  select p.id into v_player from public.players p where p.user_id=(select auth.uid()) for update;
  if v_player is null then raise exception 'Player not found.'; end if;
  select * into v_session from public.lagos_venue_group_sessions s where s.id=_session_id for update;
  if not found or v_session.status<>'open' or v_session.ready_at<=now() then raise exception 'This group activity is no longer accepting players.'; end if;
  if not exists(select 1 from public.players p where p.id=v_player and p.location_id=v_session.location_id) then
    raise exception 'Travel to this venue before joining the group.';
  end if;
  if exists(select 1 from public.lagos_venue_group_participants gp
    join public.lagos_venue_group_sessions gs on gs.id=gp.session_id
    where gp.player_id=v_player and gs.status='open' and gs.ready_at>now()) then
    raise exception 'Finish your current group activity first.';
  end if;
  insert into public.lagos_venue_group_participants(session_id,player_id)
    values(_session_id,v_player) on conflict do nothing;
  return json_build_object('session_id',_session_id,'kind',v_session.activity_kind,'ready_at',v_session.ready_at,
    'participant_count',(select count(*) from public.lagos_venue_group_participants where session_id=_session_id));
end $$;

create or replace function public.lagos_venue_group_complete(_session_id uuid)
returns json language plpgsql security definer set search_path=''
as $$
declare v_player uuid; v_session public.lagos_venue_group_sessions; v_count integer:=0; r record;
begin
  if auth.uid() is null then raise exception 'Sign in to complete a group activity.'; end if;
  select p.id into v_player from public.players p where p.user_id=(select auth.uid()) for update;
  if v_player is null then raise exception 'Player not found.'; end if;
  select * into v_session from public.lagos_venue_group_sessions s where s.id=_session_id for update;
  if not found then raise exception 'Group activity not found.'; end if;
  if not exists(select 1 from public.lagos_venue_group_participants gp where gp.session_id=_session_id and gp.player_id=v_player) then
    raise exception 'You did not participate in this group activity.';
  end if;
  if v_session.status='completed' then
    return json_build_object('completed',true,'already_completed',true,'participant_count',
      (select count(*) from public.lagos_venue_group_participants where session_id=_session_id));
  end if;
  if v_session.status<>'open' or v_session.ready_at>now() then raise exception 'The group activity is still in progress.'; end if;
  -- Only players who are still physically at this venue qualify for the shared reward.
  for r in
    select gp.player_id from public.lagos_venue_group_participants gp
    join public.players p on p.id=gp.player_id and p.location_id=v_session.location_id
    where gp.session_id=_session_id and gp.rewarded_at is null
    for update of gp
  loop
    if v_session.activity_kind='gym' then
      update public.lagos_hustle_state set stamina=least(150,stamina+4),fun=least(100,fun+5),
        social=least(100,social+3),energy=greatest(0,energy-10),updated_at=now() where player_id=r.player_id;
    elsif v_session.activity_kind='football' then
      update public.lagos_hustle_state set stamina=least(150,stamina+5),fun=least(100,fun+15),
        social=least(100,social+8),energy=greatest(0,energy-14),updated_at=now() where player_id=r.player_id;
    else
      update public.lagos_hustle_state set fun=least(100,fun+16),social=least(100,social+10),
        social_status=least(100,social_status+4),energy=greatest(0,energy-8),updated_at=now() where player_id=r.player_id;
    end if;
    update public.lagos_venue_group_participants set rewarded_at=now()
      where session_id=_session_id and player_id=r.player_id and rewarded_at is null;
    v_count:=v_count+1;
  end loop;
  update public.lagos_venue_group_sessions set status='completed',completed_at=now() where id=_session_id;
  return json_build_object('completed',true,'already_completed',false,'participant_count',v_count,'kind',v_session.activity_kind);
end $$;

create or replace function public.lagos_venue_group_list(_location_id uuid, _kind text default null)
returns json language plpgsql security definer set search_path=''
as $$
declare v_player uuid;
begin
  if auth.uid() is null then raise exception 'Sign in to view group activities.'; end if;
  select p.id into v_player from public.players p where p.user_id=(select auth.uid()) and p.location_id=_location_id;
  if v_player is null then raise exception 'You must be inside this venue to view its group activities.'; end if;
  return coalesce((select json_agg(json_build_object('session_id',s.id,'kind',s.activity_kind,'ready_at',s.ready_at,
    'participant_count',(select count(*) from public.lagos_venue_group_participants gp where gp.session_id=s.id),
    'host_name',(select coalesce(p.display_name,p.username) from public.players p where p.id=s.host_player_id)))
    from public.lagos_venue_group_sessions s where s.location_id=_location_id and s.status='open'
      and s.ready_at>now() and (_kind is null or s.activity_kind=_kind)), '[]'::json);
end $$;

revoke all on function public.lagos_venue_group_start(uuid,text) from public,anon;
revoke all on function public.lagos_venue_group_join(uuid) from public,anon;
revoke all on function public.lagos_venue_group_complete(uuid) from public,anon;
revoke all on function public.lagos_venue_group_list(uuid,text) from public,anon;
grant execute on function public.lagos_venue_group_start(uuid,text) to authenticated;
grant execute on function public.lagos_venue_group_join(uuid) to authenticated;
grant execute on function public.lagos_venue_group_complete(uuid) to authenticated;
grant execute on function public.lagos_venue_group_list(uuid,text) to authenticated;
