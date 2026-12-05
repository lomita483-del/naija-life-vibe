-- Oasis City Polling Unit: a physical polling station wired into the existing election system (voter_regs, civic_elections, election_candidates, election_ballots).
-- Adds: polling unit no. 9 + its map location, election staff careers (6), observer / incident reports, results history, shifts and missions.

insert into public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
values('michael-polling-unit','Polling Unit','Oasis City Electoral Commission polling unit: register as a voter, vote, observe, report and work as an election official.','civic',53.91,8.64,1090,true,0,23,'{"buildingType":"polling_unit"}'::jsonb,'michael_city','Civic District')
on conflict do nothing;
-- the airport moved to its new land north of the city
update public.locations set map_x=40.89, map_y=-8.21, updated_at=now() where slug='michael-airport' and city_id='michael_city';

insert into public.polling_units(id,name,ward,slug) values (9,'Oasis City Polling Unit','Ward I - Civic Green','michael-polling-unit') on conflict do nothing;

create table if not exists public.election_reports (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  kind text not null check (kind in ('intimidation','disruption','irregularity','duplicate_voting','disturbance','observation')),
  body text not null check (length(body) between 5 and 600),
  status text not null default 'open' check (status in ('open','verified','dismissed')),
  handled_by uuid references public.players(id) on delete set null, reward bigint not null default 0,
  created_at timestamptz not null default now(), closed_at timestamptz);
create index if not exists election_reports_status on public.election_reports(status, created_at desc);
create index if not exists election_reports_player on public.election_reports(player_id);
create index if not exists election_reports_handler on public.election_reports(handled_by);
alter table public.election_reports enable row level security;
revoke all on public.election_reports from anon, authenticated;

-- election staff careers (same career machinery as every other job: role_apply, salary, XP ranks)
insert into public.rp_role_defs(role,rank_level,title,min_points,salary)
select r.role,k.rk,r.titles[k.rk+1],(array[0,40,150,400])[k.rk+1],(r.base*(array[1.0,1.8,3.2,5.0])[k.rk+1])::int
from (values
 ('ec_registration',array['Registration Trainee','Registration Officer','Senior Registration Officer','Head of Registration'],2400),
 ('ec_polling',array['Polling Clerk Trainee','Polling Officer','Senior Polling Officer','Assistant Presiding Officer'],2600),
 ('ec_presiding',array['Election Trainee','Verification Officer','Election Supervisor','Presiding Officer'],3000),
 ('ec_queue',array['Marshal Trainee','Queue Controller','Senior Marshal','Crowd Management Lead'],2200),
 ('ec_observer',array['Observer Trainee','Accredited Observer','Senior Observer','Lead Observer'],2000),
 ('ec_security',array['Election Guard','Security Personnel','Security Supervisor','Head of Election Security'],2800)
) as r(role,titles,base) cross join (values (0),(1),(2),(3)) as k(rk)
on conflict do nothing;

insert into public.air_missions(code,role,title,descr,min_minutes,reward,xp)
select m.role||'_'||x.s,m.role,case x.s when 'a' then m.ta else m.tb end,case x.s when 'a' then m.da else m.db end,case x.s when 'a' then 2 else 6 end,case x.s when 'a' then 1500 else 4000 end,case x.s when 'a' then 3 else 8 end
from (values
 ('ec_registration','Register voters','Process a queue of new voter registrations.','Card issue','Issue digital voter cards.'),
 ('ec_polling','Prepare the ballots','Lay out and seal the ballot boxes.','Check the roll','Check names against the voter register.'),
 ('ec_presiding','Open the poll','Open the polling unit and brief the staff.','Supervise voting','Supervise the voting room.'),
 ('ec_queue','Form the queue','Guide voters into an orderly queue.','Priority lane','Escort elderly voters to the priority lane.'),
 ('ec_observer','Observe the queue','Monitor the queue and note delays.','Observe the count','Observe the counting table.'),
 ('ec_security','Gate check','Check voters at the security checkpoint.','Patrol the compound','Patrol the compound and the voting area.')
) as m(role,ta,da,tb,db) cross join (values ('a'),('b')) as x(s)
on conflict do nothing;

create or replace function public._ec_official(_pid uuid) returns boolean language sql security definer stable set search_path='' as $$
  select public._is_admin_pid(_pid) or public._role_of(_pid,'inec')>=1 or public._role_of(_pid,'ec_presiding')>=2 $$;
