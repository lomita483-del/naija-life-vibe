-- Persistent player employment, daily Lagos-time shift windows and prorated pay.
create table if not exists public.player_jobs (
 player_id uuid primary key references public.players(id) on delete cascade,
 job_code text not null, job_title text not null,
 workplace_location_id uuid references public.locations(id) on delete set null,
 city_id text not null default 'oasis', base_pay bigint not null check(base_pay>0),
 active boolean not null default true, hired_at timestamptz not null default now(),
 last_worked_on date, skipped_on date
);
create table if not exists public.player_job_shifts (
 id uuid primary key default gen_random_uuid(),
 player_id uuid not null references public.players(id) on delete cascade,
 job_code text not null, work_date date not null,
 started_at timestamptz not null default now(), scheduled_end_at timestamptz not null,
 ended_at timestamptz, home_location_id uuid references public.locations(id) on delete set null,
 workplace_location_id uuid references public.locations(id) on delete set null,
 seconds_worked integer not null default 0, payout bigint not null default 0,
 scene_count integer not null default 0,
 status text not null default 'working' check(status in ('working','completed','left_early','skipped')),
 unique(player_id,work_date)
);
create index if not exists player_job_shifts_player_date_idx on public.player_job_shifts(player_id,work_date desc);
create index if not exists player_jobs_workplace_location_idx on public.player_jobs(workplace_location_id);
create index if not exists player_job_shifts_home_location_idx on public.player_job_shifts(home_location_id);
create index if not exists player_job_shifts_workplace_location_idx on public.player_job_shifts(workplace_location_id);
alter table public.player_jobs enable row level security;
alter table public.player_job_shifts enable row level security;
drop policy if exists "players read own job" on public.player_jobs;
create policy "players read own job" on public.player_jobs for select to authenticated using (player_id=(select id from public.players where user_id=(select auth.uid())));
drop policy if exists "players read own job shifts" on public.player_job_shifts;
create policy "players read own job shifts" on public.player_job_shifts for select to authenticated using (player_id=(select id from public.players where user_id=(select auth.uid())));
grant select on public.player_jobs,public.player_job_shifts to authenticated;

create or replace function public.lagos_job_status()
returns json language plpgsql security definer set search_path='' as $$
declare pid uuid; j public.player_jobs; s public.player_job_shifts; today date; local_now timestamp; has_job boolean:=false;
begin
 select id into pid from public.players where user_id=auth.uid();
 if pid is null then raise exception 'Player not found'; end if;
 local_now:=now() at time zone 'Africa/Lagos'; today:=local_now::date;
 select * into j from public.player_jobs where player_id=pid and active; has_job:=found;
 select * into s from public.player_job_shifts where player_id=pid and work_date=today;
 return json_build_object('hired',has_job,
 'job',case when not has_job then null else json_build_object('code',j.job_code,'title',j.job_title,'base_pay',j.base_pay,'workplace_location_id',j.workplace_location_id,'city_id',j.city_id) end,
 'shift',case when s.player_id is null then null else json_build_object('id',s.id,'status',s.status,'started_at',s.started_at,'scheduled_end_at',s.scheduled_end_at,'seconds_worked',greatest(0,least(1800,floor(extract(epoch from (coalesce(s.ended_at,now())-s.started_at)))::int)),'payout',s.payout,'scene_count',s.scene_count) end,
 'local_time',to_char(local_now,'HH24:MI'),'eligible_window',(local_now::time>=time '09:00' and local_now::time<time '11:00'),
 'already_today',coalesce(s.player_id is not null or j.last_worked_on=today or j.skipped_on=today,false));
end $$;

