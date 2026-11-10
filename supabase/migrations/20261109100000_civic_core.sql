-- Michael City roleplay core: lock other cities, treasury, roles, police/crime/jail, hospital, courts, licenses, school.

-- ---------------------------------------------------------------------------
-- 0. Michael City only (Oasis closed for now, Downtown removed)
-- ---------------------------------------------------------------------------
create or replace function public.guard_michael_city_location_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare v_old_city text; v_new_city text;
begin
  if old.location_id is not distinct from new.location_id then return new; end if;
  if new.location_id is null then return new; end if;
  select coalesce(city_id,'oasis') into v_new_city from public.locations where id=new.location_id;
  if old.location_id is not null then
    select coalesce(city_id,'oasis') into v_old_city from public.locations where id=old.location_id;
  end if;
  -- Oasis and Downtown are closed: anybody still there is simply moved into Michael City.
  if v_new_city='michael_city' and coalesce(v_old_city,'oasis')<>'michael_city' then return new; end if;
  if v_old_city is null or v_new_city is null then return new; end if;
  if v_old_city<>v_new_city and v_old_city='michael_city' then
    raise exception 'Oasis City is closed for now. Michael City is the only city open.';
  end if;
  return new;
end $$;

update public.players set location_id=(select id from public.locations where slug='michael-airport')
 where location_id is null or location_id in (select id from public.locations where coalesce(city_id,'oasis')<>'michael_city');

do $$ begin
  delete from public.locations where city_id='downtown';
exception when others then
  update public.locations set enabled=false where city_id='downtown';
end $$;
update public.locations set enabled=false where coalesce(city_id,'oasis') in ('oasis','downtown');

create or replace function public.force_michael_start() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.location_id is null or not exists(select 1 from public.locations where id=new.location_id and city_id='michael_city') then
    select id into new.location_id from public.locations where slug='michael-airport';
  end if;
  return new;
end $$;
drop trigger if exists players_force_michael on public.players;
create trigger players_force_michael before insert on public.players for each row execute function public.force_michael_start();

-- ---------------------------------------------------------------------------
-- 1. Shared helpers
-- ---------------------------------------------------------------------------
create table if not exists public.gov_treasury(id int primary key default 1 check(id=1), balance bigint not null default 0);
insert into public.gov_treasury(id,balance) values(1,5000000) on conflict do nothing;
create table if not exists public.gov_policy(key text primary key, val numeric not null, until timestamptz);
insert into public.gov_policy(key,val) values('tax_rate',5),('fine_multiplier',100),('bail_multiplier',100) on conflict do nothing;
create table if not exists public.rp_cooldown(player_id uuid not null, key text not null, until timestamptz not null, primary key(player_id,key));
create table if not exists public.rp_profile(
  player_id uuid primary key references public.players(id) on delete cascade,
  national_id text, licenses text[] not null default '{}', insured_until timestamptz,
  wanted_touched timestamptz not null default now(), community_points int not null default 0,
  school_points int not null default 0, school_level int not null default 0, created_at timestamptz not null default now());

create or replace function public._rp_me() returns uuid language plpgsql security definer stable set search_path='' as $$
declare v uuid;
begin
  select id into v from public.players where user_id=(select auth.uid());
  if v is null then raise exception 'Sign in first.'; end if;
  return v;
end $$;