revoke all on function public._ec_official(uuid) from anon, authenticated, public;

create or replace function public.ec_overview() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); ro record; sh record; official boolean:=public._ec_official(me);
begin
  select r.role,r.rank_level,r.points,d.title,d.salary into ro from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.player_id=me and r.role like 'ec\_%';
  select * into sh from public.air_shifts where player_id=me and ended_at is null;
  return json_build_object(
   'voter',(select json_build_object('voter_no',v.voter_no,'unit',u.name,'ward',u.ward,'registered_at',v.registered_at,'slug',u.slug) from public.voter_regs v join public.polling_units u on u.id=v.unit_id where v.player_id=me),
   'official',official,'admin',public._is_admin_pid(me),'here',public._rp_slug(me),
   'career',case when ro.role is null then null else json_build_object('role',ro.role,'title',ro.title,'rank',ro.rank_level,'points',ro.points,'salary',ro.salary,
     'next_points',(select min(min_points) from public.rp_role_defs where role=ro.role and rank_level>ro.rank_level and min_points is not null)) end,
   'on_shift',sh.id is not null and sh.role like 'ec\_%','shift_started',case when sh.role like 'ec\_%' then sh.started_at end,
   'missions',coalesce((select json_agg(json_build_object('code',m.code,'title',m.title,'descr',m.descr,'reward',m.reward,'xp',m.xp,'min_minutes',m.min_minutes,
        'done',exists(select 1 from public.air_mission_log l where l.shift_id=sh.id and l.mission_code=m.code)) order by m.code) from public.air_missions m where m.role=ro.role),'[]'::json),
   'careers',coalesce((select json_agg(json_build_object('role',role,'title',title,'salary',salary) order by role) from public.rp_role_defs where role like 'ec\_%' and min_points=0 and rank_level=0),'[]'::json),
   'party',(select json_build_object('id',p.id,'name',p.name,'acronym',p.acronym,'role',pm.role) from public.party_members pm join public.parties p on p.id=pm.party_id where pm.player_id=me),
   'parties',coalesce((select json_agg(json_build_object('id',p.id,'name',p.name,'acronym',p.acronym,'color',p.color,'slogan',p.slogan,'members',(select count(*) from public.party_members m where m.party_id=p.id)) order by p.name) from public.parties p),'[]'::json),
   'my_reports',coalesce((select json_agg(r) from (select id,kind,body,status,reward,created_at from public.election_reports where player_id=me order by created_at desc limit 8) r),'[]'::json),
   'stats',json_build_object('voters',(select count(*) from public.voter_regs),'unit_voters',(select count(*) from public.voter_regs where unit_id=9),'ballots',(select count(*) from public.election_ballots)));
end $$;

-- results history, computed from the recorded counts (the server tallies; clients can never write them)
create or replace function public.ec_results() returns json language plpgsql security definer set search_path='' as $$
begin
  perform public._rp_me(); perform public._election_tick();
  return coalesce((select json_agg(x order by x.closed_at desc) from (
    select e.id,o.title,e.closed_at,e.result,(select coalesce(sum(c.votes),0) from public.election_candidates c where c.election_id=e.id) as total,
      (select coalesce(json_agg(json_build_object('name',public._rp_pname(c.player_id),'party',(select acronym from public.parties where id=c.party_id),'votes',c.votes) order by c.votes desc),'[]'::json) from public.election_candidates c where c.election_id=e.id) as candidates
    from public.civic_elections e join public.gov_offices o on o.code=e.office where e.status='closed' order by e.closed_at desc limit 15) x),'[]'::json);
end $$;

create or replace function public.ec_report(_kind text,_body text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b text:=btrim(coalesce(_body,''));
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-polling-unit','Polling unit');
  if _kind not in ('intimidation','disruption','irregularity','duplicate_voting','disturbance','observation') then raise exception 'Unknown report type.'; end if;
  if length(b)<5 or length(b)>600 then raise exception 'Describe it in 5 to 600 characters.'; end if;
  perform public._rp_cd(me,'ecreport',45);
  insert into public.election_reports(player_id,kind,body) values(me,_kind,b);
  return json_build_object('ok',true,'message','Report filed. An election official will review it.');
end $$;

create or replace function public.ec_reports_list() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._ec_official(me) or public._role_of(me,'ec_security')>=1 or public._role_of(me,'police')>=1) then raise exception 'Election officials and security only.'; end if;
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select r.id,r.kind,r.body,r.status,r.reward,r.created_at,coalesce(p.display_name,p.username) as who from public.election_reports r left join public.players p on p.id=r.player_id
    order by (r.status='open') desc,r.created_at desc limit 30) x),'[]'::json);