create or replace function public.lagos_hire_job(_job_code text)
returns json language plpgsql security definer set search_path='' as $$
declare p public.players; st public.lagos_hustle_state; city text; workplace uuid; title text; pay bigint;
begin
 select * into p from public.players where user_id=auth.uid() for update;
 if p.id is null then raise exception 'Player not found'; end if;
 select * into st from public.lagos_hustle_state where player_id=p.id;
 select coalesce(l.city_id,'oasis') into city from public.locations l where l.id=p.location_id; city:=coalesce(city,'oasis');
 case _job_code
 when 'tech_shift' then title:='Tech Intern';pay:=12100;
 when 'frontend_dev' then title:='Frontend Developer';pay:=18500;
 when 'tech_lead' then title:='Senior Tech Lead';pay:=44000;
 when 'market_shift' then title:='Market Trader';pay:=7800;
 when 'wholesale' then title:='Wholesale Distributor';pay:=12700;
 when 'import_export' then title:='Import / Export Officer';pay:=43750;
 when 'management' then title:='Management Trainee';pay:=9100;
 when 'bank_manager' then title:='Bank Manager';pay:=14100;
 when 'md' then title:='Managing Director';pay:=37500;
 when 'creator' then title:='Content Creator';pay:=8400;
 when 'brand_deal' then title:='Brand Partnerships Executive';pay:=19000;
 else raise exception 'This job is not available'; end case;
 if _job_code='frontend_dev' and coalesce(st.tech_skill,0)<25 then raise exception 'Frontend Developer requires Tech Skill 25.'; end if;
 if _job_code='tech_lead' and coalesce(st.tech_skill,0)<70 then raise exception 'Senior Tech Lead requires Tech Skill 70.'; end if;
 if _job_code='wholesale' and coalesce(st.haggling,0)<30 then raise exception 'Wholesale Distributor requires Haggling 30.'; end if;
 if _job_code='import_export' and (coalesce(st.street_smarts,0)<60 or coalesce(st.haggling,0)<60) then raise exception 'Import / Export requires Street Smarts 60 and Haggling 60.'; end if;
 if _job_code='management' and coalesce(st.corporate_influence,0)<15 then raise exception 'Management Trainee requires Corporate Influence 15.'; end if;
 if _job_code='bank_manager' and coalesce(st.corporate_influence,0)<50 then raise exception 'Bank Manager requires Corporate Influence 50.'; end if;
 if _job_code='md' and coalesce(st.corporate_influence,0)<80 then raise exception 'Managing Director requires Corporate Influence 80.'; end if;
 if _job_code='brand_deal' and coalesce(st.social_status,0)<70 then raise exception 'Brand Partnerships requires Social Status 70.'; end if;
 if _job_code in ('tech_shift','frontend_dev','tech_lead') then
  select id into workplace from public.locations where city_id=city and slug=case city when 'michael_city' then 'michael-ccyaba-center-office' when 'downtown' then 'downtown-financial-district' else 'city-centre' end limit 1;
 elsif _job_code in ('market_shift','wholesale','import_export') then
  select id into workplace from public.locations where city_id=city and slug=case city when 'michael_city' then 'michael-market-square' when 'downtown' then 'downtown-central-market' else 'market' end limit 1;
 elsif _job_code in ('management','bank_manager','md') then
  select id into workplace from public.locations where city_id=city and slug=case city when 'michael_city' then 'michael-government' when 'downtown' then 'downtown-financial-district' else 'bank' end limit 1;
 else
  select id into workplace from public.locations where city_id=city and slug=case city when 'michael_city' then 'michael-nightlife-venue' when 'downtown' then 'downtown-arts-quarter' else 'nightlife-district' end limit 1;
 end if;
 if workplace is null then select id into workplace from public.locations where city_id=city order by sort_order nulls last limit 1; end if;
 insert into public.player_jobs(player_id,job_code,job_title,workplace_location_id,city_id,base_pay,active,hired_at)
 values(p.id,_job_code,title,workplace,city,pay,true,now())
 on conflict(player_id) do update set job_code=excluded.job_code,job_title=excluded.job_title,workplace_location_id=excluded.workplace_location_id,city_id=excluded.city_id,base_pay=excluded.base_pay,active=true,hired_at=now(),last_worked_on=null,skipped_on=null;
 return json_build_object('hired',true,'job_code',_job_code,'job_title',title,'base_pay',pay,'workplace_location_id',workplace,'city_id',city);
end $$;

