-- Server-authoritative activities for furnished public venues.
-- Player identity is always resolved from auth.uid(); no client-supplied player IDs.
create table if not exists public.lagos_hustle_venue_actions (
  player_id uuid primary key references public.players(id) on delete cascade,
  action text not null,
  started_at timestamptz not null default now(),
  ready_at timestamptz not null
);
alter table public.lagos_hustle_venue_actions enable row level security;
drop policy if exists "Players can view own venue action" on public.lagos_hustle_venue_actions;
create policy "Players can view own venue action"
  on public.lagos_hustle_venue_actions for select to authenticated
  using (player_id in (select id from public.players where user_id = (select auth.uid())));

create or replace function public.lagos_hustle_begin_venue_activity(_action text)
returns json language plpgsql security definer set search_path = ''
as $function$
declare v_player uuid; v_duration integer; v_existing public.lagos_hustle_venue_actions;
begin
  select p.id into v_player from public.players p where p.user_id = auth.uid() for update;
  if v_player is null then raise exception 'Player not found'; end if;
  if _action not in (
    'gym_run','gym_weights','gym_bench','gym_cycle','salon_haircut','salon_style','salon_wash',
    'school_class','school_study','school_library','hospital_checkup','hospital_treatment',
    'police_report','police_interview','garage_repair','garage_service','stadium_play','stadium_watch',
    'park_relax','park_picnic','club_dance','club_lounge','club_refreshments'
  ) then raise exception 'Unknown venue activity'; end if;
  v_duration := case _action
    when 'gym_run' then 25 when 'gym_weights' then 30 when 'gym_bench' then 30 when 'gym_cycle' then 25
    when 'salon_haircut' then 18 when 'salon_style' then 22 when 'salon_wash' then 12
    when 'school_class' then 35 when 'school_study' then 30 when 'school_library' then 25
    when 'hospital_checkup' then 20 when 'hospital_treatment' then 30
    when 'police_report' then 15 when 'police_interview' then 20
    when 'garage_repair' then 35 when 'garage_service' then 25
    when 'stadium_play' then 30 when 'stadium_watch' then 20
    when 'park_relax' then 18 when 'park_picnic' then 20
    when 'club_dance' then 25 when 'club_lounge' then 18 else 12 end;
  select * into v_existing from public.lagos_hustle_venue_actions a where a.player_id = v_player for update;
  if found and v_existing.ready_at > now() then raise exception 'Finish your current venue activity first.'; end if;
  insert into public.lagos_hustle_venue_actions(player_id,action,started_at,ready_at)
  values(v_player,_action,now(),now()+pg_catalog.make_interval(secs=>v_duration))
  on conflict(player_id) do update set action=excluded.action,started_at=excluded.started_at,ready_at=excluded.ready_at;
  return pg_catalog.json_build_object('action',_action,'duration_seconds',v_duration,'ready_at',now()+pg_catalog.make_interval(secs=>v_duration));
end;
$function$;

create or replace function public.lagos_hustle_complete_venue_activity(_action text)
returns json language plpgsql security definer set search_path = ''
as $function$
declare
  v_player uuid; v_balance bigint; v_state public.lagos_hustle_state;
  v_activity public.lagos_hustle_venue_actions; v_cost bigint:=0; v_energy numeric:=0;
  v_message text; v_vehicle uuid;