create or replace function public._rp_prof(_pid uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  insert into public.rp_profile(player_id,national_id) values(_pid,'NG-'||lpad(floor(random()*9999999999)::bigint::text,10,'0')) on conflict do nothing;
end $$;

create or replace function public._rp_cd(_pid uuid,_key text,_secs int) returns void language plpgsql security definer set search_path='' as $$
declare u timestamptz;
begin
  select until into u from public.rp_cooldown where player_id=_pid and key=_key;
  if u is not null and u>now() then raise exception 'Wait % more seconds.', ceil(extract(epoch from u-now()))::int; end if;
  insert into public.rp_cooldown(player_id,key,until) values(_pid,_key,now()+make_interval(secs=>_secs))
  on conflict(player_id,key) do update set until=excluded.until;
end $$;

create or replace function public._treasury_add(_amt bigint) returns void language sql security definer set search_path='' as $$
  update public.gov_treasury set balance=balance+_amt where id=1 $$;

create or replace function public._rp_pay_treasury(_pid uuid,_amt bigint,_kind text) returns void language plpgsql security definer set search_path='' as $$
declare b bigint;
begin
  if _amt<=0 then return; end if;
  select balance into b from public.players where id=_pid for update;
  if b<_amt then raise exception 'Not enough money. You need ₦%.', _amt; end if;
  update public.players set balance=balance-_amt where id=_pid;
  perform public._treasury_add(_amt);
end $$;

create or replace function public._rp_credit(_pid uuid,_amt bigint) returns void language sql security definer set search_path='' as $$
  update public.players set balance=balance+_amt where id=_pid $$;

create or replace function public._rp_policy(_key text,_def numeric) returns numeric language sql security definer stable set search_path='' as $$
  select coalesce((select val from public.gov_policy where key=_key and (until is null or until>now())),_def) $$;
create or replace function public._rp_active(_key text) returns boolean language sql security definer stable set search_path='' as $$
  select exists(select 1 from public.gov_policy where key=_key and until>now()) $$;

create or replace function public._rp_slug(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select l.slug from public.players p left join public.locations l on l.id=p.location_id where p.id=_pid $$;
create or replace function public._rp_need_at(_pid uuid,_slug text,_what text) returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(public._rp_slug(_pid),'')<>_slug then raise exception 'You must be at the % to do that.', _what; end if;
end $$;
create or replace function public._rp_free(_pid uuid) returns void language plpgsql security definer set search_path='' as $$
declare j timestamptz;
begin
  select jail_until into j from public.players where id=_pid;
  if j is not null and j>now() then raise exception 'You are in jail.'; end if;
end $$;

create or replace function public._rp_wanted(_pid uuid,_delta int) returns void language plpgsql security definer set search_path='' as $$
begin
  perform public._rp_prof(_pid);
  update public.players set wanted_level=greatest(0,least(5,coalesce(wanted_level,0)+_delta)) where id=_pid;
  update public.rp_profile set wanted_touched=now() where player_id=_pid;
end $$;
create or replace function public._rp_hurt(_pid uuid,_dmg int) returns void language sql security definer set search_path='' as $$
  update public.players set health=greatest(0,least(100,health-_dmg)) where id=_pid $$;
create or replace function public._rp_pname(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select coalesce(display_name,username) from public.players where id=_pid $$;

-- roles --------------------------------------------------------------------
create table if not exists public.rp_role_defs(
  role text not null, rank_level int not null, title text not null, min_points int, salary int not null,
  primary key(role,rank_level));
insert into public.rp_role_defs(role,rank_level,title,min_points,salary) values
 ('police',0,'Police Cadet',0,3000),('police',1,'Constable',20,5000),('police',2,'Inspector',80,9000),('police',3,'Superintendent',200,15000),('police',4,'Commissioner of Police',null,30000),
 ('medical',0,'Medical Intern',0,3000),('medical',1,'Doctor',25,7000),('medical',2,'Consultant',100,14000),('medical',3,'Chief Medical Director',null,25000),
 ('legal',0,'Law Clerk',0,2500),('legal',1,'Lawyer',30,7000),('legal',2,'Senior Advocate (SAN)',120,15000),
 ('judge',1,'Magistrate',null,12000),('judge',2,'High Court Judge',null,20000),
 ('teacher',0,'Teaching Assistant',0,2500),('teacher',1,'Teacher',20,5000),('teacher',2,'Lecturer',80,9000),('teacher',3,'Professor',200,16000),
 ('journalist',0,'Reporter',0,2000),('journalist',1,'Correspondent',40,5000),('journalist',2,'Editor',150,9000),
 ('inec',0,'INEC Ad-hoc Staff',0,3000),('inec',1,'Electoral Officer',null,9000)
on conflict do nothing;
create table if not exists public.rp_roles(
  player_id uuid primary key references public.players(id) on delete cascade,
  role text not null, rank_level int not null default 0, points int not null default 0,
  since timestamptz not null default now(), last_salary timestamptz not null default now());

-- offices (political / ministerial) ------------------------------------------
create table if not exists public.gov_offices(
  code text primary key, title text not null, rank int not null, salary int not null,
  seats int not null default 1, elected boolean not null default false, term_days int not null default 7, appointed_by text);
insert into public.gov_offices(code,title,rank,salary,seats,elected,term_days,appointed_by) values
 ('president','President of Michael City',10,60000,1,true,7,null),
 ('vice_president','Vice President',9,45000,1,false,7,'president'),
 ('mayor','Mayor',7,35000,1,true,7,null),
 ('senator','Senator',6,30000,3,true,7,null),
 ('minister_finance','Minister of Finance',8,40000,1,false,7,'president'),
 ('minister_health','Minister of Health',8,40000,1,false,7,'president'),
 ('minister_police','Minister of Police Affairs',8,40000,1,false,7,'president'),
 ('minister_education','Minister of Education',8,40000,1,false,7,'president'),
 ('chief_judge','Chief Judge',8,40000,1,false,7,'president'),
 ('inec_chairman','INEC Chairman',8,35000,1,false,7,'president')
on conflict do nothing;
create table if not exists public.gov_holders(
  id uuid primary key default gen_random_uuid(), office text not null references public.gov_offices(code),
  player_id uuid not null references public.players(id) on delete cascade, party_id uuid,
  since timestamptz not null default now(), until timestamptz, source text not null default 'appointed');
create index if not exists gov_holders_office on public.gov_holders(office);
create index if not exists gov_holders_player on public.gov_holders(player_id);

create or replace function public._office(_pid uuid,_office text) returns boolean language sql security definer stable set search_path='' as $$
  select exists(select 1 from public.gov_holders where office=_office and player_id=_pid and (until is null or until>now())) $$;
create or replace function public._is_admin_pid(_pid uuid) returns boolean language sql security definer stable set search_path='' as $$
  select coalesce((select is_admin from public.players where id=_pid),false) $$;

create or replace function public._role_of(_pid uuid,_role text) returns int language sql security definer stable set search_path='' as $$
  select coalesce((select rank_level from public.rp_roles where player_id=_pid and role=_role),-1) $$;

create or replace function public._rp_points(_pid uuid,_n int) returns void language plpgsql security definer set search_path='' as $$
declare r record; nr int;
begin
  update public.rp_roles set points=points+_n where player_id=_pid returning * into r;
  if not found then return; end if;
  select max(rank_level) into nr from public.rp_role_defs where role=r.role and min_points is not null and min_points<=r.points;
  if nr is not null and nr>r.rank_level then update public.rp_roles set rank_level=nr where player_id=_pid; end if;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Crime, wanted level, jail, bail
-- ---------------------------------------------------------------------------
create table if not exists public.rp_crimes(
  kind text primary key, label text not null, icon text not null, descr text not null,
  risk int not null, wanted int not null, reward_min int not null, reward_max int not null,
  fine int not null, jail int not null, efcc int not null default 0, need_license text);
insert into public.rp_crimes(kind,label,icon,descr,risk,wanted,reward_min,reward_max,fine,jail,efcc,need_license) values
 ('pickpocket','Pickpocket in the crowd','🧤','Lift a wallet at the market. Quick cash, quick trouble.',35,1,2000,9000,15000,5,0,null),
 ('shoplift','Shoplift from a store','🛍️','Grab and go before the CCTV catches you.',30,1,3000,12000,20000,6,0,null),
 ('scam_419','Run an online scam','💻','Yahoo-yahoo style hustle. Big money, EFCC watches this.',40,2,20000,90000,150000,12,10,null),
 ('street_race','Illegal street race','🏎️','Race through the city at night. Without a driver licence the fine doubles.',35,1,10000,30000,60000,8,0,'driver'),
 ('car_theft','Steal a car','🚗','High risk, high reward.',55,3,80000,250000,400000,25,0,null),
 ('hawk_illegal','Hawk without a permit','📦','Sell on the road without a hawker permit. Small money.',20,1,1500,6000,8000,3,0,'hawker')
on conflict do nothing;

create or replace function public.crime_catalog() returns json language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(c order by risk),'[]'::json) from public.rp_crimes c $$;

create or replace function public.crime_commit(_kind text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; c record; risk numeric; got boolean; reward bigint:=0; fine bigint:=0; jail int:=0; fm numeric; lic boolean:=true; dmg int:=0;
begin
  perform public._rp_prof(me);
  select * into p from public.players where id=me for update;
  if p.is_banned or p.is_frozen then raise exception 'Your account is restricted.'; end if;
  perform public._rp_free(me);
  select * into c from public.rp_crimes where kind=_kind;
  if not found then raise exception 'Unknown activity.'; end if;
  if p.energy<10 then raise exception 'You are too tired. Rest first.'; end if;
  perform public._rp_cd(me,'crime',45);
  if c.need_license is not null then
    select c.need_license=any(licenses) into lic from public.rp_profile where player_id=me;
  end if;
  risk:=least(95,c.risk+coalesce(p.wanted_level,0)*6-least(15,coalesce(p.skill_street,0)/10.0)+case when lic then 0 else 10 end);
  got:=random()*100<risk;
  update public.players set energy=greatest(0,energy-10) where id=me;
  if got then
    fm:=public._rp_policy('fine_multiplier',100)/100.0;
    fine:=round(c.fine*fm*case when lic then 1 else 2 end);
    fine:=least(fine,greatest(0,p.balance));
    jail:=c.jail;
    dmg:=5+floor(random()*11)::int;
    if fine>0 then perform public._rp_pay_treasury(me,fine,'crime_fine'); end if;
    perform public._rp_hurt(me,dmg);
    perform public._rp_wanted(me,c.wanted);
    update public.players set jail_until=now()+make_interval(mins=>jail), efcc_risk=least(100,coalesce(efcc_risk,0)+c.efcc/2) where id=me;
    insert into public.crime_incidents(suspect_player_id,crime_type,location_id,severity,detected,escaped,arrested,fine_amount,jail_minutes)
      values(me,c.kind,p.location_id,c.wanted,true,false,true,fine,jail);
    return json_build_object('caught',true,'fine',fine,'jail_minutes',jail,'damage',dmg,'label',c.label);
  end if;
  reward:=c.reward_min+floor(random()*(c.reward_max-c.reward_min+1))::bigint;
  perform public._rp_credit(me,reward);
  perform public._rp_wanted(me,case when c.wanted>=2 then 1 else 0 end);
  update public.players set efcc_risk=least(100,coalesce(efcc_risk,0)+c.efcc), clout_points=coalesce(clout_points,0)+1, skill_street=coalesce(skill_street,0)+1 where id=me;
  insert into public.crime_incidents(suspect_player_id,crime_type,location_id,severity,detected,escaped,arrested,fine_amount,jail_minutes)
    values(me,c.kind,p.location_id,c.wanted,false,true,false,0,0);
  return json_build_object('caught',false,'reward',reward,'label',c.label);
end $$;

create or replace function public.crime_bribe() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); w int; cost bigint;
begin
  perform public._rp_free(me);
  select coalesce(wanted_level,0) into w from public.players where id=me;
  if w<=0 then raise exception 'You are not wanted.'; end if;
  perform public._rp_cd(me,'bribe',120);
  cost:=40000*w;
  perform public._rp_pay_treasury(me,cost,'bribe');
  if random()<0.6 then
    update public.players set wanted_level=0 where id=me;
    return json_build_object('ok',true,'cost',cost,'message','The officer looked away. Your record is clean again.');
  end if;
  perform public._rp_wanted(me,1);
  return json_build_object('ok',false,'cost',cost,'message','The officer took the money and still wrote you up. Wanted level went up.');
end $$;

create or replace function public.bail_pay() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); j timestamptz; mins numeric; cost bigint;
begin
  select jail_until into j from public.players where id=me;
  if j is null or j<=now() then raise exception 'You are not in jail.'; end if;
  mins:=ceil(extract(epoch from j-now())/60.0);
  cost:=round(mins*2500*public._rp_policy('bail_multiplier',100)/100.0);
  perform public._rp_pay_treasury(me,cost,'bail');
  update public.players set jail_until=null where id=me;
  return json_build_object('ok',true,'cost',cost);
end $$;

create or replace function public.community_service() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record;
begin
  perform public._rp_prof(me);
  select * into p from public.players where id=me for update;
  if p.energy<8 then raise exception 'Too tired for community service.'; end if;
  perform public._rp_cd(me,'community',120);
  update public.players set energy=energy-8, clout_points=coalesce(clout_points,0)+2 where id=me;
  update public.rp_profile set community_points=community_points+1 where player_id=me;
  perform public._rp_credit(me,1500);
  if coalesce(p.wanted_level,0)>0 then perform public._rp_wanted(me,-1); end if;
  return json_build_object('ok',true,'reward',1500,'message','You helped clean up the neighbourhood. Wanted level reduced.');
end $$;

-- status ----------------------------------------------------------------------
create or replace function public.rp_status() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; pr record; ro record; d record; n int; raid bigint:=0; pay bigint; periods int; sal int:=0; msg text;
begin
  perform public._rp_prof(me);
  select * into pr from public.rp_profile where player_id=me;
  select * into p from public.players where id=me for update;
  n:=floor(extract(epoch from now()-pr.wanted_touched)/360)::int;
  if n>0 then
    if coalesce(p.wanted_level,0)>0 then update public.players set wanted_level=greatest(0,wanted_level-n) where id=me; end if;
    update public.rp_profile set wanted_touched=pr.wanted_touched+make_interval(mins=>n*6) where player_id=me;
  end if;
  if coalesce(p.efcc_risk,0)>=80 then
    raid:=least(2000000,floor(p.balance*0.15)::bigint);
    if raid>0 then perform public._rp_pay_treasury(me,raid,'efcc_raid'); end if;
    insert into public.efcc_cases(player_id,trigger,amount,status,note) values(me,'scam_activity',raid,'closed','EFCC froze part of your account after repeated suspicious scam activity.');
    update public.players set efcc_risk=20 where id=me;
    msg:='EFCC raided your account and took ₦'||raid;
  end if;
  select * into p from public.players where id=me;
  select r.*,d2.title,d2.salary into ro from public.rp_roles r join public.rp_role_defs d2 on d2.role=r.role and d2.rank_level=r.rank_level where r.player_id=me;
  select coalesce(sum(o.salary),0) into sal from public.gov_holders h join public.gov_offices o on o.code=h.office where h.player_id=me and (h.until is null or h.until>now());
  if ro.player_id is not null then sal:=sal+ro.salary; periods:=least(4,floor(extract(epoch from now()-ro.last_salary)/1800)::int); else periods:=0; end if;
  if ro.player_id is null and sal>0 then periods:=1; end if;
  return json_build_object(
    'balance',p.balance,'health',p.health,'energy',p.energy,'hunger',p.hunger,'wanted',coalesce(p.wanted_level,0),'efcc_risk',coalesce(p.efcc_risk,0),
    'jail_until',p.jail_until,'jail_seconds',case when p.jail_until>now() then ceil(extract(epoch from p.jail_until-now()))::int else 0 end,
    'bail',case when p.jail_until>now() then round(ceil(extract(epoch from p.jail_until-now())/60.0)*2500*public._rp_policy('bail_multiplier',100)/100.0) else 0 end,
    'national_id',pr.national_id,'licenses',pr.licenses,'insured_until',pr.insured_until,
    'school_level',pr.school_level,'school_points',pr.school_points,'community_points',pr.community_points,
    'role',case when ro.player_id is null then null else json_build_object('role',ro.role,'rank',ro.rank_level,'title',ro.title,'points',ro.points,'salary',ro.salary,
       'next_points',(select min(min_points) from public.rp_role_defs where role=ro.role and rank_level>ro.rank_level and min_points is not null)) end,
    'offices',coalesce((select json_agg(json_build_object('code',o.code,'title',o.title,'salary',o.salary,'until',h.until)) from public.gov_holders h join public.gov_offices o on o.code=h.office where h.player_id=me and (h.until is null or h.until>now())),'[]'::json),
    'claimable',case when sal>0 then sal*greatest(periods,0) else 0 end,
    'treasury',(select balance from public.gov_treasury where id=1),
    'tax_rate',public._rp_policy('tax_rate',5),'fine_multiplier',public._rp_policy('fine_multiplier',100),
    'free_health',public._rp_active('free_health'),'free_school',public._rp_active('free_school'),
    'location',public._rp_slug(me),'message',msg,'is_admin',coalesce(p.is_admin,false));
end $$;

-- ---------------------------------------------------------------------------
-- 3. Jobs and ranks
-- ---------------------------------------------------------------------------
create or replace function public.role_defs() returns json language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(d order by role,rank_level),'[]'::json) from public.rp_role_defs d $$;

