create or replace function public.perform_gov_desk_activity(_activity_id uuid)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := public._rp_me();
  a public.gov_desk_activities%rowtype;
  has_access boolean := false;
  current_energy integer;
begin
  if me is null then raise exception 'You must be logged in to use this office.'; end if;
  select * into a from public.gov_desk_activities where id=_activity_id and enabled=true;
  if not found then raise exception 'This office activity is unavailable.'; end if;
  if a.building='government_house' then
    has_access := public._is_admin_pid(me) or public._office(me,a.office_code);
  else
    has_access := public._is_admin_pid(me)
      or coalesce((public.court_access()::jsonb -> 'zones') ? a.court_zone,false);
  end if;
  if not has_access then raise exception 'You do not hold the required office or court role for this desk.'; end if;
  if exists(select 1 from public.gov_desk_activity_log l where l.player_id=me and l.activity_id=a.id and l.completed_at>now()-interval '10 minutes') then
    raise exception 'Please wait before repeating this desk activity.';
  end if;
  select energy into current_energy from public.players where id=me for update;
  if current_energy is null then raise exception 'Player profile not found.'; end if;
  if current_energy<a.energy_cost then raise exception 'Not enough energy to complete this activity.'; end if;
  update public.players set energy=greatest(0,energy-a.energy_cost),skill_corporate=skill_corporate+a.skill_reward,updated_at=now() where id=me;
  insert into public.gov_desk_activity_log(player_id,activity_id,building,desk_code,activity_code,skill_reward)
  values(me,a.id,a.building,a.desk_code,a.activity_code,a.skill_reward);
  insert into public.player_activity_log(player_id,action) values(me,'Office activity: '||a.activity_name);
  return json_build_object('success',true,'activity',a.activity_name,'desk',a.desk_name,'energy_cost',a.energy_cost,'skill_reward',a.skill_reward);
end;
$$;
revoke all on function public.perform_gov_desk_activity(uuid) from public,anon;
grant execute on function public.perform_gov_desk_activity(uuid) to authenticated;
update public.gov_desk_activities set court_zone='chambers'
where building='high_court' and desk_code='courtroom_bench' and activity_code='open_hearing';
