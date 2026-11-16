create or replace function public.spawn_without_home() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); rb uuid;
begin
  if me is null then return json_build_object('moved',false); end if;
  if exists(select 1 from public.unit_interiors u where u.owner_player_id=me and public._unit_active(u.mode,u.rent_until)) then
    return json_build_object('moved',false); end if;
  select id into rb from public.locations where slug='michael-city-roundabout' limit 1;
  if rb is null then return json_build_object('moved',false); end if;
  update public.players set location_id=rb where id=me;
  return json_build_object('moved',true,'location_id',rb);
end $$;
revoke all on function public.spawn_without_home() from public,anon;
grant execute on function public.spawn_without_home() to authenticated;
