create or replace function public.player_emergency_respawn()
returns json
language plpgsql
security definer
set search_path to ''
as $function$
declare
  me uuid := public._rp_me();
  e public.player_emergencies;
  hospital_id uuid;
begin
  select * into e
    from public.player_emergencies
   where player_id = me and status = 'active'
   order by created_at desc limit 1 for update;
  if not found then raise exception 'No active knockout to resolve.'; end if;
  if now() < e.death_at then
    raise exception 'You must wait until the emergency countdown ends before respawning.';
  end if;
  select l.id into hospital_id
    from public.locations l
   where l.enabled = true
     and (lower(coalesce(l.slug,'')) like '%hospital%'
       or lower(coalesce(l.name,'')) like '%hospital%'
       or lower(coalesce(l.icon,'')) = 'hospital')
   order by (l.city_id = coalesce(nullif(e.city_id,''),'michael_city')) desc, l.sort_order asc
   limit 1;
  if hospital_id is null then
    raise exception 'No active hospital location is configured. Please contact an administrator.';
  end if;
  update public.players set health=25, location_id=hospital_id, updated_at=now() where id=me;
  update public.lagos_hustle_state set health=25, hospitalized=false, updated_at=now() where player_id=me;
  update public.player_emergencies set status='respawned', resolved_at=now() where id=e.id;
  return json_build_object('ok',true,'health',25,'location_id',hospital_id,
    'message','You respawned at the hospital. Your character is recovering and health will regenerate.');
end;
$function$;