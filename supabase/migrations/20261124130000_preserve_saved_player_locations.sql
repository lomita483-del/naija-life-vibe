-- Existing players should remain at their saved location when the game loads.
-- Only assign the Michael City fallback when a character has no valid world location.
create or replace function public.spawn_without_home() returns json
language plpgsql security definer set search_path='' as $$
declare
  me uuid := public._unit_me();
  rb uuid;
  saved_location uuid;
begin
  if me is null then
    return json_build_object('moved',false);
  end if;

  if exists (
    select 1 from public.unit_interiors u
    where u.owner_player_id=me and public._unit_active(u.mode,u.rent_until)
  ) then
    return json_build_object('moved',false);
  end if;

  select p.location_id into saved_location
  from public.players p where p.id=me;

  if saved_location is not null and exists (
    select 1 from public.locations l where l.id=saved_location
  ) then
    return json_build_object('moved',false,'reason','saved_location_preserved');
  end if;

  select id into rb from public.locations
  where slug='michael-city-roundabout' and enabled=true limit 1;

  if rb is null then
    return json_build_object('moved',false);
  end if;

  update public.players set location_id=rb,updated_at=now() where id=me;
  return json_build_object('moved',true,'location_id',rb);
end $$;