create or replace function public.role_apply(_role text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; d record;
begin
  perform public._rp_free(me);
  select * into p from public.players where id=me;
  select * into d from public.rp_role_defs where role=_role and min_points=0 order by rank_level limit 1;
  if not found then raise exception 'You cannot apply for that job directly. It is by appointment.'; end if;
  if _role='police' and (coalesce(p.wanted_level,0)>0 or exists(select 1 from public.crime_incidents where suspect_player_id=me and arrested and created_at>now()-interval '1 day')) then
    raise exception 'Police will not take you with a fresh criminal record.'; end if;
  if exists(select 1 from public.rp_roles where player_id=me) then raise exception 'Quit your current job first.'; end if;
  insert into public.rp_roles(player_id,role,rank_level) values(me,_role,d.rank_level);
  return json_build_object('ok',true,'title',d.title);
end $$;

create or replace function public.role_quit() returns void language plpgsql security definer set search_path='' as $$
begin delete from public.rp_roles where player_id=public._rp_me(); end $$;

create or replace function public.role_claim_salary() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); ro record; sal int:=0; periods int; pay bigint; from_tre bigint;
begin
  perform public._rp_free(me);
  select r.*,d.salary into ro from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.player_id=me;
  select coalesce(sum(o.salary),0) into sal from public.gov_holders h join public.gov_offices o on o.code=h.office where h.player_id=me and (h.until is null or h.until>now());
  if ro.player_id is not null then
    sal:=sal+ro.salary; periods:=least(4,floor(extract(epoch from now()-ro.last_salary)/1800)::int);
  else
    perform public._rp_cd(me,'office_salary',1800); periods:=1;
  end if;
  if sal<=0 or periods<=0 then raise exception 'No salary due yet. Salaries are paid every 30 minutes.'; end if;
  pay:=sal*periods;
  update public.gov_treasury set balance=greatest(0,balance-pay) where id=1;
  perform public._rp_credit(me,pay);
  if ro.player_id is not null then update public.rp_roles set last_salary=last_salary+make_interval(mins=>30*periods) where player_id=me; end if;
  return json_build_object('ok',true,'paid',pay);
