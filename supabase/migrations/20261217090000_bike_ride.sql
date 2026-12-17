-- Bike (okada) as a ride option: ₦1,000, quicker than the bus, a little tiring and dusty.
create or replace function public.lagos_hustle_travel(_location_id uuid, _mode text)
 returns json language plpgsql security definer set search_path to 'public' as $function$
declare
 pid uuid; p public.players; s public.lagos_hustle_state; cost bigint; energy_cost numeric; hygiene_cost numeric;
 delay_minutes integer; loc public.locations; v_cross_city boolean;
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
   cost=8500; energy_cost=0; hygiene_cost=0; delay_minutes=25;
 else
   if _mode='intercity' then raise exception 'You are already in this city. Choose a local ride.'; end if;
   if _mode='danfo' then cost=300;energy_cost=4;hygiene_cost=4;delay_minutes=20;
   elsif _mode='bike' then cost=1000;energy_cost=2;hygiene_cost=3;delay_minutes=10;
   elsif _mode in ('uber','indrive') then cost=2500;energy_cost=1;hygiene_cost=0;delay_minutes=7;
   elsif _mode='suv' then cost=10000;energy_cost=0;hygiene_cost=0;delay_minutes=4;
   else raise exception 'Choose Danfo, Bike, Uber/InDrive or Private SUV.'; end if;
 end if;
 if p.balance<cost then raise exception 'Not enough cash for this ride.'; end if;
 update public.players set balance=balance-cost,location_id=_location_id,updated_at=now() where id=pid;
 update public.lagos_hustle_state set energy=greatest(0,energy-energy_cost),hygiene=greatest(0,hygiene-hygiene_cost),social_status=least(100,social_status+case when _mode='suv' then 3 else 0 end),updated_at=now() where player_id=pid;
 return json_build_object('message',case when v_cross_city then 'Arrived in Downtown City.' else 'Arrived at '||loc.name||' by '||_mode||'.' end,'cost',cost,'delay',delay_minutes);
end $function$;
