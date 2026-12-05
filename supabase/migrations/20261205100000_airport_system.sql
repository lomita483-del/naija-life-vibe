-- Oasis International Airport: destinations, flights, bookings, check-in, boarding passes, luggage, 13 careers, shifts, missions, shops.
-- No destination is enabled by default: the booking system works but lists only routes an admin/manager has opened.

create table if not exists public.air_destinations (
  code text primary key check (code ~ '^[A-Z]{3}$'),
  city text not null, country text not null default 'Nigeria',
  base_price bigint not null default 50000 check (base_price >= 0),
  duration_min int not null default 30 check (duration_min between 1 and 600),
  enabled boolean not null default false, created_at timestamptz not null default now());

create table if not exists public.air_flights (
  id uuid primary key default gen_random_uuid(),
  flight_no text not null unique check (flight_no ~ '^[A-Z0-9]{2}[0-9]{2,4}$'),
  dest_code text not null references public.air_destinations(code) on delete restrict,
  depart_at timestamptz not null, gate text not null default 'A1', delay_min int not null default 0 check (delay_min >= 0),
  status text not null default 'scheduled' check (status in ('scheduled','check_in','boarding','departed','delayed','cancelled','arrived')),
  capacity int not null default 60 check (capacity between 6 and 300), price bigint not null check (price >= 0),
  created_by uuid references public.players(id) on delete set null, created_at timestamptz not null default now());
create index if not exists air_flights_dest on public.air_flights(dest_code);
create index if not exists air_flights_depart on public.air_flights(depart_at);
create index if not exists air_flights_creator on public.air_flights(created_by);