end $$;

create or replace function public.role_appoint(_target uuid,_role text,_rank int) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); ok boolean:=false;
begin
  if not exists(select 1 from public.rp_role_defs where role=_role and rank_level=_rank) then raise exception 'Unknown role.'; end if;
  ok:=public._is_admin_pid(me) or public._office(me,'president')
    or (_role='police' and public._office(me,'minister_police'))
    or (_role='medical' and public._office(me,'minister_health'))
    or (_role='judge' and public._office(me,'chief_judge'))
    or (_role='inec' and public._office(me,'inec_chairman'))
    or (_role='teacher' and public._office(me,'minister_education'));
  if not ok then raise exception 'You do not have the authority to appoint to that role.'; end if;
  insert into public.rp_roles(player_id,role,rank_level,points) values(_target,_role,_rank,0)
  on conflict(player_id) do update set role=excluded.role, rank_level=excluded.rank_level, since=now();
end $$;

-- ---------------------------------------------------------------------------
-- 4. Police work (officers)
-- ---------------------------------------------------------------------------
create table if not exists public.rp_cases(
  id uuid primary key default gen_random_uuid(), defendant uuid not null references public.players(id) on delete cascade,
  officer uuid references public.players(id) on delete set null, kind text not null, title text not null,
  fine bigint not null default 0, jail_minutes int not null default 0, status text not null default 'open',
  lawyer uuid references public.players(id) on delete set null, judge uuid references public.players(id) on delete set null,
  verdict text, created_at timestamptz not null default now(), ruled_at timestamptz);