create or replace function public.lagos_job_start_shift()
returns json language plpgsql security definer set search_path='' as $$
declare pid uuid; j public.player_jobs; p public.players; home_id uuid; sid uuid; today date; local_now timestamp; workplace_name text; v_started timestamptz; v_end timestamptz; origin_city text; work_city text; origin_terminal uuid; destination_terminal uuid; cross_city boolean:=false;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 select * into p from public.players where id=pid;
 local_now:=now() at time zone 'Africa/Lagos';today:=local_now::date;
 if local_now::time<time '09:00' or local_now::time>=time '11:00' then raise exception 'Your work start window is 9:00 AM–11:00 AM Lagos time.'; end if;
 select * into j from public.player_jobs where player_id=pid and active for update;
 if j.player_id is null then raise exception 'Get hired in the Jobs app first.'; end if;
 if j.last_worked_on=today or j.skipped_on=today then raise exception 'You have already handled today’s shift.'; end if;
 if exists(select 1 from public.player_job_shifts where player_id=pid and work_date=today) then raise exception 'You already started a shift today.'; end if;
 select h.location_id into home_id from public.player_homes ph join public.houses h on h.id=ph.house_id where ph.player_id=pid and ph.is_primary order by ph.created_at desc limit 1;
 select coalesce(city_id,'oasis') into origin_city from public.locations where id=coalesce(p.location_id,home_id);
 select coalesce(city_id,'oasis') into work_city from public.locations where id=j.workplace_location_id;
 if origin_city is distinct from work_city and origin_city in ('oasis','michael_city') and work_city in ('oasis','michael_city') then
  cross_city:=true;
  select id into origin_terminal from public.locations where city_id=origin_city and slug=case origin_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end and enabled=true limit 1;
  select id into destination_terminal from public.locations where city_id=work_city and slug=case work_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end and enabled=true limit 1;
  if origin_terminal is null or destination_terminal is null then raise exception 'Your employee shuttle is unavailable. Please travel to your workplace city first.'; end if;
  insert into public.city_transport_bookings(player_id,request_id,origin_city_id,destination_city_id,mode,origin_location_id,destination_location_id,fare,eta_minutes,status)
  values(pid,gen_random_uuid(),origin_city,work_city,'transit',origin_terminal,destination_terminal,0,25,'arrived');
  update public.players set location_id=destination_terminal,updated_at=now() where id=pid;
 elsif origin_city is distinct from work_city then raise exception 'Your job is in a different city. Please travel there before your shift.'; end if;
 v_started:=now()+interval '10 seconds';v_end:=v_started+interval '30 minutes';
 insert into public.player_job_shifts(player_id,job_code,work_date,started_at,scheduled_end_at,home_location_id,workplace_location_id)
 values(pid,j.job_code,today,v_started,v_end,home_id,j.workplace_location_id) returning id into sid;
 select name into workplace_name from public.locations where id=j.workplace_location_id;
 return json_build_object('started',true,'shift_id',sid,'job_code',j.job_code,'job_title',j.job_title,'workplace_location_id',j.workplace_location_id,'workplace_name',workplace_name,'home_location_id',home_id,'started_at',v_started,'scheduled_end_at',v_end,'duration_seconds',1800,'base_pay',j.base_pay,'cross_city_commute',cross_city,'eta_seconds',10);
end $$;
revoke all on function public.lagos_job_start_shift() from public,anon;
grant execute on function public.lagos_job_start_shift() to authenticated;

create or replace function public.lagos_job_arrive_at_work(_location_id uuid)
returns json language plpgsql security definer set search_path='' as $$
declare pid uuid; s public.player_job_shifts; p public.players; current_city text; target_city text;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 select * into s from public.player_job_shifts where player_id=pid and work_date=(now() at time zone 'Africa/Lagos')::date and status='working' for update;
 if s.player_id is null or s.workplace_location_id is distinct from _location_id then raise exception 'This is not your assigned workplace.'; end if;
 select * into p from public.players where id=pid;
 select coalesce(city_id,'oasis') into current_city from public.locations where id=p.location_id;
 select coalesce(city_id,'oasis') into target_city from public.locations where id=_location_id;
 if current_city is distinct from target_city then raise exception 'Your employee shuttle has not reached this city yet.'; end if;
 update public.players set location_id=_location_id,updated_at=now() where id=pid;
 return json_build_object('arrived',true,'location_id',_location_id);
end $$;
revoke all on function public.lagos_job_arrive_at_work(uuid) from public,anon;
grant execute on function public.lagos_job_arrive_at_work(uuid) to authenticated;

create or replace function public.lagos_job_skip_today()
returns json language plpgsql security definer set search_path='' as $$
declare pid uuid; today date;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 today:=(now() at time zone 'Africa/Lagos')::date;
 update public.player_jobs set skipped_on=today where player_id=pid and active;
 if not found then raise exception 'You do not have an active job.'; end if;
 return json_build_object('skipped',true,'work_date',today);
end $$;