begin
  select p.id,p.balance into v_player,v_balance from public.players p where p.user_id=auth.uid() for update;
  if v_player is null then raise exception 'Player not found'; end if;
  select * into v_state from public.lagos_hustle_state s where s.player_id=v_player for update;
  if not found then raise exception 'Player life-sim state not found'; end if;
  select * into v_activity from public.lagos_hustle_venue_actions a where a.player_id=v_player for update;
  if not found or v_activity.action<>_action then raise exception 'Start this activity inside the venue first.'; end if;
  if v_activity.ready_at>now() then raise exception 'This activity is still in progress. Wait for the timer.'; end if;
  if v_state.hospitalized and _action not in ('hospital_checkup','hospital_treatment') then raise exception 'You are hospitalized. Visit the hospital to recover.'; end if;

  case _action
    when 'gym_run' then v_energy:=14;v_message:='Treadmill session complete. Stamina and fitness improved.';update public.lagos_hustle_state set stamina=least(150,stamina+3),fun=least(100,fun+3),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'gym_weights' then v_energy:=18;v_message:='Weight training complete. Strength and stamina improved.';update public.lagos_hustle_state set stamina=least(150,stamina+5),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'gym_bench' then v_energy:=16;v_message:='Bench press session complete. Stamina improved.';update public.lagos_hustle_state set stamina=least(150,stamina+4),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'gym_cycle' then v_energy:=12;v_message:='Cycling session complete. Stamina and fun improved.';update public.lagos_hustle_state set stamina=least(150,stamina+3),fun=least(100,fun+4),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'salon_haircut' then v_cost:=3500;v_message:='Fresh haircut! Your style rating and social status increased.';update public.players set balance=balance-v_cost,style_rating=least(100,coalesce(style_rating,0)+8),updated_at=now() where id=v_player;update public.lagos_hustle_state set social_status=least(100,social_status+3),updated_at=now() where player_id=v_player;
    when 'salon_style' then v_cost:=5000;v_message:='Hair styling complete. Your style rating increased.';update public.players set balance=balance-v_cost,style_rating=least(100,coalesce(style_rating,0)+10),updated_at=now() where id=v_player;update public.lagos_hustle_state set social_status=least(100,social_status+4),updated_at=now() where player_id=v_player;
    when 'salon_wash' then v_cost:=1500;v_message:='Hair wash complete. Hygiene restored.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set hygiene=least(100,hygiene+25),updated_at=now() where player_id=v_player;
    when 'school_class' then v_energy:=8;v_message:='Class completed. Corporate knowledge and tech skills improved.';update public.lagos_hustle_state set corporate_skill=least(100,corporate_skill+3),tech_skill=least(100,tech_skill+2),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'school_study' then v_energy:=7;v_message:='Study session complete. Tech skill improved.';update public.lagos_hustle_state set tech_skill=least(100,tech_skill+3),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'school_library' then v_energy:=6;v_message:='Library research complete. Corporate and tech skills improved.';update public.lagos_hustle_state set corporate_skill=least(100,corporate_skill+2),tech_skill=least(100,tech_skill+1),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'hospital_checkup' then v_cost:=5000;v_message:='Medical check-up complete. Health restored.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set health=least(100,health+20),hospitalized=false,updated_at=now() where player_id=v_player;
    when 'hospital_treatment' then v_cost:=20000;v_message:='Treatment complete. You are recovering well.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set health=100,energy=greatest(energy,60),hunger=greatest(hunger,45),hygiene=greatest(hygiene,60),bladder=greatest(bladder,60),hospitalized=false,updated_at=now() where player_id=v_player;
    when 'police_report' then v_message:='Your incident report was submitted to the station.';update public.players set status_note='Visited the police station',updated_at=now() where id=v_player;
    when 'police_interview' then v_cost:=5000;v_message:='You spoke with the duty officer. Your wanted level was reduced.';update public.players set balance=balance-v_cost,wanted_level=greatest(0,coalesce(wanted_level,0)-1),heat_index=greatest(0,coalesce(heat_index,0)-5),updated_at=now() where id=v_player;
    when 'garage_repair' then
      v_cost:=15000;select ov.id into v_vehicle from public.owned_vehicles ov where ov.player_id=v_player order by ov.condition asc,ov.created_at asc limit 1 for update;
      if v_vehicle is null then raise exception 'You need to own a vehicle before you can repair one.';end if;
      update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.owned_vehicles set condition=least(100,condition+40) where id=v_vehicle;v_message:='Vehicle repaired. Its condition improved by 40 points.';
    when 'garage_service' then
      v_cost:=8000;select ov.id into v_vehicle from public.owned_vehicles ov where ov.player_id=v_player order by ov.condition asc,ov.created_at asc limit 1 for update;
      if v_vehicle is null then raise exception 'You need to own a vehicle before booking a service.';end if;
      update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.owned_vehicles set condition=least(100,condition+20) where id=v_vehicle;v_message:='Vehicle service completed. Condition improved by 20 points.';
    when 'stadium_play' then v_energy:=15;v_message:='Five-a-side football session complete. Stamina and fun improved.';update public.lagos_hustle_state set stamina=least(150,stamina+2),fun=least(100,fun+12),social=least(100,social+5),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'stadium_watch' then v_cost:=1500;v_message:='You watched the match. Fun and social energy improved.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set fun=least(100,fun+18),social=least(100,social+5),updated_at=now() where player_id=v_player;
    when 'park_relax' then v_message:='You relaxed at the park. Fun and social energy improved.';update public.lagos_hustle_state set fun=least(100,fun+12),social=least(100,social+4),energy=least(100,energy+3),updated_at=now() where player_id=v_player;
    when 'park_picnic' then v_cost:=2500;v_message:='Picnic complete. Hunger and fun restored.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set hunger=least(100,hunger+15),fun=least(100,fun+12),social=least(100,social+5),updated_at=now() where player_id=v_player;
    when 'club_dance' then v_energy:=12;v_message:='You owned the dance floor! Fun and social status increased.';update public.lagos_hustle_state set fun=least(100,fun+22),social_status=least(100,social_status+8),energy=greatest(0,energy-v_energy),updated_at=now() where player_id=v_player;
    when 'club_lounge' then v_cost:=5000;v_message:='VIP lounge hangout complete. Fun and social status improved.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set fun=least(100,fun+10),social_status=least(100,social_status+5),updated_at=now() where player_id=v_player;
    when 'club_refreshments' then v_cost:=3500;v_message:='You bought soft drinks and refreshments.';update public.players set balance=balance-v_cost,updated_at=now() where id=v_player;update public.lagos_hustle_state set fun=least(100,fun+8),hunger=least(100,hunger+5),updated_at=now() where player_id=v_player;
    else raise exception 'Unknown venue activity';
  end case;
  if v_cost>0 and v_balance<v_cost then raise exception 'Insufficient funds for this activity.';end if;
  if v_energy>v_state.energy then raise exception 'Not enough Energy for this activity.';end if;
  delete from public.lagos_hustle_venue_actions where player_id=v_player;
  return pg_catalog.json_build_object('message',v_message,'cost',v_cost,'reward',0,'balance',(select p.balance from public.players p where p.id=v_player));
end;
$function$;

revoke all on function public.lagos_hustle_begin_venue_activity(text) from public,anon;
revoke all on function public.lagos_hustle_complete_venue_activity(text) from public,anon;
grant execute on function public.lagos_hustle_begin_venue_activity(text) to authenticated;
grant execute on function public.lagos_hustle_complete_venue_activity(text) to authenticated;