create index if not exists rp_cases_def on public.rp_cases(defendant, status);

create or replace function public.rp_players_here() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); loc uuid;
begin
  select location_id into loc from public.players where id=me;
  return coalesce((select json_agg(json_build_object('id',p.id,'name',coalesce(p.display_name,p.username),'wanted',coalesce(p.wanted_level,0),
     'health',p.health,'jailed',coalesce(p.jail_until>now(),false),'role',(select r.role from public.rp_roles r where r.player_id=p.id))
     order by coalesce(p.wanted_level,0) desc) from public.players p where p.location_id=loc and p.id<>me and not p.is_banned),'[]'::json);
end $$;

create or replace function public.police_report(_target uuid,_desc text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); loc uuid;
begin
  perform public._rp_free(me);
  if _target=me then raise exception 'You cannot report yourself.'; end if;
  if not exists(select 1 from public.players where id=_target) then raise exception 'Player not found.'; end if;
  perform public._rp_cd(me,'report',120);
  select location_id into loc from public.players where id=me;
  insert into public.police_reports(reporter_player_id,location_id,description) values(me,loc,left(coalesce(_desc,'Suspicious behaviour'),240)||' [suspect:'||_target||']');
  perform public._rp_wanted(_target,1);
  return json_build_object('ok',true,'message','Report filed. Officers have been alerted.');
end $$;

create or replace function public.police_wanted_list() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._role_of(me,'police')<0 and not public._is_admin_pid(me) then raise exception 'Only police officers can see this.'; end if;
  return coalesce((select json_agg(json_build_object('id',p.id,'name',coalesce(p.display_name,p.username),'wanted',p.wanted_level,
     'location',(select l.name from public.locations l where l.id=p.location_id),'same_place',(p.location_id=(select location_id from public.players where id=me)))
     order by p.wanted_level desc) from public.players p where coalesce(p.wanted_level,0)>0 and not coalesce(p.jail_until>now(),false)),'[]'::json);
end $$;

create or replace function public.police_patrol() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int; reward bigint; caught boolean;
begin
  perform public._rp_free(me);
  rk:=public._role_of(me,'police');
  if rk<0 then raise exception 'Join the police first.'; end if;
  perform public._rp_cd(me,'patrol',180);
  update public.players set energy=greatest(0,energy-6) where id=me;
  caught:=random()<0.45;
  reward:=3000+rk*1500+case when caught then 3000 else 0 end;
  perform public._rp_credit(me,reward);
  perform public._rp_points(me,case when caught then 6 else 2 end);
  return json_build_object('ok',true,'reward',reward,'message',case when caught then 'You caught a street offender and handed him to the station. Great work!' else 'Quiet patrol. The streets are calmer because of you.' end);
end $$;

