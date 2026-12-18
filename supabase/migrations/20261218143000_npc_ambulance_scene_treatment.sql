-- OASIS CITY: persist the knockout position and require an on-scene NPC treatment sequence.
alter table public.player_emergencies
  add column if not exists knockout_x double precision,
  add column if not exists knockout_z double precision,
  add column if not exists city_id text not null default 'michael_city',
  add column if not exists npc_treatment_started_at timestamptz;

create or replace function public.player_emergency_knockout(_x double precision, _z double precision, _city text)
returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); eid uuid;
begin
  update public.players set health=0,updated_at=now() where id=me;
  update public.lagos_hustle_state set health=0,updated_at=now() where player_id=me;
  select id into eid from public.player_emergencies where player_id=me and status='active' for update;
  if eid is null then
    insert into public.player_emergencies(player_id,knockout_x,knockout_z,city_id)
    values(me,_x,_z,coalesce(nullif(_city,''),'michael_city')) returning id into eid;
  else
    update public.player_emergencies set knockout_x=_x,knockout_z=_z,city_id=coalesce(nullif(_city,''),'michael_city')
    where id=eid;
  end if;
  return json_build_object('id',eid,'status','active','remaining',10,'message','You have been knocked out.');
end $$;

create or replace function public.player_emergency_status()
returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e public.player_emergencies; staff boolean;
begin
  select * into e from public.player_emergencies where player_id=me and status='active' order by created_at desc limit 1;
  staff:=public._h_has(me,array['paramedic','triage_nurse','doctor','consultant','surgeon','medical_director']) or public._is_admin_pid(me);
  return json_build_object(
    'mine',case when e.id is null then null else json_build_object(
      'id',e.id,'status',e.status,'knocked_out_at',e.knocked_out_at,
      'remaining',greatest(0,ceil(extract(epoch from e.death_at-now()))::int),
      'rescue_type',e.rescue_type,'rescue_fee',e.rescue_fee,
      'ambulance_remaining',case when e.ambulance_arrives_at is null then null else greatest(0,ceil(extract(epoch from e.ambulance_arrives_at-now()))::int) end,
      'responder_id',e.responder_id,'responder_name',case when e.responder_id is null then null else public._h_name(e.responder_id) end,
      'knockout_x',e.knockout_x,'knockout_z',e.knockout_z,'city_id',e.city_id,
      'npc_treatment_started_at',e.npc_treatment_started_at
    ) end,
    'open',case when staff then coalesce((
      select json_agg(json_build_object('id',x.id,'player_id',x.player_id,'name',public._h_name(x.player_id),
        'location_id',p.location_id,'rescue_type',x.rescue_type,'requested_at',x.rescue_requested_at,
        'responder_id',x.responder_id,'responder_name',case when x.responder_id is null then null else public._h_name(x.responder_id) end,
        'is_responder',x.responder_id=me))
      from public.player_emergencies x join public.players p on p.id=x.player_id
      where x.status='active' and x.rescue_type='ems'
    ),'[]'::json) end
  );
end $$;

create or replace function public.player_emergency_npc_treatment_start()
returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e public.player_emergencies;
begin
  select * into e from public.player_emergencies where player_id=me and status='active' order by created_at desc limit 1 for update;
  if not found or e.rescue_type<>'npc' then raise exception 'No active NPC ambulance rescue.'; end if;
  if e.ambulance_arrives_at is null or now()<e.ambulance_arrives_at then raise exception 'The ambulance has not reached your location.'; end if;
  if e.npc_treatment_started_at is null then
    update public.player_emergencies set npc_treatment_started_at=now() where id=e.id;
  end if;
  return json_build_object('ok',true,'message','The paramedic is treating you on scene.');
end $$;

create or replace function public.player_emergency_npc_arrive()
returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e public.player_emergencies; heal int:=50;
begin
  select * into e from public.player_emergencies where player_id=me and status='active' order by created_at desc limit 1 for update;
  if not found or e.rescue_type<>'npc' then raise exception 'No active NPC ambulance rescue.'; end if;
  if e.ambulance_arrives_at is null or now()<e.ambulance_arrives_at then raise exception 'The ambulance has not reached your location.'; end if;
  if e.npc_treatment_started_at is null or now()<e.npc_treatment_started_at+interval '5 seconds' then
    raise exception 'The paramedic is still performing emergency treatment.';
  end if;
  update public.players set health=heal,updated_at=now() where id=me;
  update public.lagos_hustle_state set health=heal,hospitalized=false,updated_at=now() where player_id=me;
  update public.player_emergencies set status='rescued',resolved_at=now() where id=e.id;
  return json_build_object('ok',true,'health',heal,'message','The NPC paramedic completed on-scene treatment. You have been restored to 50% health.');
end $$;

revoke all on function public.player_emergency_knockout(double precision,double precision,text) from public, anon;
revoke all on function public.player_emergency_status() from public, anon;
revoke all on function public.player_emergency_npc_treatment_start() from public, anon;
revoke all on function public.player_emergency_npc_arrive() from public, anon;
grant execute on function public.player_emergency_knockout(double precision,double precision,text) to authenticated;
grant execute on function public.player_emergency_status() to authenticated;
grant execute on function public.player_emergency_npc_treatment_start() to authenticated;
grant execute on function public.player_emergency_npc_arrive() to authenticated;