create table if not exists public.air_bookings (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  player_id uuid not null references public.players(id) on delete cascade,
  flight_id uuid not null references public.air_flights(id) on delete restrict,
  class text not null default 'economy' check (class in ('economy','business','first')),
  seat text not null check (seat ~ '^[0-9]{1,2}[A-F]$'),
  price bigint not null check (price >= 0),
  status text not null default 'booked' check (status in ('booked','checked_in','boarded','flown','cancelled','refunded')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists air_bookings_player on public.air_bookings(player_id, status);
create index if not exists air_bookings_flight on public.air_bookings(flight_id);
create unique index if not exists air_bookings_seat on public.air_bookings(flight_id, seat) where status in ('booked','checked_in','boarded');
create unique index if not exists air_bookings_once on public.air_bookings(flight_id, player_id) where status in ('booked','checked_in','boarded');

create table if not exists public.air_checkins (
  booking_id uuid primary key references public.air_bookings(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  bags int not null default 0 check (bags between 0 and 3), fee bigint not null default 0,
  immigration_ok boolean not null default true, security_ok boolean not null default true, checked_in_at timestamptz not null default now());
create index if not exists air_checkins_player on public.air_checkins(player_id);

create table if not exists public.air_luggage (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.air_bookings(id) on delete cascade,
  tag text not null unique, weight_kg int not null check (weight_kg between 1 and 32),
  status text not null default 'checked' check (status in ('checked','loaded','claimed','cancelled')));
create index if not exists air_luggage_booking on public.air_luggage(booking_id);

create table if not exists public.air_boarding_passes (
  booking_id uuid primary key references public.air_bookings(id) on delete cascade,
  code text not null unique, gate text not null, seat text not null, issued_at timestamptz not null default now());

create table if not exists public.air_shifts (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  role text not null, started_at timestamptz not null default now(), ended_at timestamptz,
  minutes int, xp int, pay bigint);
create unique index if not exists air_shifts_open on public.air_shifts(player_id) where ended_at is null;
create index if not exists air_shifts_player on public.air_shifts(player_id, started_at desc);

create table if not exists public.air_missions (
  code text primary key, role text not null, title text not null, descr text not null,
  min_minutes int not null default 1, reward bigint not null, xp int not null);
create index if not exists air_missions_role on public.air_missions(role);

create table if not exists public.air_mission_log (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  shift_id uuid not null references public.air_shifts(id) on delete cascade,
  mission_code text not null references public.air_missions(code) on delete cascade,
  reward bigint not null, xp int not null, claimed_at timestamptz not null default now(),
  unique (shift_id, mission_code));
create index if not exists air_mission_log_player on public.air_mission_log(player_id, claimed_at desc);
create index if not exists air_mission_log_mission on public.air_mission_log(mission_code);

create table if not exists public.air_shop_items (
  code text primary key, shop text not null, name text not null, price bigint not null check (price >= 0),
  kind text not null check (kind in ('food','drink','gift','travel','luxury')), hunger int not null default 0,
  item_id uuid references public.items(id) on delete set null);
create index if not exists air_shop_items_item on public.air_shop_items(item_id);

create table if not exists public.air_audit (
  id bigserial primary key, player_id uuid references public.players(id) on delete set null, action text not null, detail text, at timestamptz not null default now());
create index if not exists air_audit_player on public.air_audit(player_id);

do $$ declare t text; begin
  foreach t in array array['air_destinations','air_flights','air_bookings','air_checkins','air_luggage','air_boarding_passes','air_shifts','air_missions','air_mission_log','air_shop_items','air_audit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop; end $$;

-- ---------------------------------------------------------------- careers (13)
insert into public.rp_role_defs(role,rank_level,title,min_points,salary)
select r.role, k.rk, r.titles[k.rk+1], case when r.role='air_manager' then null else (array[0,40,150,400])[k.rk+1] end,
       (r.base * (array[1.0,1.8,3.2,5.0])[k.rk+1])::int
from (values
 ('air_pilot',array['Cadet Pilot','First Officer','Captain','Senior Captain'],4000),
 ('air_cabin',array['Trainee Attendant','Flight Attendant','Senior Attendant','Cabin Manager'],3000),
 ('air_atc',array['Trainee Controller','Tower Controller','Approach Controller','Chief Controller'],3500),
 ('air_ground',array['Ramp Agent','Ground Handler','Ramp Supervisor','Ground Operations Manager'],2500),
 ('air_baggage',array['Baggage Trainee','Baggage Handler','Baggage Supervisor','Baggage Chief'],2200),
 ('air_security',array['Security Trainee','Security Officer','Security Supervisor','Head of Airport Security'],3000),
 ('air_immigration',array['Immigration Trainee','Immigration Officer','Senior Immigration Officer','Chief Immigration Officer'],3200),
 ('air_customs',array['Customs Trainee','Customs Officer','Senior Customs Officer','Customs Comptroller'],3200),
 ('air_checkin',array['Check-in Trainee','Check-in Agent','Senior Agent','Customer Service Manager'],2300),
 ('air_fire',array['Fire Cadet','Firefighter','Fire Officer','Airport Fire Chief'],3000),
 ('air_fuel',array['Fuel Trainee','Fuel Technician','Senior Fuel Technician','Fuel Operations Manager'],2600),
 ('air_engineer',array['Apprentice Mechanic','Aircraft Engineer','Senior Engineer','Chief Engineer'],3400),
 ('air_manager',array['Duty Officer','Terminal Manager','Operations Director','Airport General Manager'],5000)
) as r(role,titles,base) cross join (values (0),(1),(2),(3)) as k(rk)
on conflict do nothing;

insert into public.air_missions(code,role,title,descr,min_minutes,reward,xp)
select m.role||'_'||x.s, m.role, case x.s when 'a' then m.ta else m.tb end, case x.s when 'a' then m.da else m.db end,
       case x.s when 'a' then 2 else 6 end, case x.s when 'a' then 1500 else 4000 end, case x.s when 'a' then 3 else 8 end
from (values
 ('air_pilot','Pre-flight checks','Complete the cockpit pre-flight checklist.','Fly the sector','Fly an assigned sector safely.'),
 ('air_cabin','Safety demonstration','Brief the cabin on safety.','Cabin service','Serve the cabin and secure the galley.'),
 ('air_atc','Clear the runway','Clear a flight for take-off.','Sequence arrivals','Sequence the arrivals queue.'),
 ('air_ground','Marshal an aircraft','Guide an aircraft to its stand.','Turnaround','Complete an aircraft turnaround.'),
 ('air_baggage','Load the hold','Load checked bags into the hold.','Reconcile bags','Reconcile bag tags with the manifest.'),
 ('air_security','Screening patrol','Patrol the screening hall.','Perimeter check','Walk the perimeter fence.'),
 ('air_immigration','Passport control','Process a queue of travellers.','Document audit','Audit entry documents.'),
 ('air_customs','Inspect a parcel','Inspect declared cargo.','Duty assessment','Assess duty on imports.'),
 ('air_checkin','Open check-in','Open the check-in desks.','Assist a passenger','Resolve a ticketing problem.'),
 ('air_fire','Equipment check','Inspect the crash tenders.','Fire drill','Run a runway fire drill.'),
 ('air_fuel','Fuel inspection','Test the fuel quality.','Refuel a jet','Refuel an aircraft safely.'),
 ('air_engineer','Engine inspection','Inspect an engine.','Maintenance sign-off','Sign off a maintenance task.'),
 ('air_manager','Morning briefing','Run the duty briefing.','Operations review','Review the day''s operations.')
) as m(role,ta,da,tb,db) cross join (values ('a'),('b')) as x(s)
on conflict do nothing;

-- ---------------------------------------------------------------- shops and restaurants
insert into public.air_shop_items(code,shop,name,price,kind,hunger) values
 ('jollof','Skyline Restaurant','Jollof rice and chicken',3500,'food',35),
 ('suya','Skyline Restaurant','Suya platter',3000,'food',30),
 ('pie','Terminal Cafe','Meat pie',900,'food',12),
 ('coffee','Terminal Cafe','Coffee',1200,'drink',5),
 ('water','Airport Kiosk','Bottled water',300,'drink',2),
 ('cap','Duty Free','Oasis Airport cap',6500,'gift',0),
 ('model','Duty Free','Model aircraft',12000,'gift',0),
 ('perfume','Duty Free','Perfume',45000,'luxury',0),
 ('pillow','Travel Shop','Neck pillow',4500,'travel',0),
 ('luggage','Travel Shop','Travel suitcase',25000,'travel',0)
on conflict do nothing;
insert into public.items(category,name,description,price,stackable)
select 'airport', s.name, 'Bought at '||s.shop||', Oasis International Airport.', s.price, true from public.air_shop_items s
where s.kind<>'food' and s.kind<>'drink' and not exists(select 1 from public.items i where i.name=s.name and i.category='airport');
update public.air_shop_items s set item_id=(select i.id from public.items i where i.name=s.name and i.category='airport' limit 1) where s.item_id is null and s.kind not in ('food','drink');

-- ---------------------------------------------------------------- helpers
create or replace function public._air_mgr(_pid uuid,_min int) returns boolean language sql security definer stable set search_path='' as $$
  select public._is_admin_pid(_pid) or public._role_of(_pid,'air_manager')>=_min or public._role_of(_pid,'air_atc')>=_min+1 $$;

create or replace function public._air_mult(_class text) returns numeric language sql immutable set search_path='' as $$
  select case _class when 'first' then 4 when 'business' then 2.2 else 1 end $$;

create or replace function public._air_audit(_pid uuid,_a text,_d text) returns void language sql security definer set search_path='' as $$
  insert into public.air_audit(player_id,action,detail) values(_pid,_a,left(_d,300)) $$;

-- ---------------------------------------------------------------- overview (everything the UI needs)
create or replace function public.air_overview() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); ro record; sh record;
begin
  select r.role,r.rank_level,r.points,d.title,d.salary into ro from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.player_id=me and r.role like 'air\_%';
  select * into sh from public.air_shifts where player_id=me and ended_at is null;
  return json_build_object(
   'balance',(select balance from public.players where id=me),
   'career',case when ro.role is null then null else json_build_object('role',ro.role,'title',ro.title,'rank',ro.rank_level,'points',ro.points,'salary',ro.salary,
     'next_points',(select min(min_points) from public.rp_role_defs where role=ro.role and rank_level>ro.rank_level and min_points is not null)) end,
   'on_shift',sh.id is not null,'shift_started',sh.started_at,
   'manager',public._air_mgr(me,1),'admin',public._is_admin_pid(me),
   'destinations',coalesce((select json_agg(json_build_object('code',code,'city',city,'country',country,'price',base_price,'minutes',duration_min) order by city) from public.air_destinations where enabled),'[]'::json),
   'flights',coalesce((select json_agg(x order by x.depart_at) from (
      select f.id,f.flight_no,f.dest_code,d.city,d.country,f.depart_at,f.gate,f.status,f.delay_min,f.price,f.capacity,
        f.capacity-(select count(*) from public.air_bookings b where b.flight_id=f.id and b.status in ('booked','checked_in','boarded')) as seats_left,
        (select coalesce(json_agg(b.seat),'[]'::json) from public.air_bookings b where b.flight_id=f.id and b.status in ('booked','checked_in','boarded')) as taken
      from public.air_flights f join public.air_destinations d on d.code=f.dest_code
      where d.enabled and f.depart_at>now()-interval '3 hours' and f.depart_at<now()+interval '3 days' order by f.depart_at limit 40) x),'[]'::json),
   'bookings',coalesce((select json_agg(y order by y.depart_at desc) from (
      select b.id,b.ref,b.class,b.seat,b.price,b.status,f.id as flight_id,f.flight_no,f.dest_code,d.city,f.depart_at,f.gate,f.status as flight_status,f.delay_min,
        (select bp.code from public.air_boarding_passes bp where bp.booking_id=b.id) as pass_code,
        (select count(*) from public.air_luggage l where l.booking_id=b.id and l.status<>'cancelled') as bags
      from public.air_bookings b join public.air_flights f on f.id=b.flight_id join public.air_destinations d on d.code=f.dest_code
      where b.player_id=me order by f.depart_at desc limit 12) y),'[]'::json),
   'missions',coalesce((select json_agg(json_build_object('code',m.code,'title',m.title,'descr',m.descr,'reward',m.reward,'xp',m.xp,'min_minutes',m.min_minutes,
        'done',exists(select 1 from public.air_mission_log l where l.shift_id=sh.id and l.mission_code=m.code)) order by m.code)
      from public.air_missions m where m.role=ro.role),'[]'::json),
   'history',coalesce((select json_agg(h) from (select l.claimed_at,m.title,l.reward,l.xp from public.air_mission_log l join public.air_missions m on m.code=l.mission_code where l.player_id=me order by l.claimed_at desc limit 8) h),'[]'::json),
   'shop',coalesce((select json_agg(json_build_object('code',code,'shop',shop,'name',name,'price',price,'kind',kind) order by shop,price) from public.air_shop_items),'[]'::json),
   'careers',coalesce((select json_agg(json_build_object('role',role,'title',title,'salary',salary) order by role) from public.rp_role_defs where role like 'air\_%' and min_points=0 and rank_level=0),'[]'::json));
end $$;

-- ---------------------------------------------------------------- booking
create or replace function public.air_book(_flight uuid,_class text,_seat text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); f public.air_flights; d public.air_destinations; price bigint; bal bigint; rf text; tries int:=0; rows int; s text:=upper(btrim(coalesce(_seat,'')));
begin
  perform public._rp_free(me);
  perform public._rp_cd(me,'airbook',3);
  if _class not in ('economy','business','first') then raise exception 'Unknown cabin class.'; end if;
  select * into f from public.air_flights where id=_flight for update;
  if not found then raise exception 'That flight does not exist.'; end if;
  select * into d from public.air_destinations where code=f.dest_code;
  if not d.enabled then raise exception 'That route is not open yet.'; end if;
  if f.status not in ('scheduled','check_in','delayed') or f.depart_at<now()+interval '2 minutes' then raise exception 'This flight is closed for booking.'; end if;
  rows:=ceil(f.capacity/6.0)::int;
  if s !~ '^[0-9]{1,2}[A-F]$' or substring(s from '^[0-9]+')::int<1 or substring(s from '^[0-9]+')::int>rows then raise exception 'Choose a seat from 1A to %F.', rows; end if;
  if (select count(*) from public.air_bookings where player_id=me and status in ('booked','checked_in','boarded'))>=3 then raise exception 'You already hold 3 active bookings.'; end if;
  if exists(select 1 from public.air_bookings where flight_id=f.id and player_id=me and status in ('booked','checked_in','boarded')) then raise exception 'You are already booked on this flight.'; end if;
  if exists(select 1 from public.air_bookings where flight_id=f.id and seat=s and status in ('booked','checked_in','boarded')) then raise exception 'Seat % is taken.', s; end if;
  price:=ceil(f.price*public._air_mult(_class))::bigint;
  select balance into bal from public.players where id=me for update;
  if bal<price then raise exception 'Not enough money for this ticket.'; end if;
  update public.players set balance=balance-price where id=me;
  perform public._treasury_add(price);
  loop
    rf:='OA'||upper(substr(md5(random()::text||clock_timestamp()::text),1,6)); tries:=tries+1;
    begin
      insert into public.air_bookings(ref,player_id,flight_id,class,seat,price) values(rf,me,f.id,_class,s,price);
      exit;
    exception when unique_violation then
      if tries>5 then raise exception 'Could not issue a booking reference. Try again.'; end if;
      if exists(select 1 from public.air_bookings where flight_id=f.id and seat=s and status in ('booked','checked_in','boarded')) then raise exception 'Seat % is taken.', s; end if;
    end;
  end loop;
  return json_build_object('ok',true,'ref',rf,'price',price,'message','Booked '||f.flight_no||' to '||d.city||', seat '||s||'. Reference '||rf||'.');
end $$;

create or replace function public.air_cancel(_booking uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b public.air_bookings; f public.air_flights; refund bigint;
begin
  select * into b from public.air_bookings where id=_booking and player_id=me for update;
  if not found then raise exception 'Booking not found.'; end if;
  if b.status not in ('booked','checked_in') then raise exception 'This booking cannot be cancelled.'; end if;
  select * into f from public.air_flights where id=b.flight_id;
  if f.status in ('boarding','departed','arrived') then raise exception 'Too late to cancel: the flight is already boarding.'; end if;
  refund:=floor(b.price*case when f.depart_at>now()+interval '30 minutes' then .85 else .5 end)::bigint;
  update public.air_bookings set status='cancelled',updated_at=now() where id=b.id;
  update public.air_luggage set status='cancelled' where booking_id=b.id;
  delete from public.air_boarding_passes where booking_id=b.id;
  update public.players set balance=balance+refund where id=me;
  update public.gov_treasury set balance=balance-least(balance,refund) where id=1;
  return json_build_object('ok',true,'refund',refund,'message','Booking '||b.ref||' cancelled. Refund: N'||refund||'.');
end $$;

create or replace function public.air_reschedule(_booking uuid,_new_flight uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b public.air_bookings; fo public.air_flights; fn public.air_flights; dn public.air_destinations; fee bigint; np bigint; diff bigint; bal bigint; nseat text; rows int; i int; j int; letters text:='ABCDEF';
begin
  perform public._rp_free(me); perform public._rp_cd(me,'airresched',3);
  select * into b from public.air_bookings where id=_booking and player_id=me for update;
  if not found then raise exception 'Booking not found.'; end if;
  if b.status<>'booked' then raise exception 'Only bookings that are not yet checked in can be rescheduled.'; end if;
  select * into fo from public.air_flights where id=b.flight_id;
  select * into fn from public.air_flights where id=_new_flight for update;
  if not found or fn.id=fo.id then raise exception 'Pick a different flight.'; end if;
  select * into dn from public.air_destinations where code=fn.dest_code;
  if fn.dest_code<>fo.dest_code or not dn.enabled then raise exception 'You can only move to another flight on the same route.'; end if;
  if fn.status not in ('scheduled','check_in','delayed') or fn.depart_at<now()+interval '2 minutes' then raise exception 'The new flight is closed for booking.'; end if;
  if exists(select 1 from public.air_bookings where flight_id=fn.id and player_id=me and status in ('booked','checked_in','boarded')) then raise exception 'You already hold a seat on that flight.'; end if;
  rows:=ceil(fn.capacity/6.0)::int; nseat:=null;
  if substring(b.seat from '^[0-9]+')::int<=rows and not exists(select 1 from public.air_bookings where flight_id=fn.id and seat=b.seat and status in ('booked','checked_in','boarded')) then nseat:=b.seat; end if;
  if nseat is null then
    for i in 1..rows loop for j in 1..6 loop
      if not exists(select 1 from public.air_bookings where flight_id=fn.id and seat=i::text||substr(letters,j,1) and status in ('booked','checked_in','boarded')) then nseat:=i::text||substr(letters,j,1); exit; end if;
    end loop; exit when nseat is not null; end loop;
  end if;
  if nseat is null then raise exception 'The new flight is full.'; end if;
  fee:=ceil(b.price*.10)::bigint; np:=ceil(fn.price*public._air_mult(b.class))::bigint; diff:=greatest(0,np-b.price);
  select balance into bal from public.players where id=me for update;
  if bal<fee+diff then raise exception 'Not enough money: the change costs N% (fee + fare difference).', fee+diff; end if;
  update public.players set balance=balance-(fee+diff) where id=me;
  perform public._treasury_add(fee+diff);
  update public.air_bookings set flight_id=fn.id,seat=nseat,price=greatest(b.price,np),updated_at=now() where id=b.id;
  return json_build_object('ok',true,'cost',fee+diff,'seat',nseat,'message','Moved to '||fn.flight_no||', seat '||nseat||'. Change cost N'||(fee+diff)||'.');
end $$;

-- ---------------------------------------------------------------- check-in, boarding
create or replace function public.air_check_in(_booking uuid,_bags int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b public.air_bookings; f public.air_flights; fee bigint:=0; bal bigint; i int; wanted int; pcode text; kg int;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-airport','Airport terminal');
  perform public._rp_cd(me,'aircheckin',3);
  if _bags is null or _bags<0 or _bags>3 then raise exception 'You may check 0 to 3 bags.'; end if;
  select * into b from public.air_bookings where id=_booking and player_id=me for update;
  if not found then raise exception 'Booking not found.'; end if;
  if b.status<>'booked' then raise exception 'This booking is already checked in or closed.'; end if;
  select * into f from public.air_flights where id=b.flight_id;
  if f.status not in ('scheduled','check_in','delayed') then raise exception 'Check-in is closed for this flight.'; end if;
  if f.depart_at>now()+interval '3 hours' then raise exception 'Check-in opens 3 hours before departure.'; end if;
  perform public._rp_prof(me);                                                     -- immigration: a national ID on file
  select coalesce(wanted_level,0) into wanted from public.players where id=me;
  if wanted>0 then raise exception 'Security stopped you: you are wanted by the police.'; end if;
  fee:=greatest(0,_bags-1)*5000;
  if fee>0 then
    select balance into bal from public.players where id=me for update;
    if bal<fee then raise exception 'Not enough money for the extra bag fee (N%).', fee; end if;
    update public.players set balance=balance-fee where id=me; perform public._treasury_add(fee);
  end if;
  insert into public.air_checkins(booking_id,player_id,bags,fee) values(b.id,me,_bags,fee);
  for i in 1..coalesce(_bags,0) loop
    kg:=12+floor(random()*11)::int;
    insert into public.air_luggage(booking_id,tag,weight_kg) values(b.id,'BAG'||upper(substr(md5(random()::text||clock_timestamp()::text||i::text),1,8)),kg);
  end loop;
  pcode:='BP'||upper(substr(md5(random()::text||clock_timestamp()::text),1,8));
  insert into public.air_boarding_passes(booking_id,code,gate,seat) values(b.id,pcode,f.gate,b.seat);
  update public.air_bookings set status='checked_in',updated_at=now() where id=b.id;
  return json_build_object('ok',true,'pass',pcode,'gate',f.gate,'fee',fee,'message','Checked in. Gate '||f.gate||', seat '||b.seat||'.');
end $$;

create or replace function public.air_board_flight(_booking uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b public.air_bookings; f public.air_flights;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-airport','Airport terminal');
  select * into b from public.air_bookings where id=_booking and player_id=me for update;
  if not found then raise exception 'Booking not found.'; end if;
  if b.status<>'checked_in' then raise exception 'Check in first.'; end if;
  select * into f from public.air_flights where id=b.flight_id;
  if f.status<>'boarding' then raise exception 'Boarding has not opened for this flight.'; end if;
  update public.air_bookings set status='boarded',updated_at=now() where id=b.id;
  update public.air_luggage set status='loaded' where booking_id=b.id and status='checked';
  return json_build_object('ok',true,'message','Boarded '||f.flight_no||'. Enjoy your flight.');
end $$;

-- ---------------------------------------------------------------- operations (managers / ATC / admins)
create or replace function public.air_admin_destination(_code text,_city text,_country text,_price bigint,_minutes int,_enabled boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._is_admin_pid(me) or public._role_of(me,'air_manager')>=2) then raise exception 'Airport management only.'; end if;
  if upper(_code) !~ '^[A-Z]{3}$' or length(btrim(coalesce(_city,'')))<2 then raise exception 'Give a 3-letter code and a city.'; end if;
  insert into public.air_destinations(code,city,country,base_price,duration_min,enabled) values(upper(_code),left(btrim(_city),40),left(btrim(coalesce(_country,'Nigeria')),40),greatest(0,_price),greatest(1,least(600,_minutes)),_enabled)
  on conflict(code) do update set city=excluded.city,country=excluded.country,base_price=excluded.base_price,duration_min=excluded.duration_min,enabled=excluded.enabled;
  perform public._air_audit(me,'destination',upper(_code)||' enabled='||_enabled);
  return json_build_object('ok',true,'message','Destination '||upper(_code)||case when _enabled then ' is open.' else ' saved (closed).' end);
end $$;

create or replace function public.air_admin_flight(_dest text,_depart_in_min int,_gate text,_price bigint,_capacity int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); d public.air_destinations; fno text; n int:=0;
begin
  if not (public._is_admin_pid(me) or public._role_of(me,'air_manager')>=1) then raise exception 'Airport management only.'; end if;
  select * into d from public.air_destinations where code=upper(_dest) and enabled;
  if not found then raise exception 'Open that destination first.'; end if;
  if _depart_in_min<5 or _depart_in_min>4320 then raise exception 'Departure must be 5 minutes to 3 days from now.'; end if;
  loop
    fno:='OA'||(100+floor(random()*900))::int; n:=n+1;
    exit when not exists(select 1 from public.air_flights where flight_no=fno) or n>20;
  end loop;
  insert into public.air_flights(flight_no,dest_code,depart_at,gate,price,capacity,created_by)
  values(fno,d.code,now()+make_interval(mins=>_depart_in_min),upper(left(coalesce(nullif(btrim(_gate),''),'A1'),4)),coalesce(_price,d.base_price),greatest(6,least(300,coalesce(_capacity,60))),me);
  perform public._air_audit(me,'flight',fno||' to '||d.code);
  return json_build_object('ok',true,'message','Flight '||fno||' to '||d.city||' scheduled.');
end $$;

create or replace function public.air_flight_status(_flight uuid,_status text,_delay int,_gate text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); f public.air_flights; b record; n int:=0;
begin
  if not public._air_mgr(me,1) then raise exception 'Airport management or air traffic control only.'; end if;
  if _status not in ('scheduled','check_in','boarding','departed','delayed','cancelled','arrived') then raise exception 'Unknown status.'; end if;
  select * into f from public.air_flights where id=_flight for update;
  if not found then raise exception 'Flight not found.'; end if;
  if f.status in ('cancelled','arrived') then raise exception 'This flight is closed.'; end if;
  update public.air_flights set status=_status,delay_min=case when _status='delayed' then greatest(0,least(600,coalesce(_delay,15))) else delay_min end,
    gate=coalesce(nullif(upper(left(btrim(coalesce(_gate,'')),4)),''),gate) where id=f.id;
  if _status='cancelled' then
    for b in select * from public.air_bookings where flight_id=f.id and status in ('booked','checked_in') for update loop
      update public.players set balance=balance+b.price where id=b.player_id;
      update public.gov_treasury set balance=balance-least(balance,b.price) where id=1;
      update public.air_bookings set status='refunded',updated_at=now() where id=b.id;
      update public.air_luggage set status='cancelled' where booking_id=b.id;
      delete from public.air_boarding_passes where booking_id=b.id;
      n:=n+1;
    end loop;
  elsif _status='arrived' then
    update public.air_bookings set status='flown',updated_at=now() where flight_id=f.id and status='boarded';
    update public.air_luggage set status='claimed' where booking_id in (select id from public.air_bookings where flight_id=f.id and status='flown') and status='loaded';
  end if;
  perform public._air_audit(me,'flight_status',f.flight_no||' -> '||_status);
  return json_build_object('ok',true,'message','Flight '||f.flight_no||' is now '||_status||case when n>0 then '. '||n||' passengers refunded.' else '.' end);
end $$;

create or replace function public.air_admin_appoint(_target uuid,_role text,_rank int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); d record;
begin
  if not (public._is_admin_pid(me) or public._role_of(me,'air_manager')>=3) then raise exception 'General Manager or admin only.'; end if;
  select * into d from public.rp_role_defs where role=_role and rank_level=_rank and role like 'air\_%';
  if not found then raise exception 'Unknown airport role or rank.'; end if;
  if _target=me and not public._is_admin_pid(me) then raise exception 'You cannot change your own rank.'; end if;
  insert into public.rp_roles(player_id,role,rank_level,points) values(_target,_role,_rank,coalesce(d.min_points,0))
  on conflict(player_id) do update set role=excluded.role,rank_level=excluded.rank_level,points=greatest(public.rp_roles.points,excluded.points);
  perform public._air_audit(me,'appoint',_target::text||' '||_role||' '||_rank);
  return json_build_object('ok',true,'message','Appointed '||d.title||'.');
end $$;

-- ---------------------------------------------------------------- careers: shifts and missions
create or replace function public.air_shift_start() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r record;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-airport','Airport terminal');
  select * into r from public.rp_roles where player_id=me and role like 'air\_%';
  if not found then raise exception 'You do not work at the airport. Apply for a career first.'; end if;
  perform public._rp_cd(me,'airshift',60);
  insert into public.air_shifts(player_id,role) values(me,r.role);
  return json_build_object('ok',true,'message','Shift started. Complete missions, then end your shift to be paid.');
exception when unique_violation then raise exception 'You are already on shift.';
end $$;

create or replace function public.air_shift_end() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.air_shifts; r record; mins int; v_xp int; v_pay bigint;
begin
  select * into s from public.air_shifts where player_id=me and ended_at is null for update;
  if not found then raise exception 'You are not on shift.'; end if;
  mins:=least(60,floor(extract(epoch from now()-s.started_at)/60)::int);
  if mins<3 then raise exception 'A shift must run at least 3 minutes.'; end if;
  select * into r from public.rp_roles where player_id=me;
  v_xp:=least(20,mins/2); v_pay:=mins*150*(1+coalesce(r.rank_level,0));
  update public.air_shifts set ended_at=now(),minutes=mins,xp=v_xp,pay=v_pay where id=s.id;
  update public.players set balance=balance+v_pay where id=me;
  update public.gov_treasury set balance=balance-least(balance,v_pay) where id=1;
  perform public._rp_points(me,v_xp);
  return json_build_object('ok',true,'pay',v_pay,'xp',v_xp,'message','Shift complete: N'||v_pay||' and '||v_xp||' XP.');
end $$;

create or replace function public.air_mission_claim(_code text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.air_shifts; m public.air_missions;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-airport','Airport terminal');
  select * into s from public.air_shifts where player_id=me and ended_at is null;
  if not found then raise exception 'Start a shift first.'; end if;
  select * into m from public.air_missions where code=_code and role=s.role;
  if not found then raise exception 'That mission is not part of your job.'; end if;
  if now()<s.started_at+make_interval(mins=>m.min_minutes) then raise exception 'Keep working: this mission needs % minutes on shift.', m.min_minutes; end if;
  insert into public.air_mission_log(player_id,shift_id,mission_code,reward,xp) values(me,s.id,m.code,m.reward,m.xp);
  update public.players set balance=balance+m.reward where id=me;
  update public.gov_treasury set balance=balance-least(balance,m.reward) where id=1;
  perform public._rp_points(me,m.xp);
  return json_build_object('ok',true,'message','Mission complete: N'||m.reward||' and '||m.xp||' XP.');
exception when unique_violation then raise exception 'You already completed that mission this shift.';
end $$;

-- ---------------------------------------------------------------- shops and restaurants
create or replace function public.air_shop_buy(_code text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); it public.air_shop_items; bal bigint; n int;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-airport','Airport terminal');
  perform public._rp_cd(me,'airshop',2);
  select * into it from public.air_shop_items where code=_code;
  if not found then raise exception 'That item is not sold here.'; end if;
  select balance into bal from public.players where id=me for update;
  if bal<it.price then raise exception 'Not enough money.'; end if;
  update public.players set balance=balance-it.price where id=me;
  perform public._treasury_add(it.price);
  if it.kind in ('food','drink') then
    update public.players set hunger=least(100,hunger+it.hunger) where id=me;
    return json_build_object('ok',true,'message','You had '||it.name||'.');
  end if;
  update public.inventory set quantity=quantity+1,updated_at=now() where player_id=me and item_id=it.item_id;
  get diagnostics n=row_count;
  if n=0 then insert into public.inventory(player_id,item_id,quantity) values(me,it.item_id,1); end if;
  return json_build_object('ok',true,'message','Bought '||it.name||'. It is in your inventory.');
end $$;

revoke all on function public._air_mgr(uuid,int), public._air_mult(text), public._air_audit(uuid,text,text) from anon, authenticated, public;
do $$ declare f text; begin
  foreach f in array array['air_overview()','air_book(uuid,text,text)','air_cancel(uuid)','air_reschedule(uuid,uuid)','air_check_in(uuid,int)','air_board_flight(uuid)',
    'air_admin_destination(text,text,text,bigint,int,boolean)','air_admin_flight(text,int,text,bigint,int)','air_flight_status(uuid,text,int,text)','air_admin_appoint(uuid,text,int)',
    'air_shift_start()','air_shift_end()','air_mission_claim(text)','air_shop_buy(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop; end $$;