create or replace function public.police_fine(_target uuid,_amount bigint,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._role_of(me,'police'); cap bigint; amt bigint;
begin
  perform public._rp_free(me);
  if rk<0 then raise exception 'Only police officers can issue fines.'; end if;
  if _target=me then raise exception 'Not yourself.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then raise exception 'The suspect is not here with you.'; end if;
  perform public._rp_cd(me,'pfine',30);
  cap:=20000*(rk+1)::bigint; amt:=least(greatest(_amount,1000),cap);
  perform public._rp_pay_treasury(_target,least(amt,(select balance from public.players where id=_target)),'police_fine');
  insert into public.rp_cases(defendant,officer,kind,title,fine,status,verdict) values(_target,me,'fine',left(coalesce(_reason,'Traffic / public order offence'),120),amt,'paid','Fine paid on the spot');
  perform public._rp_credit(me,round(amt*0.1));
  perform public._rp_points(me,3);
  return json_build_object('ok',true,'fined',amt);
end $$;

create or replace function public.police_arrest(_target uuid,_minutes int,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._role_of(me,'police'); w int; mins int; fine bigint;
begin
  perform public._rp_free(me);
  if rk<0 then raise exception 'Only police officers can arrest.'; end if;
  if _target=me then raise exception 'Not yourself.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then raise exception 'The suspect is not here with you.'; end if;
  select coalesce(wanted_level,0) into w from public.players where id=_target;
  if w<=0 then raise exception 'That person is not wanted. File a report first or wait for evidence.'; end if;
  perform public._rp_cd(me,'arrest',60);
  mins:=least(greatest(_minutes,3),10+rk*10,40);
  fine:=round(w*30000*public._rp_policy('fine_multiplier',100)/100.0);
  update public.players set jail_until=now()+make_interval(mins=>mins), wanted_level=0 where id=_target;
  insert into public.rp_cases(defendant,officer,kind,title,fine,jail_minutes,status) values(_target,me,'arrest',left(coalesce(_reason,'Arrested on suspicion'),120),fine,mins,'open');
  perform public._rp_credit(me,5000);
  perform public._rp_points(me,10);
  return json_build_object('ok',true,'jail_minutes',mins,'case_fine',fine);
end $$;

create or replace function public.police_release(_target uuid) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._role_of(me,'police')<2 and not public._office(me,'minister_police') and not public._is_admin_pid(me) then raise exception 'Only an Inspector or above can release suspects.'; end if;
  update public.players set jail_until=null where id=_target;
  update public.rp_cases set status='dismissed', verdict='Released by police', ruled_at=now() where defendant=_target and status='open';
end $$;

-- ---------------------------------------------------------------------------
-- 5. Courts
-- ---------------------------------------------------------------------------
create or replace function public.case_mine() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(json_build_object('id',c.id,'title',c.title,'kind',c.kind,'fine',c.fine,'jail_minutes',c.jail_minutes,'status',c.status,'verdict',c.verdict,
    'lawyer',(select public._rp_pname(c.lawyer)),'created_at',c.created_at) order by c.created_at desc) from public.rp_cases c where c.defendant=me),'[]'::json);
end $$;

create or replace function public.lawyers_list() returns json language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',r.player_id,'name',public._rp_pname(r.player_id),'title',d.title,'fee',50000+r.rank_level*50000)),'[]'::json)
  from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.role='legal' and r.rank_level>=1 $$;

