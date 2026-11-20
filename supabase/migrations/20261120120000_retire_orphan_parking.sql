-- Retire visitor-parking locations whose buildings were removed from the map, and free anyone saved inside them.
do $$
declare uni uuid; orphan uuid[];
begin
  select id into uni from public.locations where slug='michael-university' and city_id='michael_city' limit 1;
  select coalesce(array_agg(id),'{}') into orphan from public.locations where slug in ('michael-uni-visitors-n','michael-uni-visitors-s','michael-gov-visitors-w','michael-gov-visitors-e');
  update public.players set location_id=uni where location_id = any(orphan);
  update public.player_presence set location_id=uni where location_id = any(orphan);
  update public.locations set enabled=false, updated_at=now() where id = any(orphan);
end $$;
