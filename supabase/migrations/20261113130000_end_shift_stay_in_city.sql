-- Ending a shift never moves the player into a closed city and tolerates stale duplicate 'working' rows.
create or replace function public.lagos_job_end_shift(_early boolean default false)
returns json language plpgsql security definer set search_path='' as $function$
declare pid uuid; s public.player_job_shifts; j public.player_jobs; p public.players; elapsed integer; earned bigint; home_name text; origin_city text; home_city text; dest uuid;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 select * into s from public.player_job_shifts where player_id=pid and status='working' order by started_at desc limit 1 for update;
 if s.player_id is null then raise exception 'No active shift to close.'; end if;
 elapsed:=greatest(0,least(1800,floor(extract(epoch from (now()-s.started_at)))::int));
 if not _early and elapsed<1800 then raise exception 'Your 30-minute shift is not complete yet.'; end if;
 select * into j from public.player_jobs where player_id=pid;
 select * into p from public.players where id=pid for update;
 earned:=floor(coalesce(j.base_pay,0)*elapsed/1800.0)::bigint;
 dest:=p.location_id;
 if s.home_location_id is not null then
  select coalesce(city_id,'oasis') into home_city from public.locations where id=s.home_location_id;
  select coalesce(city_id,'oasis') into origin_city from public.locations where id=p.location_id;
  if home_city is not distinct from origin_city then dest:=s.home_location_id; end if;
 end if;
 update public.players set balance=balance+earned,location_id=dest,updated_at=now() where id=pid;
 update public.player_job_shifts set ended_at=now(),seconds_worked=case when id=s.id then elapsed else 0 end,payout=case when id=s.id then earned else 0 end,status=case when id=s.id and elapsed>=1800 then 'completed' else 'left_early' end where player_id=pid and status='working';
 update public.player_jobs set last_worked_on=(now() at time zone 'Africa/Lagos')::date where player_id=pid;
 select name into home_name from public.locations where id=dest;
 return json_build_object('ended',true,'seconds_worked',elapsed,'payout',earned,'full_pay',j.base_pay,'returned_home',dest,'home_name',home_name,'cross_city_return',false,'return_terminal_name',null,'status',case when elapsed>=1800 then 'completed' else 'left_early' end);
end $function$;