end $$;

-- verified reports pay the reporter once (observer reward); the reward never depends on any candidate or party
create or replace function public.ec_report_resolve(_id uuid,_verified boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.election_reports; pay bigint:=0;
begin
  if not public._ec_official(me) then raise exception 'Only election officials can review reports.'; end if;
  select * into r from public.election_reports where id=_id for update;
  if not found or r.status<>'open' then raise exception 'That report was already handled.'; end if;
  if r.player_id=me and not public._is_admin_pid(me) then raise exception 'You cannot review your own report.'; end if;
  if _verified then pay:=public._tre_take(2500); if pay>0 then perform public._rp_credit(r.player_id,pay); end if; if public._role_of(r.player_id,'ec_observer')>=0 then perform public._rp_points(r.player_id,4); end if; end if;
  update public.election_reports set status=case when _verified then 'verified' else 'dismissed' end,handled_by=me,reward=pay,closed_at=now() where id=_id;
  return json_build_object('ok',true,'message',case when _verified then 'Report verified'||case when pay>0 then ' and the reporter was rewarded.' else '.' end else 'Report dismissed.' end);
end $$;

-- election staff shifts and missions (one open shift per player, shared shift table)
create or replace function public.ec_shift_start() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r record;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-polling-unit','Polling unit');
  select * into r from public.rp_roles where player_id=me and role like 'ec\_%';
  if not found then raise exception 'You are not election staff. Apply for an election job first.'; end if;
  perform public._rp_cd(me,'ecshift',60);
  insert into public.air_shifts(player_id,role) values(me,r.role);
  return json_build_object('ok',true,'message','Shift started. Complete missions, then end your shift to be paid.');
exception when unique_violation then raise exception 'You are already on shift.';
end $$;

create or replace function public.ec_shift_end() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.air_shifts; r record; mins int; v_xp int; v_pay bigint;
begin
  select * into s from public.air_shifts where player_id=me and ended_at is null and role like 'ec\_%' for update;
  if not found then raise exception 'You are not on an election shift.'; end if;
  mins:=least(60,floor(extract(epoch from now()-s.started_at)/60)::int);
  if mins<3 then raise exception 'A shift must run at least 3 minutes.'; end if;
  select * into r from public.rp_roles where player_id=me;
  v_xp:=least(20,mins/2); v_pay:=mins*120*(1+coalesce(r.rank_level,0));
  update public.air_shifts set ended_at=now(),minutes=mins,xp=v_xp,pay=v_pay where id=s.id;
  v_pay:=public._tre_take(v_pay); if v_pay>0 then perform public._rp_credit(me,v_pay); end if;
  perform public._rp_points(me,v_xp);
  return json_build_object('ok',true,'pay',v_pay,'xp',v_xp,'message','Shift complete: N'||v_pay||' and '||v_xp||' XP.');
end $$;

create or replace function public.ec_mission_claim(_code text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.air_shifts; m public.air_missions; pay bigint;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-polling-unit','Polling unit');
  select * into s from public.air_shifts where player_id=me and ended_at is null and role like 'ec\_%';
  if not found then raise exception 'Start a shift first.'; end if;
  select * into m from public.air_missions where code=_code and role=s.role;
  if not found then raise exception 'That mission is not part of your job.'; end if;
  if now()<s.started_at+make_interval(mins=>m.min_minutes) then raise exception 'Keep working: this mission needs % minutes on shift.', m.min_minutes; end if;
  insert into public.air_mission_log(player_id,shift_id,mission_code,reward,xp) values(me,s.id,m.code,m.reward,m.xp);
  pay:=public._tre_take(m.reward); if pay>0 then perform public._rp_credit(me,pay); end if;
  perform public._rp_points(me,m.xp);
  return json_build_object('ok',true,'message','Mission complete: N'||pay||' and '||m.xp||' XP.');
exception when unique_violation then raise exception 'You already completed that mission this shift.';
end $$;

do $$ declare f text; begin
  foreach f in array array['ec_overview()','ec_results()','ec_report(text,text)','ec_reports_list()','ec_report_resolve(uuid,boolean)','ec_shift_start()','ec_shift_end()','ec_mission_claim(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop; end $$;
