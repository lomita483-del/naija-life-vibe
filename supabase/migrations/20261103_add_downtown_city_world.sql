-- Add Downtown City as a second persistent world. Existing Oasis locations remain unchanged.
alter table public.locations
  add column if not exists city_id text not null default 'oasis',
  add column if not exists region text not null default 'Oasis City';
alter table public.locations drop constraint if exists locations_city_id_check;
alter table public.locations add constraint locations_city_id_check check (city_id in ('oasis','downtown'));
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,region,city_id) values
 ('downtown-transit-hub','Downtown Transit Hub','The intercity coach terminal and arrival plaza linking Downtown City with Oasis City.','bus-front',50,50,101,'Central District','downtown'),
 ('downtown-financial-district','Financial District','Glass towers, banks, corporate offices and the city business exchange.','landmark',50,24,102,'Financial District','downtown'),
 ('downtown-bricktown-avenue','Bricktown Avenue','A dense mixed-use neighbourhood of brick architecture, cafés and street shops.','building-2',24,35,103,'Bricktown','downtown'),
 ('downtown-civic-centre','Civic Centre','Government offices, courthouse plaza and public services.','landmark',76,34,104,'Civic Quarter','downtown'),
 ('downtown-arts-quarter','Arts Quarter','Studios, galleries, live venues and independent restaurants.','palette',24,68,105,'Arts Quarter','downtown'),
 ('downtown-riverside','Riverside Promenade','A landscaped waterfront walk with restaurants and open public space.','waves',76,72,106,'Riverside','downtown'),
 ('downtown-midtown-residential','Midtown Residential','Apartment blocks, courtyards and everyday neighbourhood services.','house',50,78,107,'Midtown','downtown'),
 ('downtown-central-market','Central Market','A busy covered market with local traders, food and everyday goods.','shopping-bag',50,63,108,'Market Quarter','downtown'),
 ('downtown-metro-plaza','Metro Plaza','The central pedestrian square and public transport interchange.','train-front',50,42,109,'Central District','downtown')
on conflict (slug) do update set name=excluded.name,description=excluded.description,icon=excluded.icon,map_x=excluded.map_x,map_y=excluded.map_y,sort_order=excluded.sort_order,region=excluded.region,city_id=excluded.city_id;
create or replace function public.lagos_hustle_travel(_location_id uuid,_mode text)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid;p public.players;s public.lagos_hustle_state;cost bigint;energy_cost numeric;hygiene_cost numeric;delay_minutes integer;loc public.locations;v_cross_city boolean;
begin
 select id into pid from public.players where user_id=auth.uid();
 select * into p from public.players where id=pid for update;
 if p.id is null then raise exception 'Create a character before travelling'; end if;
 select * into s from public.lagos_hustle_state where player_id=pid for update;
 select * into loc from public.locations where id=_location_id and enabled=true;
 if loc.id is null then raise exception 'Location not found'; end if;
 if _location_id=p.location_id then return json_build_object('message','You are already here.','cost',0,'delay',0); end if;
 v_cross_city := coalesce((select city_id from public.locations where id=p.location_id),'oasis') <> coalesce(loc.city_id,'oasis');
 if v_cross_city then
   if _mode <> 'intercity' then raise exception 'Choose the intercity coach to travel between cities.'; end if;
   cost=8500;energy_cost=0;hygiene_cost=0;delay_minutes=25;
 else
   if _mode='intercity' then raise exception 'You are already in this city. Choose a local ride.'; end if;
   if _mode='danfo' then cost=300;energy_cost=4;hygiene_cost=4;delay_minutes=20;
   elsif _mode in ('uber','indrive') then cost=2500;energy_cost=1;hygiene_cost=0;delay_minutes=7;
   elsif _mode='suv' then cost=10000;energy_cost=0;hygiene_cost=0;delay_minutes=4;
   else raise exception 'Choose Danfo, Uber/InDrive or Private SUV.'; end if;
 end if;
 if p.balance<cost then raise exception 'Not enough cash for this ride.'; end if;
 update public.players set balance=balance-cost,location_id=_location_id,updated_at=now() where id=pid;
 update public.lagos_hustle_state set energy=greatest(0,energy-energy_cost),hygiene=greatest(0,hygiene-hygiene_cost),social_status=least(100,social_status+case when _mode='suv' then 3 else 0 end),updated_at=now() where player_id=pid;
 return json_build_object('message',case when v_cross_city then 'Arrived in Downtown City.' else 'Arrived at '||loc.name||' by '||_mode||'.' end,'cost',cost,'delay',delay_minutes);
end $$;
grant execute on function public.lagos_hustle_travel(uuid,text) to authenticated;