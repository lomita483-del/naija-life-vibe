-- One court only: retire the Federal Court of Law (anyone inside is moved to the High Court), and shift the Summit Island pins 100 m east with the mountain.
do $$
declare hc uuid; fed uuid[];
begin
  select id into hc from public.locations where slug='michael-high-court' and city_id='michael_city' limit 1;
  select coalesce(array_agg(id),'{}') into fed from public.locations where slug='michael-federal-court';
  update public.players set location_id=hc where location_id = any(fed);
  update public.player_presence set location_id=hc where location_id = any(fed);
  update public.locations set enabled=false, updated_at=now() where id = any(fed);
end $$;
update public.locations set map_x=map_x+21.7, updated_at=now() where slug in ('michael-gym','michael-mountain-carpark') and city_id='michael_city';
