-- MICHAEL CITY: additive second-city seed and secure intercity bookings.
-- Existing Oasis City and Downtown locations and player records are preserved.
alter table public.locations drop constraint if exists locations_city_id_check;
alter table public.locations add constraint locations_city_id_check
  check (city_id = any (array['oasis'::text,'downtown'::text,'michael_city'::text]));

insert into public.locations
  (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
values
  ('michael-airport','Airport','MICHAEL CITY International Airport: terminal, runway, taxiways and control tower.','airport',48,8,1000,true,0,23,'{"buildingType":"airport","terminal":true}'::jsonb,'michael_city','Airport District'),
  ('michael-stadium','Stadium','Oval football and events stadium with stands, floodlights and player facilities.','stadium',83,13,1001,true,0,23,'{"buildingType":"stadium"}'::jsonb,'michael_city','Stadium District'),
  ('michael-island','Island (Bridge Access)','Offshore island reached by the Michael Island Bridge.','island',7,28,1002,true,0,23,'{"buildingType":"island"}'::jsonb,'michael_city','Island District'),
  ('michael-club-party','Club Party','Premium nightclub with VIP entrance, DJ booth and dance floor.','club',14,24,1003,true,18,5,'{"buildingType":"club"}'::jsonb,'michael_city','Nightlife District'),
  ('michael-lounge','Lounge','Glass-fronted premium lounge with outdoor seating.','lounge',14,31,1004,true,10,3,'{"buildingType":"lounge"}'::jsonb,'michael_city','Nightlife District'),
  ('michael-bar','Bar','Neighbourhood bar with counter and seating.','bar',15,37,1005,true,10,3,'{"buildingType":"bar"}'::jsonb,'michael_city','Nightlife District'),
  ('michael-university','University Campus','Campus with lecture halls, library, hostels and student grounds.','university',38,26,1006,true,6,22,'{"buildingType":"university"}'::jsonb,'michael_city','University District'),
  ('michael-government','Government Building','Civic administrative complex.','government',59,26,1007,true,8,18,'{"buildingType":"government"}'::jsonb,'michael_city','Civic District'),
  ('michael-federal-court','Federal Court of Law','Federal courthouse with courtrooms and security entrance.','court',73,26,1008,true,8,18,'{"buildingType":"court"}'::jsonb,'michael_city','Legal District'),
  ('michael-high-court','High Court','Separate High Court complex.','court',86,28,1009,true,8,18,'{"buildingType":"court"}'::jsonb,'michael_city','Legal District'),
  ('michael-social-grounds','Social Grounds','Public gardens, benches, walking paths and gathering space.','park',96,33,1010,true,0,23,'{"buildingType":"park"}'::jsonb,'michael_city','Beachfront District'),
  ('michael-estates','Estates','Gated residential estates with houses, gardens and internal roads.','house',16,48,1011,true,0,23,'{"buildingType":"estate"}'::jsonb,'michael_city','Residential District'),
  ('michael-residential-area','Residential Area','Mixed Nigerian residential neighbourhood.','house',9,57,1012,true,0,23,'{"buildingType":"residential"}'::jsonb,'michael_city','Residential District'),
  ('michael-retail-shops','Retail Shops','Independent commercial storefronts and shopping row.','shop',29,45,1013,true,8,22,'{"buildingType":"retail"}'::jsonb,'michael_city','Commercial District'),
  ('michael-boutique','Boutique','Fashion boutique with display windows and fitting rooms.','boutique',41,45,1014,true,9,21,'{"buildingType":"boutique"}'::jsonb,'michael_city','Commercial District'),
  ('michael-car-dealership','Car Dealership','Vehicle showroom, outdoor displays and inspection area.','car',43,54,1015,true,8,19,'{"buildingType":"dealership"}'::jsonb,'michael_city','Commercial District'),
  ('michael-city-roundabout','City Roundabout','Central landscaped roundabout and city monument.','roundabout',52,51,1016,true,0,23,'{"buildingType":"roundabout"}'::jsonb,'michael_city','Central District'),
  ('michael-hospital','Hospital','Multi-storey hospital with emergency entrance, wards and reception.','hospital',61,48,1017,true,0,23,'{"buildingType":"hospital"}'::jsonb,'michael_city','Healthcare District'),
  ('michael-pharmacy','Pharmacy','Medical retail pharmacy with shelves and counter.','pharmacy',70,48,1018,true,8,22,'{"buildingType":"pharmacy"}'::jsonb,'michael_city','Healthcare District'),
  ('michael-police-station','Police Station','Main police station with reception, offices and holding cells.','police',79,48,1019,true,0,23,'{"buildingType":"police_station"}'::jsonb,'michael_city','Security District'),
  ('michael-police','Police','Separate police outpost and operational facility.','police',89,49,1020,true,0,23,'{"buildingType":"police_outpost"}'::jsonb,'michael_city','Security District'),
  ('michael-efcc-office','EFCC Office','Secure financial investigation and enforcement office.','efcc',97,51,1021,true,0,23,'{"buildingType":"efcc"}'::jsonb,'michael_city','Security District'),
  ('michael-groceries-stores','Groceries Stores','Grocery stores with shelves, refrigerators and checkout.','grocery',34,53,1022,true,7,22,'{"buildingType":"grocery"}'::jsonb,'michael_city','Commercial District'),
  ('michael-market-square','Market Square','Organised market complex with stalls and loading areas.','market',29,65,1023,true,6,21,'{"buildingType":"market"}'::jsonb,'michael_city','Market District'),
  ('michael-food-stalls','Food Stalls','Nigerian street-food kiosks, canopies and seating.','food',41,66,1024,true,6,23,'{"buildingType":"food_stalls"}'::jsonb,'michael_city','Market District'),
  ('michael-transit-hub','Transit Hub','Intercity transport terminal with ticket counters and bus bays.','bus',53,67,1025,true,0,23,'{"buildingType":"transit_hub","terminal":true}'::jsonb,'michael_city','Transport District'),
  ('michael-movie-theater','Movie Theater','Cinema lobby, screening rooms and concession counter.','cinema',64,66,1026,true,10,2,'{"buildingType":"cinema"}'::jsonb,'michael_city','Entertainment District'),
  ('michael-nightlife-venue','Nightlife Venue','Entertainment complex with stage, dance floor and VIP area.','nightlife',76,66,1027,true,18,5,'{"buildingType":"nightlife"}'::jsonb,'michael_city','Entertainment District'),
  ('michael-casino','Casino','Casino entertainment building with reception and gaming floor.','casino',87,67,1028,true,12,4,'{"buildingType":"casino"}'::jsonb,'michael_city','Entertainment District'),
  ('michael-black-market','Black Market','Distinct discreet commercial area with independent stalls.','market',96,72,1029,true,7,22,'{"buildingType":"black_market"}'::jsonb,'michael_city','Market District'),
  ('michael-convenience-store','Convenience Store','Small neighbourhood shop for daily essentials.','store',96,79,1030,true,0,23,'{"buildingType":"convenience"}'::jsonb,'michael_city','Commercial District'),
  ('michael-seaport','Seaport','Working cargo port with container yards, cranes and docks.','port',14,86,1031,true,0,23,'{"buildingType":"seaport"}'::jsonb,'michael_city','Port District'),
  ('michael-train-station','Train Station','Rail station with passenger platforms and intercity ticketing.','train',35,85,1032,true,0,23,'{"buildingType":"train_station","terminal":true}'::jsonb,'michael_city','Transport District'),
  ('michael-employment-center','Employment Center','Employment services and interview offices.','briefcase',49,86,1033,true,8,18,'{"buildingType":"employment"}'::jsonb,'michael_city','Civic District'),
  ('michael-job-board','Job Board','Dedicated job information and application centre.','jobs',60,86,1034,true,8,18,'{"buildingType":"job_board"}'::jsonb,'michael_city','Civic District'),
  ('michael-ccyaba-center-office','CCYABA Center Office','Distinctive CCYABA Center Office with reception and meeting rooms.','office',66,79,1035,true,8,18,'{"buildingType":"office"}'::jsonb,'michael_city','Civic District'),
  ('michael-city-hall','City Hall','Prominent civic building and public service offices.','government',72,86,1036,true,8,18,'{"buildingType":"city_hall"}'::jsonb,'michael_city','Civic District'),
  ('michael-license-center','License Center','Government licensing and documentation centre.','license',83,86,1037,true,8,18,'{"buildingType":"license_center"}'::jsonb,'michael_city','Civic District'),
  ('michael-gas-station','Gas Station','Fuel forecourt, pumps, canopy and convenience shop.','fuel',96,89,1038,true,0,23,'{"buildingType":"gas_station"}'::jsonb,'michael_city','Commercial District'),
  ('michael-busstop','Busstop','Marked roadside bus shelter and passenger waiting area.','busstop',86,95,1039,true,0,23,'{"buildingType":"busstop"}'::jsonb,'michael_city','Transport District'),
  ('michael-beach','Beach','Southern sandy beach with palms, umbrellas and recreation.','beach',56,97,1040,true,0,23,'{"buildingType":"beach"}'::jsonb,'michael_city','Beachfront District'),
  ('oasis-airport','Oasis City Airport','Oasis City domestic and international flight terminal.','airport',68,10,990,true,0,23,'{"buildingType":"airport","terminal":true}'::jsonb,'oasis','Transport District'),
  ('oasis-train-station','Oasis City Train Station','Oasis City passenger rail terminal.','train',38,86,991,true,0,23,'{"buildingType":"train_station","terminal":true}'::jsonb,'oasis','Transport District')
on conflict (slug) do update set
  name=excluded.name,description=excluded.description,icon=excluded.icon,
  map_x=excluded.map_x,map_y=excluded.map_y,sort_order=excluded.sort_order,
  enabled=true,activity_config=excluded.activity_config,
  city_id=excluded.city_id,region=excluded.region,updated_at=now();

create table if not exists public.city_transport_bookings (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  request_id uuid not null,
  origin_city_id text not null,
  destination_city_id text not null,
  mode text not null check (mode in ('flight','transit','train')),
  origin_location_id uuid not null references public.locations(id),
  destination_location_id uuid not null references public.locations(id),
  fare bigint not null check (fare >= 0),
  eta_minutes integer not null check (eta_minutes > 0),
  status text not null default 'arrived' check (status in ('booked','arrived','cancelled')),
  created_at timestamptz not null default now(),
  unique(player_id,request_id),
  check (origin_city_id <> destination_city_id)
);
alter table public.city_transport_bookings enable row level security;
drop policy if exists "Players can read their own city transport bookings" on public.city_transport_bookings;
create policy "Players can read their own city transport bookings"
  on public.city_transport_bookings for select to authenticated
  using (player_id = (select id from public.players where user_id = (select auth.uid())));
revoke all on public.city_transport_bookings from public, anon;
grant select on public.city_transport_bookings to authenticated;

create or replace function public.book_city_transport(
  _destination_city_id text,
  _mode text,
  _request_id uuid default gen_random_uuid()
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_player public.players;
  v_origin public.locations;
  v_destination public.locations;
  v_origin_city text;
  v_fare bigint;
  v_eta integer;
  v_terminal_slug text;
  v_origin_slug text;
  v_destination_slug text;
  v_existing public.city_transport_bookings;
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if _destination_city_id not in ('oasis','michael_city') then raise exception 'Unsupported destination city'; end if;
  if _mode not in ('flight','transit','train') then raise exception 'Choose Flight, Intercity Transit or Train'; end if;
  select * into v_player from public.players where user_id=(select auth.uid()) for update;
  if v_player.id is null then raise exception 'Create a character before travelling'; end if;
  select * into v_existing from public.city_transport_bookings
    where player_id=v_player.id and request_id=_request_id;
  if v_existing.id is not null then
    return jsonb_build_object('booking_id',v_existing.id,'mode',v_existing.mode,'fare',v_existing.fare,
      'eta_minutes',v_existing.eta_minutes,'destination_city_id',v_existing.destination_city_id,
      'destination_location_id',v_existing.destination_location_id,'already_booked',true);
  end if;
  select * into v_origin from public.locations where id=v_player.location_id and enabled=true;
  v_origin_city := coalesce(v_origin.city_id,'oasis');
  if v_origin.id is null then raise exception 'Current city location not found'; end if;
  if v_origin_city = _destination_city_id then raise exception 'You are already in that city'; end if;
  v_terminal_slug := case _mode when 'flight' then 'Airport' when 'transit' then 'Transit Hub' else 'Train Station' end;
  v_origin_slug := case _mode
    when 'flight' then case v_origin_city when 'oasis' then 'oasis-airport' else 'michael-airport' end
    when 'transit' then case v_origin_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end
    else case v_origin_city when 'oasis' then 'oasis-train-station' else 'michael-train-station' end end;
  if v_origin.slug <> v_origin_slug then
    raise exception 'Travel to the % terminal in your current city before booking', v_terminal_slug;
  end if;
  v_destination_slug := case _mode
    when 'flight' then case _destination_city_id when 'oasis' then 'oasis-airport' else 'michael-airport' end
    when 'transit' then case _destination_city_id when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end
    else case _destination_city_id when 'oasis' then 'oasis-train-station' else 'michael-train-station' end end;
  select * into v_destination from public.locations
    where city_id=_destination_city_id and slug=v_destination_slug and enabled=true limit 1;
  if v_destination.id is null then raise exception 'The selected transport terminal is not available in the destination city'; end if;
  if _mode='flight' then v_fare:=18000;v_eta:=5;
  elsif _mode='transit' then v_fare:=8500;v_eta:=25;
  else v_fare:=12000;v_eta:=15;
  end if;
  if v_player.balance < v_fare then raise exception 'You need ₦% for this ticket',v_fare; end if;
  insert into public.city_transport_bookings
    (player_id,request_id,origin_city_id,destination_city_id,mode,origin_location_id,destination_location_id,fare,eta_minutes,status)
  values (v_player.id,_request_id,v_origin_city,_destination_city_id,_mode,v_origin.id,v_destination.id,v_fare,v_eta,'arrived');
  update public.players set balance=balance-v_fare,location_id=v_destination.id,updated_at=now()
    where id=v_player.id;
  return jsonb_build_object('booking_id',(select id from public.city_transport_bookings where player_id=v_player.id and request_id=_request_id),
    'mode',_mode,'fare',v_fare,'eta_minutes',v_eta,'origin_city_id',v_origin_city,
    'destination_city_id',_destination_city_id,'destination_location_id',v_destination.id,'already_booked',false);
end;
$$;
revoke all on function public.book_city_transport(text,text,uuid) from public, anon;
grant execute on function public.book_city_transport(text,text,uuid) to authenticated;
