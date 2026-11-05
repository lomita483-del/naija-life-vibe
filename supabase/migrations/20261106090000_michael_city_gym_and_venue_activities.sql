-- MICHAEL CITY: gym borrowed from Oasis City + venue group activities (gym / football / club) in Michael City.
-- Re-creates the four group-session RPCs unchanged except that the location allowlist also accepts the Michael City venues.
insert into public.locations
  (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
values
  ('michael-gym','Gym & Fitness Centre','Fitness centre with weights, cardio floor and group workouts.','dumbbell',58.5,34.3,1041,true,5,23,
   '{"buildingType":"gym","venue_type":"gym","group_activities":["gym"]}'::jsonb,'michael_city','Entertainment District')
on conflict (slug) do update set name=excluded.name,description=excluded.description,icon=excluded.icon,
  map_x=excluded.map_x,map_y=excluded.map_y,enabled=true,activity_config=excluded.activity_config,
  city_id=excluded.city_id,region=excluded.region,updated_at=now();
update public.locations set activity_config=activity_config||'{"group_activities":["football"]}'::jsonb where slug='michael-stadium';
update public.locations set activity_config=activity_config||'{"group_activities":["club"]}'::jsonb where slug in ('michael-club-party','michael-nightlife-venue');

create or replace function public.lagos_venue_group_start(_location_id uuid, _kind text)
returns json
language plpgsql
security definer
set search_path=''
as $function$
declare
  v_player uuid;
  v_user uuid;
  v_session uuid;
  v_ready timestamptz;
  v_energy numeric;
  v_hunger numeric;
  v_health numeric;
  v_cost numeric;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to start a group activity.'; end if;
  if _kind not in ('gym','football','club') then raise exception 'Unsupported group activity.'; end if;

  if not exists (
    select 1 from public.locations l
    where l.id=_location_id and l.enabled
      and ((_kind='gym' and l.slug in ('oasis-gym','michael-gym'))
        or (_kind='football' and l.slug in ('oasis-national-stadium','michael-stadium'))
        or (_kind='club' and l.slug in ('clubhouse','michael-club-party','michael-nightlife-venue')))
  ) then
    raise exception 'This activity is not available at this venue.';
  end if;

  select p.id,p.user_id into v_player,v_user
  from public.players p
  where p.user_id=(select auth.uid())
    and p.location_id=_location_id
    and not p.is_banned and not p.is_frozen
    and (p.jail_until is null or p.jail_until<=now())
  for update;
  if v_player is null then raise exception 'You must be an eligible player inside this venue.'; end if;

  insert into public.user_stats(user_id,hunger,energy,health)
  select p.user_id,p.hunger,p.energy,p.health
  from public.players p where p.id=v_player
  on conflict (user_id) do nothing;

  select us.energy,us.hunger,us.health into v_energy,v_hunger,v_health
  from public.user_stats us where us.user_id=v_user for update;

  v_cost:=case _kind when 'gym' then 10 when 'football' then 14 else 8 end;
  if coalesce(v_health,0)<=0 or coalesce(v_hunger,0)<=0 then
    raise exception 'You need to recover before joining this activity.';
  end if;
  if coalesce(v_energy,0)<v_cost then raise exception 'You do not have enough energy for this activity.'; end if;

  if exists (
    select 1
    from public.lagos_venue_group_participants gp
    join public.lagos_venue_group_sessions gs on gs.id=gp.session_id
    where gp.player_id=v_player and gs.status='open'
      and gs.created_at>now()-interval '10 minutes'
  ) then
    raise exception 'Finish your current group activity first.';
  end if;

  v_ready:=now()+case _kind when 'gym' then interval '45 seconds'
                              when 'football' then interval '60 seconds'
                              else interval '40 seconds' end;

  insert into public.lagos_venue_group_sessions(location_id,activity_kind,host_player_id,ready_at)
  values (_location_id,_kind,v_player,v_ready)
  returning id into v_session;

  insert into public.lagos_venue_group_participants(session_id,player_id)
  values (v_session,v_player);

  return json_build_object('session_id',v_session,'kind',_kind,'ready_at',v_ready,'participant_count',1);
end;
$function$;

create or replace function public.lagos_venue_group_join(_session_id uuid)
returns json
language plpgsql
security definer
set search_path=''
as $function$
declare
  v_player uuid;
  v_user uuid;
  v_session public.lagos_venue_group_sessions;
  v_energy numeric;
  v_hunger numeric;
  v_health numeric;
  v_cost numeric;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to join a group activity.'; end if;

  -- Lock order is session -> player -> user_stats for join and completion.
  select * into v_session
  from public.lagos_venue_group_sessions s
  where s.id=_session_id
  for update;
  if not found or v_session.status<>'open'
     or v_session.created_at<=now()-interval '10 minutes'
     or v_session.ready_at<=now() then
    raise exception 'This group activity is no longer accepting players.';
  end if;

  if not exists (
    select 1 from public.locations l
    where l.id=v_session.location_id and l.enabled
      and ((v_session.activity_kind='gym' and l.slug in ('oasis-gym','michael-gym'))
        or (v_session.activity_kind='football' and l.slug in ('oasis-national-stadium','michael-stadium'))
        or (v_session.activity_kind='club' and l.slug in ('clubhouse','michael-club-party','michael-nightlife-venue')))
  ) then
    raise exception 'This activity is not available at this venue.';
  end if;

  select p.id,p.user_id into v_player,v_user
  from public.players p
  where p.user_id=(select auth.uid())
    and p.location_id=v_session.location_id
    and not p.is_banned and not p.is_frozen
    and (p.jail_until is null or p.jail_until<=now())
  for update;
  if v_player is null then raise exception 'Travel to this venue before joining the group.'; end if;

  if exists (
    select 1
    from public.lagos_venue_group_participants gp
    join public.lagos_venue_group_sessions gs on gs.id=gp.session_id
    where gp.player_id=v_player and gs.status='open'
      and gs.created_at>now()-interval '10 minutes'
      and gs.id<>_session_id
  ) then
    raise exception 'Finish your current group activity first.';
  end if;

  insert into public.user_stats(user_id,hunger,energy,health)
  select p.user_id,p.hunger,p.energy,p.health
  from public.players p where p.id=v_player
  on conflict (user_id) do nothing;

  select us.energy,us.hunger,us.health into v_energy,v_hunger,v_health
  from public.user_stats us where us.user_id=v_user for update;

  v_cost:=case v_session.activity_kind when 'gym' then 10
                                       when 'football' then 14 else 8 end;
  if coalesce(v_health,0)<=0 or coalesce(v_hunger,0)<=0 then
    raise exception 'You need to recover before joining this activity.';
  end if;
  if coalesce(v_energy,0)<v_cost then raise exception 'You do not have enough energy for this activity.'; end if;

  insert into public.lagos_venue_group_participants(session_id,player_id)
  values (_session_id,v_player)
  on conflict (session_id,player_id) do nothing;

  return json_build_object(
    'session_id',_session_id,
    'kind',v_session.activity_kind,
    'ready_at',v_session.ready_at,
    'participant_count',(select count(*) from public.lagos_venue_group_participants where session_id=_session_id)
  );
end;
$function$;

create or replace function public.lagos_venue_group_complete(_session_id uuid)
returns json
language plpgsql
security definer
set search_path=''
as $function$
declare
  v_player uuid;
  v_session public.lagos_venue_group_sessions;
  v_count integer:=0;
  v_total integer:=0;
  v_energy numeric;
  v_hunger numeric;
  v_health numeric;
  v_energy_cost numeric;
  v_stamina_gain numeric;
  v_fun_gain numeric;
  v_clout_gain integer;
  r record;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to complete a group activity.'; end if;

  -- Lock session first so concurrent finish requests cannot pay twice.
  select * into v_session
  from public.lagos_venue_group_sessions s
  where s.id=_session_id
  for update;
  if not found then raise exception 'Group activity not found.'; end if;

  select p.id into v_player
  from public.players p
  where p.user_id=(select auth.uid())
  for update;
  if v_player is null then raise exception 'Player not found.'; end if;

  if not exists (
    select 1 from public.lagos_venue_group_participants gp
    where gp.session_id=_session_id and gp.player_id=v_player
  ) then
    raise exception 'You did not participate in this group activity.';
  end if;

  if v_session.status='completed' then
    return json_build_object('completed',true,'already_completed',true,
      'participant_count',(select count(*) from public.lagos_venue_group_participants where session_id=_session_id));
  end if;
  if v_session.status<>'open' then raise exception 'This group activity is no longer active.'; end if;
  if v_session.created_at<=now()-interval '10 minutes' then
    update public.lagos_venue_group_sessions set status='cancelled' where id=_session_id;
    return json_build_object('completed',false,'expired',true,'participant_count',0);
  end if;
  if v_session.ready_at>now() then raise exception 'The group activity is still in progress.'; end if;

  if not exists (
    select 1 from public.locations l
    where l.id=v_session.location_id and l.enabled
      and ((v_session.activity_kind='gym' and l.slug in ('oasis-gym','michael-gym'))
        or (v_session.activity_kind='football' and l.slug in ('oasis-national-stadium','michael-stadium'))
        or (v_session.activity_kind='club' and l.slug in ('clubhouse','michael-club-party','michael-nightlife-venue')))
  ) then
    raise exception 'This activity is not available at this venue.';
  end if;

  v_energy_cost:=case v_session.activity_kind when 'gym' then 10
                                               when 'football' then 14 else 8 end;
  v_stamina_gain:=case v_session.activity_kind when 'gym' then 4
                                                when 'football' then 5 else 0 end;
  v_fun_gain:=case v_session.activity_kind when 'gym' then 5
                                           when 'football' then 15 else 16 end;
  v_clout_gain:=case v_session.activity_kind when 'football' then 2
                                             when 'club' then 4 else 0 end;

  for r in
    select gp.player_id,p.user_id
    from public.lagos_venue_group_participants gp
    join public.players p on p.id=gp.player_id
    where gp.session_id=_session_id
      and gp.rewarded_at is null
      and p.location_id=v_session.location_id
      and not p.is_banned and not p.is_frozen
      and (p.jail_until is null or p.jail_until<=now())
    order by gp.player_id
    for update of gp,p
  loop
    v_total:=v_total+1;

    insert into public.user_stats(user_id,hunger,energy,health)
    select p.user_id,p.hunger,p.energy,p.health
    from public.players p where p.id=r.player_id
    on conflict (user_id) do nothing;

    select us.energy,us.hunger,us.health
    into v_energy,v_hunger,v_health
    from public.user_stats us
    where us.user_id=r.user_id
    for update;

    if coalesce(v_health,0)>0 and coalesce(v_hunger,0)>0 and coalesce(v_energy,0)>=v_energy_cost then
      update public.user_stats
      set stamina=least(150,stamina+v_stamina_gain),
          fun=least(100,fun+v_fun_gain),
          energy=greatest(0,energy-v_energy_cost),
          updated_at=now()
      where user_id=r.user_id;

      update public.players p
      set energy=round(us.energy)::smallint,
          clout_points=least(100,p.clout_points+v_clout_gain),
          updated_at=now()
      from public.user_stats us
      where p.id=r.player_id and us.user_id=r.user_id;

      v_count:=v_count+1;
    end if;

    -- Mark each in-venue participant as processed, even if their energy/health made them ineligible.
    update public.lagos_venue_group_participants
    set rewarded_at=now()
    where session_id=_session_id and player_id=r.player_id and rewarded_at is null;
  end loop;

  update public.lagos_venue_group_sessions
  set status='completed',completed_at=now()
  where id=_session_id;

  return json_build_object(
    'completed',true,
    'already_completed',false,
    'kind',v_session.activity_kind,
    'participant_count',v_count,
    'eligible_participants',v_total,
    'total_participants',(select count(*) from public.lagos_venue_group_participants where session_id=_session_id)
  );
end;
$function$;

create or replace function public.lagos_venue_group_list(_location_id uuid, _kind text default null)
returns json
language plpgsql
security definer
set search_path=''
as $function$
declare
  v_player uuid;
begin
  if (select auth.uid()) is null then raise exception 'Sign in to view group activities.'; end if;

  if _kind not in ('gym','football','club') then raise exception 'Unsupported group activity.'; end if;

  if not exists (
    select 1 from public.locations l
    where l.id=_location_id and l.enabled
      and ((_kind='gym' and l.slug in ('oasis-gym','michael-gym'))
        or (_kind='football' and l.slug in ('oasis-national-stadium','michael-stadium'))
        or (_kind='club' and l.slug in ('clubhouse','michael-club-party','michael-nightlife-venue')))
  ) then
    raise exception 'This activity is not available at this venue.';
  end if;

  select p.id into v_player
  from public.players p
  where p.user_id=(select auth.uid())
    and p.location_id=_location_id
    and not p.is_banned and not p.is_frozen
    and (p.jail_until is null or p.jail_until<=now());
  if v_player is null then raise exception 'You must be an eligible player inside this venue.'; end if;

  return coalesce((
    select json_agg(json_build_object(
      'session_id',s.id,
      'kind',s.activity_kind,
      'ready_at',s.ready_at,
      'participant_count',(select count(*) from public.lagos_venue_group_participants gp where gp.session_id=s.id),
      'host_name',(select coalesce(p.display_name,p.username) from public.players p where p.id=s.host_player_id),
      'joined',exists(select 1 from public.lagos_venue_group_participants mine where mine.session_id=s.id and mine.player_id=v_player)
    ) order by s.created_at desc)
    from public.lagos_venue_group_sessions s
    where s.location_id=_location_id
      and s.status='open'
      and s.created_at>now()-interval '10 minutes'
  ),'[]'::json);
end;
$function$;
revoke all on function public.lagos_venue_group_start(uuid,text) from public,anon;
revoke all on function public.lagos_venue_group_join(uuid) from public,anon;
revoke all on function public.lagos_venue_group_complete(uuid) from public,anon;
revoke all on function public.lagos_venue_group_list(uuid,text) from public,anon;
grant execute on function public.lagos_venue_group_start(uuid,text) to authenticated;
grant execute on function public.lagos_venue_group_join(uuid) to authenticated;
grant execute on function public.lagos_venue_group_complete(uuid) to authenticated;
grant execute on function public.lagos_venue_group_list(uuid,text) to authenticated;
