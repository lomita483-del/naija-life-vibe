-- EASTFIELD OASIS CITY travel: a coach line and flights between Oasis City and its Eastfield copy.
-- (Server checks treat Eastfield buildings as their originals, so the new stand has its own slug and is not renamed.)
insert into public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region) values
 ('mainland-efcity-bus','Eastfield Oasis City Bus Stand','Coach stand beside the Eastfield Oasis City Transit Hub. Buses run to and from the original Transit Hub and Eastfield town.','bus',716,79,1104,true,0,23,'{"buildingType":"bus_stand","terminal":true}'::jsonb,'michael_city','Eastfield Oasis City')
on conflict (slug) do update set name=excluded.name,description=excluded.description,map_x=excluded.map_x,map_y=excluded.map_y,region=excluded.region,activity_config=excluded.activity_config;

insert into public.bus_routes(from_slug,to_slug,fare,minutes,sort)
select a,b,f,m,s from (values
 ('michael-transit-hub','mainland-efcity-bus',6500,9,9),('mainland-efcity-bus','michael-transit-hub',6500,9,10),
 ('mainland-eastfield-bus','mainland-efcity-bus',2500,4,11),('mainland-efcity-bus','mainland-eastfield-bus',2500,4,12)
) v(a,b,f,m,s) on conflict (from_slug,to_slug) do nothing;

insert into public.air_destinations(code,city,country,base_price,duration_min,enabled) values
 ('EOC','Eastfield Oasis City','Oasis Mainland',90000,25,true),
 ('OAS','Oasis City','Oasis Mainland',90000,25,true)
on conflict (code) do update set enabled=true;

-- Boarding a flight to one of the two Oasis cities lands you at that city's airport.
create or replace function public.air_board_flight(_booking uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b public.air_bookings; f public.air_flights; lid uuid;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-airport','Airport terminal');
  select * into b from public.air_bookings where id=_booking and player_id=me for update;
  if not found then raise exception 'Booking not found.'; end if;
  if b.status<>'checked_in' then raise exception 'Check in first.'; end if;
  select * into f from public.air_flights where id=b.flight_id;
  if f.status<>'boarding' then raise exception 'Boarding has not opened for this flight.'; end if;
  update public.air_luggage set status='loaded' where booking_id=b.id and status='checked';
  if f.dest_code in ('EOC','OAS') then
    select id into lid from public.locations where slug=case f.dest_code when 'EOC' then 'eastfield-airport' else 'michael-airport' end;
    update public.air_bookings set status='flown',updated_at=now() where id=b.id;
    if lid is not null then update public.players set location_id=lid,updated_at=now() where id=me; end if;
    return json_build_object('ok',true,'location_id',lid,'message','Landed at '||case f.dest_code when 'EOC' then 'Eastfield Oasis City' else 'Oasis City' end||' airport. Welcome!');
  end if;
  update public.air_bookings set status='boarded',updated_at=now() where id=b.id;
  return json_build_object('ok',true,'message','Boarded '||f.flight_no||'. Enjoy your flight.');
end $$;
