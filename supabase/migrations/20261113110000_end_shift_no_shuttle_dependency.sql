-- Ending a shift must never fail just because a city's bus terminal is disabled: fall back to returning the player home directly.
create or replace function public.lagos_job_end_shift(_early boolean default false)
returns json language plpgsql security definer set search_path='' as $function$
declare pid uuid; s public.player_job_shifts; j public.player_jobs; p public.players; elapsed integer; earned bigint; home_name text; origin_city text; home_city text; origin_terminal uuid; destination_terminal uuid; destination_name text; cross_city boolean:=false;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 select * into s from public.player_job_shifts where player_id=pid and work_date=(now() at time zone 'Africa/Lagos')::date for update;
 if s.player_id is null or s.status<>'working' then raise exception 'No active shift to close.'; end if;
 elapsed:=greatest(0,least(1800,floor(extract(epoch from (now()-s.started_at)))::int));
 if not _early and elapsed<1800 then raise exception 'Your 30-minute shift is not complete yet.'; end if;
 select * into j from public.player_jobs where player_id=pid;
 select * into p from public.players where id=pid for update;
 earned:=floor(j.base_pay*elapsed/1800.0)::bigint;
 if s.home_location_id is not null then
  select coalesce(city_id,'oasis') into home_city from public.locations where id=s.home_location_id;
  select coalesce(city_id,'oasis') into origin_city from public.locations where id=p.location_id;
  if origin_city is distinct from home_city and origin_city in ('oasis','michael_city') and home_city in ('oasis','michael_city') then
   select id into origin_terminal from public.locations where city_id=origin_city and slug=case origin_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end limit 1;
   select id,name into destination_terminal,destination_name from public.locations where city_id=home_city and slug=case home_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end limit 1;
   if origin_terminal is not null and destination_terminal is not null then
    cross_city:=true;
    insert into public.city_transport_bookings(player_id,request_id,origin_city_id,destination_city_id,mode,origin_location_id,destination_location_id,fare,eta_minutes,status)
    values(pid,gen_random_uuid(),origin_city,home_city,'transit',origin_terminal,destination_terminal,0,25,'arrived');
    update public.players set balance=balance+earned,location_id=destination_terminal,updated_at=now() where id=pid;
   else
    update public.players set balance=balance+earned,location_id=s.home_location_id,updated_at=now() where id=pid;
   end if;
  else
   update public.players set balance=balance+earned,location_id=coalesce(s.home_location_id,location_id),updated_at=now() where id=pid;
  end if;
 else
  update public.players set balance=balance+earned,updated_at=now() where id=pid;
 end if;
 update public.player_job_shifts set ended_at=now(),seconds_worked=elapsed,payout=earned,status=case when elapsed>=1800 then 'completed' else 'left_early' end where id=s.id;
 update public.player_jobs set last_worked_on=(now() at time zone 'Africa/Lagos')::date where player_id=pid;
 select name into home_name from public.locations where id=s.home_location_id;
 return json_build_object('ended',true,'seconds_worked',elapsed,'payout',earned,'full_pay',j.base_pay,'returned_home',s.home_location_id,'home_name',home_name,'cross_city_return',cross_city,'return_terminal_name',destination_name,'status',case when elapsed>=1800 then 'completed' else 'left_early' end);
end $function$;