create or replace function public.case_pay(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record;
begin
  select * into c from public.rp_cases where id=_id and defendant=me for update;
  if not found or c.status not in ('open','hearing') then raise exception 'Nothing to pay on this case.'; end if;
  perform public._rp_pay_treasury(me,c.fine,'court_fine');
  update public.rp_cases set status='paid', verdict='Fine paid', ruled_at=now() where id=_id;
  update public.players set jail_until=case when jail_until>now() then now()+((jail_until-now())/2) else jail_until end where id=me;
  return json_build_object('ok',true,'paid',c.fine);
end $$;

create or replace function public.case_hire_lawyer(_id uuid,_lawyer uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record; fee bigint; rk int;
begin
  select * into c from public.rp_cases where id=_id and defendant=me for update;
  if not found or c.status not in ('open','hearing') then raise exception 'This case cannot take a lawyer now.'; end if;
  rk:=public._role_of(_lawyer,'legal');
  if rk<1 then raise exception 'That player is not a qualified lawyer.'; end if;
  if _lawyer=me then raise exception 'You cannot hire yourself.'; end if;
  fee:=50000+rk*50000;
  perform public._rp_pay_treasury(me,fee,'lawyer_fee');
  update public.gov_treasury set balance=balance-fee where id=1;
  perform public._rp_credit(_lawyer,fee);
  update public.rp_cases set lawyer=_lawyer where id=_id;
  perform public._rp_points(_lawyer,8);
  return json_build_object('ok',true,'fee',fee);
end $$;

create or replace function public._rp_apply_verdict(_id uuid,_verdict text,_fine bigint,_jail int,_judge uuid) returns void language plpgsql security definer set search_path='' as $$
declare c record; paid bigint;
begin
  select * into c from public.rp_cases where id=_id for update;
  if _verdict='dismiss' then
    update public.rp_cases set status='dismissed',verdict='Case dismissed',judge=_judge,ruled_at=now() where id=_id;
    update public.players set jail_until=null where id=c.defendant;
    return;
  end if;
  paid:=least(_fine,(select balance from public.players where id=c.defendant));
  if paid>0 then perform public._rp_pay_treasury(c.defendant,paid,'court_fine'); end if;
  update public.players set jail_until=case when _jail>0 then now()+make_interval(mins=>_jail) else null end where id=c.defendant;
  update public.rp_cases set status='convicted',fine=_fine,jail_minutes=_jail,verdict='Convicted: fine ₦'||_fine||', '||_jail||' min',judge=_judge,ruled_at=now() where id=_id;
end $$;

-- Plead your case: the circuit court rules automatically if no human judge is around.
create or replace function public.case_plea(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record; chance numeric:=0.3; f bigint; j int;
begin
  select * into c from public.rp_cases where id=_id and defendant=me for update;
  if not found or c.status<>'open' then raise exception 'This case is not open.'; end if;
  perform public._rp_cd(me,'plea',60);
  if c.lawyer is not null then chance:=0.55; end if;
  if random()<chance then
    perform public._rp_apply_verdict(_id,'dismiss',0,0,null);
    return json_build_object('ok',true,'verdict','dismissed','message','The court dismissed your case.');
  end if;
  f:=round(c.fine*case when c.lawyer is not null then 0.6 else 0.85 end);
  j:=round(c.jail_minutes*case when c.lawyer is not null then 0.5 else 0.8 end);
  perform public._rp_apply_verdict(_id,'convict',f,j,null);
  return json_build_object('ok',true,'verdict','convicted','fine',f,'jail',j,'message','The court found you guilty with a reduced sentence.');
end $$;

create or replace function public.judge_cases() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._role_of(me,'judge')<0 and not public._office(me,'chief_judge') and not public._is_admin_pid(me) then raise exception 'Only judges can see the docket.'; end if;
  return coalesce((select json_agg(json_build_object('id',c.id,'defendant',public._rp_pname(c.defendant),'title',c.title,'fine',c.fine,'jail_minutes',c.jail_minutes,'lawyer',public._rp_pname(c.lawyer),'status',c.status) order by c.created_at)
    from public.rp_cases c where c.status in ('open','hearing')),'[]'::json);
end $$;

create or replace function public.judge_rule(_id uuid,_verdict text,_fine bigint,_jail int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record;
begin
  if public._role_of(me,'judge')<0 and not public._office(me,'chief_judge') and not public._is_admin_pid(me) then raise exception 'Only judges can rule on cases.'; end if;
  select * into c from public.rp_cases where id=_id and status in ('open','hearing');
  if not found then raise exception 'Case not found.'; end if;
  if c.defendant=me then raise exception 'A judge cannot rule on their own case.'; end if;
  if _verdict not in ('convict','dismiss') then raise exception 'Verdict must be convict or dismiss.'; end if;
  perform public._rp_apply_verdict(_id,_verdict,greatest(0,least(_fine,5000000)),greatest(0,least(_jail,60)),me);
  perform public._rp_points(me,5);
  perform public._rp_credit(me,4000);
  return json_build_object('ok',true);
end $$;

-- ---------------------------------------------------------------------------
-- 6. Hospital and pharmacy
-- ---------------------------------------------------------------------------
create or replace function public.hospital_menu() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); free boolean:=public._rp_active('free_health'); ins boolean; mult numeric;
begin
  select coalesce(insured_until>now(),false) into ins from public.rp_profile where player_id=me;
  mult:=case when free then 0 when ins then 0.5 else 1 end;
  return json_build_object('free',free,'insured',coalesce(ins,false),'items',json_build_array(
    json_build_object('id','checkup','name','Check-up','desc','+15 health','price',round(4000*mult)),
    json_build_object('id','treatment','name','Treatment ward','desc','+50 health','price',round(18000*mult)),
    json_build_object('id','surgery','name','Surgery & recovery','desc','Full health, +30 energy','price',round(90000*mult))),
    'insurance_price',20000);
end $$;

create or replace function public.hospital_treat(_service text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); m json; price bigint; hp int; en int:=0; ins boolean; mult numeric;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  m:=public.hospital_menu();
  select (i->>'price')::bigint into price from json_array_elements(m->'items') i where i->>'id'=_service;
  if price is null then raise exception 'Unknown service.'; end if;
  hp:=case _service when 'checkup' then 15 when 'treatment' then 50 else 100 end;
  if _service='surgery' then en:=30; end if;
  if price>0 then perform public._rp_pay_treasury(me,price,'hospital'); end if;
  update public.players set health=least(100,health+hp), energy=least(100,energy+en) where id=me;
  return json_build_object('ok',true,'paid',price);
end $$;

create or replace function public.hospital_insure() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._rp_prof(me);
  perform public._rp_pay_treasury(me,20000,'health_insurance');
  update public.rp_profile set insured_until=greatest(coalesce(insured_until,now()),now())+interval '7 days' where player_id=me;
  return json_build_object('ok',true);
end $$;

create or replace function public.hospital_emergency() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); hosp uuid; h int;
begin
  select health into h from public.players where id=me;
  if h>25 then raise exception 'You are not in critical condition (health must be 25 or less).'; end if;
  perform public._rp_cd(me,'ambulance',300);
  perform public._rp_pay_treasury(me,least(35000,(select balance from public.players where id=me)),'ambulance');
  select id into hosp from public.locations where slug='michael-hospital';
  update public.players set health=60, location_id=hosp where id=me;
  return json_build_object('ok',true,'message','An ambulance rushed you to the hospital. Health restored to 60.');
end $$;

create or replace function public.pharmacy_buy(_item text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); price bigint; hp int:=0; en int:=0;
begin
  perform public._rp_need_at(me,'michael-pharmacy','Pharmacy');
  select p,h,e into price,hp,en from (values ('paracetamol',1200,5,0),('malaria',5500,20,0),('vitamins',3000,0,10),('firstaid',2500,10,0),('energy',4000,0,25)) v(i,p,h,e) where i=_item;
  if price is null then raise exception 'Unknown product.'; end if;
  perform public._rp_pay_treasury(me,price,'pharmacy');
  update public.players set health=least(100,health+hp), energy=least(100,energy+en) where id=me;
  return json_build_object('ok',true,'paid',price);
end $$;

create or replace function public.doctor_treat(_target uuid,_service text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._role_of(me,'medical'); price bigint; hp int;
begin
  perform public._rp_free(me);
  if rk<1 then raise exception 'Only qualified doctors can treat patients.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then raise exception 'The patient is not here with you.'; end if;
  select p,h into price,hp from (values ('checkup',4000,15),('treatment',18000,50),('surgery',90000,100)) v(i,p,h) where i=_service;
  if price is null then raise exception 'Unknown service.'; end if;
  perform public._rp_pay_treasury(_target,price,'doctor_fee');
  update public.gov_treasury set balance=balance-round(price*0.6) where id=1;
  perform public._rp_credit(me,round(price*0.6));
  update public.players set health=least(100,health+hp) where id=_target;
  perform public._rp_points(me,6);
  return json_build_object('ok',true,'earned',round(price*0.6));
end $$;

-- ---------------------------------------------------------------------------
-- 7. Licence centre and school
-- ---------------------------------------------------------------------------
create or replace function public.license_buy(_kind text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); price bigint;
begin
  perform public._rp_need_at(me,'michael-license-center','License Center');
  perform public._rp_prof(me);
  price:=case _kind when 'driver' then 25000 when 'business' then 75000 when 'hawker' then 5000 when 'voter_card' then 0 else null end;
  if price is null then raise exception 'Unknown licence.'; end if;
  if _kind=any((select licenses from public.rp_profile where player_id=me)) then raise exception 'You already have this licence.'; end if;
  if price>0 then perform public._rp_pay_treasury(me,price,'license'); end if;
  update public.rp_profile set licenses=array_append(licenses,_kind) where player_id=me;
  return json_build_object('ok',true,'paid',price);
end $$;

create or replace function public.school_do(_kind text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; pts int; msg text; cost bigint:=0;
begin
  perform public._rp_need_at(me,'michael-university','University Campus');
  perform public._rp_free(me);
  perform public._rp_prof(me);
  select * into p from public.players where id=me for update;
  if _kind not in ('class','library','sports','debate','exam') then raise exception 'Unknown activity.'; end if;
  if _kind='exam' then
    if (select school_points from public.rp_profile where player_id=me)<10 then raise exception 'You need at least 10 study points before an exam.'; end if;
    perform public._rp_cd(me,'exam',600);
    if random()<0.6+least(0.3,coalesce(p.skill_corporate,0)/200.0) then
      update public.rp_profile set school_level=school_level+1, school_points=school_points-10 where player_id=me;
      perform public._rp_credit(me,20000);
      update public.players set skill_corporate=coalesce(skill_corporate,0)+3 where id=me;
      return json_build_object('ok',true,'passed',true,'message','You passed! New certificate level earned and a ₦20,000 scholarship prize.');
    end if;
    return json_build_object('ok',true,'passed',false,'message','You failed the exam. Study more and try again.');
  end if;
  if p.energy<10 then raise exception 'Too tired to study. Rest first.'; end if;
  perform public._rp_cd(me,'school_'||_kind,60);
  if not public._rp_active('free_school') and _kind in ('class','library') then cost:=2000; perform public._rp_pay_treasury(me,cost,'school_fee'); end if;
  update public.players set energy=energy-10 where id=me;
  if _kind='class' then update public.players set skill_corporate=coalesce(skill_corporate,0)+2 where id=me; pts:=3; msg:='You attended class.';
  elsif _kind='library' then update public.players set skill_tech=coalesce(skill_tech,0)+3 where id=me; pts:=4; msg:='You studied in the library.';
  elsif _kind='sports' then update public.players set health=least(100,health+5), clout_points=coalesce(clout_points,0)+3 where id=me; pts:=1; msg:='Sports day! You feel great.';
  else update public.players set skill_corporate=coalesce(skill_corporate,0)+3, clout_points=coalesce(clout_points,0)+2 where id=me; pts:=2; msg:='You won a round of debate.'; end if;
  update public.rp_profile set school_points=school_points+pts where player_id=me;
  return json_build_object('ok',true,'message',msg,'cost',cost,'points',pts);
end $$;

-- ---------------------------------------------------------------------------
-- 8. Admin overrides
-- ---------------------------------------------------------------------------
create or replace function public.admin_gov_set(_office text,_player uuid) returns void language plpgsql security definer set search_path='' as $$
declare o record;
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  select * into o from public.gov_offices where code=_office;
  if not found then raise exception 'Unknown office.'; end if;
  if o.seats=1 then delete from public.gov_holders where office=_office; end if;
  insert into public.gov_holders(office,player_id,until,source) values(_office,_player,now()+make_interval(days=>o.term_days),'admin');
end $$;
create or replace function public.admin_treasury_add(_amt bigint) returns void language plpgsql security definer set search_path='' as $$
begin if not public._is_game_admin() then raise exception 'Admins only.'; end if; perform public._treasury_add(_amt); end $$;

-- ---------------------------------------------------------------------------
-- 9. Lock everything down, grant only the RPCs
-- ---------------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['gov_treasury','gov_policy','rp_cooldown','rp_profile','rp_role_defs','rp_roles','gov_offices','gov_holders','rp_crimes','rp_cases'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
  end loop;
end $$;

do $$ declare f text; begin
  foreach f in array array[
   'crime_catalog()','crime_commit(text)','crime_bribe()','bail_pay()','community_service()','rp_status()','role_defs()','role_apply(text)','role_quit()','role_claim_salary()',
   'role_appoint(uuid,text,int)','rp_players_here()','police_report(uuid,text)','police_wanted_list()','police_patrol()','police_fine(uuid,bigint,text)','police_arrest(uuid,int,text)',
   'police_release(uuid)','case_mine()','lawyers_list()','case_pay(uuid)','case_hire_lawyer(uuid,uuid)','case_plea(uuid)','judge_cases()','judge_rule(uuid,text,bigint,int)',
   'hospital_menu()','hospital_treat(text)','hospital_insure()','hospital_emergency()','pharmacy_buy(text)','doctor_treat(uuid,text)','license_buy(text)','school_do(text)',
   'admin_gov_set(text,uuid)','admin_treasury_add(bigint)'] loop
    execute format('revoke all on function public.%s from public, anon',f);
    execute format('grant execute on function public.%s to authenticated',f);
  end loop;
  foreach f in array array['_rp_me()','_rp_prof(uuid)','_rp_cd(uuid,text,int)','_treasury_add(bigint)','_rp_pay_treasury(uuid,bigint,text)','_rp_credit(uuid,bigint)','_rp_policy(text,numeric)',
   '_rp_active(text)','_rp_slug(uuid)','_rp_need_at(uuid,text,text)','_rp_free(uuid)','_rp_wanted(uuid,int)','_rp_hurt(uuid,int)','_rp_pname(uuid)','_office(uuid,text)','_is_admin_pid(uuid)',
   '_role_of(uuid,text)','_rp_points(uuid,int)','_rp_apply_verdict(uuid,text,bigint,int,uuid)','force_michael_start()','guard_michael_city_location_change()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated',f);
  end loop;
end $$;