create or replace function public.lagos_job_interaction(_choice text)
returns json language plpgsql security definer set search_path='' as $$
declare pid uuid; s public.player_job_shifts; n integer;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 select * into s from public.player_job_shifts where player_id=pid and work_date=(now() at time zone 'Africa/Lagos')::date for update;
 if s.player_id is null or s.status<>'working' then raise exception 'No active shift.'; end if;
 if now()<s.started_at+make_interval(mins=>5*(s.scene_count+1)) then raise exception 'Your next work interaction is not ready yet.'; end if;
 if now()>=s.scheduled_end_at then raise exception 'Your shift is complete.'; end if;
 if _choice not in ('careful','quick','collaborate') then raise exception 'Invalid response.'; end if;
 n:=s.scene_count+1;update public.player_job_shifts set scene_count=n where id=s.id;
 if s.job_code in ('tech_shift','frontend_dev','tech_lead') then update public.lagos_hustle_state set tech_skill=least(100,tech_skill+case _choice when 'careful' then 1.2 when 'collaborate' then 1.5 else .8 end),energy=greatest(0,energy-1) where player_id=pid;
 elsif s.job_code in ('market_shift','wholesale','import_export') then update public.lagos_hustle_state set haggling=least(100,haggling+case when _choice='collaborate' then 1.5 else 1 end),street_smarts=least(100,street_smarts+.6) where player_id=pid;
 else update public.lagos_hustle_state set corporate_influence=least(100,corporate_influence+case when _choice='collaborate' then 1.5 else 1 end),social_status=least(100,social_status+.2) where player_id=pid; end if;
 return json_build_object('saved',true,'scene_number',n,'message','Work interaction saved.');
end $$;

create or replace function public.lagos_job_end_shift(_early boolean default false)
returns json language plpgsql security definer set search_path='' as $$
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
   cross_city:=true;
   select id into origin_terminal from public.locations where city_id=origin_city and slug=case origin_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end and enabled=true limit 1;
   select id,name into destination_terminal,destination_name from public.locations where city_id=home_city and slug=case home_city when 'oasis' then 'bus-terminal' else 'michael-transit-hub' end and enabled=true limit 1;
   if origin_terminal is null or destination_terminal is null then raise exception 'Your automatic employee shuttle is unavailable. Please contact support.'; end if;
   insert into public.city_transport_bookings(player_id,request_id,origin_city_id,destination_city_id,mode,origin_location_id,destination_location_id,fare,eta_minutes,status)
   values(pid,gen_random_uuid(),origin_city,home_city,'transit',origin_terminal,destination_terminal,0,25,'arrived');
   update public.players set balance=balance+earned,location_id=destination_terminal,updated_at=now() where id=pid;
  else
   update public.players set balance=balance+earned,location_id=coalesce(s.home_location_id,location_id),updated_at=now() where id=pid;
  end if;
 else update public.players set balance=balance+earned,updated_at=now() where id=pid; end if;
 update public.player_job_shifts set ended_at=now(),seconds_worked=elapsed,payout=earned,status=case when elapsed>=1800 then 'completed' else 'left_early' end where id=s.id;
 update public.player_jobs set last_worked_on=(now() at time zone 'Africa/Lagos')::date where player_id=pid;
 select name into home_name from public.locations where id=s.home_location_id;
 return json_build_object('ended',true,'seconds_worked',elapsed,'payout',earned,'full_pay',j.base_pay,'returned_home',s.home_location_id,'home_name',home_name,'cross_city_return',cross_city,'return_terminal_name',destination_name,'status',case when elapsed>=1800 then 'completed' else 'left_early' end);
end $$;

revoke all on function public.lagos_job_status() from public,anon;
revoke all on function public.lagos_hire_job(text) from public,anon;
revoke all on function public.lagos_job_start_shift() from public,anon;
revoke all on function public.lagos_job_skip_today() from public,anon;
revoke all on function public.lagos_job_interaction(text) from public,anon;
revoke all on function public.lagos_job_end_shift(boolean) from public,anon;
grant execute on function public.lagos_job_status() to authenticated;
grant execute on function public.lagos_hire_job(text) to authenticated;
grant execute on function public.lagos_job_start_shift() to authenticated;
grant execute on function public.lagos_job_skip_today() to authenticated;
grant execute on function public.lagos_job_interaction(text) to authenticated;
grant execute on function public.lagos_job_end_shift(boolean) to authenticated;
