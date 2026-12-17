-- Life services: hired staff (driver, pilot, house help), household billing (manual or automatic), adopted children who grow up and go to school.
create table if not exists public.staff_catalog (
  id text primary key, role text not null check (role in ('driver','pilot','housekeeper')), name text not null,
  gender text not null default 'male', daily_wage bigint not null, skill int not null default 50, bio text not null default '', enabled boolean not null default true
);
create table if not exists public.player_staff (
  id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
  staff_id text not null references public.staff_catalog(id), hired_on date not null default ((now() at time zone 'Africa/Lagos')::date),
  paid_through date not null default ((now() at time zone 'Africa/Lagos')::date), status text not null default 'active',
  unique (player_id, staff_id)
);
create table if not exists public.player_household (
  player_id uuid primary key references public.players(id) on delete cascade, auto_pay boolean not null default true, last_help timestamptz
);
create table if not exists public.child_catalog (
  id text primary key, name text not null, gender text not null, start_age int not null, bio text not null default ''
);
create table if not exists public.player_children (
  id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
  catalog_id text not null references public.child_catalog(id), name text not null, gender text not null, start_age int not null,
  adopted_at timestamptz not null default now(), satiety numeric not null default 80, mood numeric not null default 80, grade numeric not null default 50,
  school boolean not null default false, tuition_through date, last_school_day date, status text not null default 'active' check (status in ('active','taken_into_care','graduated')),
  last_tick timestamptz not null default now(), fed_at timestamptz, played_at timestamptz, studied_at timestamptz, neglect_since timestamptz,
  unique (player_id, catalog_id)
);
alter table public.staff_catalog enable row level security;
alter table public.player_staff enable row level security;
alter table public.player_household enable row level security;
alter table public.child_catalog enable row level security;
alter table public.player_children enable row level security;

insert into public.staff_catalog(id,role,name,gender,daily_wage,skill,bio) values
 ('drv_musa','driver','Musa Danjuma','male',6000,60,'Steady hands, knows every shortcut.'),
 ('drv_bayo','driver','Bayo Adeleke','male',9000,75,'Smooth, punctual, never plays loud music.'),
 ('drv_kelechi','driver','Kelechi Okoro','male',14000,90,'Ex-chauffeur to a senator. Spotless.'),
 ('plt_adeyemi','pilot','Capt. Adeyemi','male',25000,80,'Twelve years flying VIPs across the coast.'),
 ('plt_okon','pilot','Capt. Okon','male',40000,95,'Calm in any weather. Hard to impress.'),
 ('hk_ngozi','housekeeper','Mama Ngozi','female',5000,60,'Cooks great jollof and keeps the house in order.'),
 ('hk_blessing','housekeeper','Blessing','female',7000,75,'Fast, tidy, always cheerful.'),
 ('hk_hadiza','housekeeper','Auntie Hadiza','female',10000,90,'Runs a household like a general.')
on conflict (id) do nothing;
insert into public.child_catalog(id,name,gender,start_age,bio) values
 ('ch_chidera','Chidera','female',3,'Curious and loud, loves music.'),
 ('ch_tunde','Tunde','male',5,'Always building things from scraps.'),
 ('ch_amara','Amara','female',7,'Quiet reader who asks big questions.'),
 ('ch_emeka','Emeka','male',9,'Football mad, hates vegetables.'),
 ('ch_zainab','Zainab','female',4,'Shy at first, then very funny.'),
 ('ch_ifeanyi','Ifeanyi','male',2,'A little bundle of energy.'),
 ('ch_funke','Funke','female',11,'Sharp with numbers, wants to be a doctor.'),
 ('ch_hauwa','Hauwa','female',8,'Kind to everyone, collects bottle caps.')
on conflict (id) do nothing;
insert into public.achievements(id,title,description,reward_cash,reward_title)
select 'proud_parent','Proud Parent','Raised a child all the way to adulthood.',0,'Proud Parent'
where not exists (select 1 from public.achievements where id='proud_parent');

create or replace function public._lagos_today() returns date language sql stable set search_path='' as $$ select (now() at time zone 'Africa/Lagos')::date $$;

-- One tick pays what is owed (automatically if the player chose that, or when forced from the "pay now" button), ages the children and runs school.
create or replace function public._household_tick(me uuid, force boolean default false) returns void
language plpgsql security definer set search_path='' as $$
declare today date := public._lagos_today(); ap boolean; r record; days int; pay int; bal bigint; hk boolean; hrs numeric; f numeric; age int; attended int; tdays int;
 tuition constant bigint := 3000;
begin
  insert into public.player_household(player_id) values(me) on conflict do nothing;
  select auto_pay into ap from public.player_household where player_id=me;
  for r in select ps.id, ps.paid_through, c.daily_wage from public.player_staff ps join public.staff_catalog c on c.id=ps.staff_id where ps.player_id=me and ps.status='active' loop
    days := greatest(0, today - r.paid_through);
    if days>0 and (ap or force) then
      select balance into bal from public.players where id=me;
      pay := least(days::bigint, bal / r.daily_wage)::int;
      if pay>0 then
        update public.players set balance=balance-pay*r.daily_wage where id=me;
        update public.player_staff set paid_through=paid_through+pay where id=r.id;
        days := days-pay;
      end if;
    end if;
    if days>3 then update public.player_staff set status='quit' where id=r.id; end if;
  end loop;
  hk := exists(select 1 from public.player_staff ps join public.staff_catalog c on c.id=ps.staff_id where ps.player_id=me and ps.status='active' and c.role='housekeeper');
  f := case when hk then .5 else 1 end;
  for r in select * from public.player_children where player_id=me and status='active' loop
    hrs := least(72, extract(epoch from now()-r.last_tick)/3600);
    -- tuition
    if r.school then
      tdays := greatest(0, today - coalesce(r.tuition_through, today));
      if tdays>0 and (ap or force) then
        select balance into bal from public.players where id=me;
        pay := least(tdays::bigint, bal / tuition)::int;
        if pay>0 then
          update public.players set balance=balance-pay*tuition where id=me;
          update public.player_children set tuition_through=coalesce(tuition_through,today)+pay where id=r.id;
          r.tuition_through := coalesce(r.tuition_through,today)+pay; tdays := tdays-pay;
        end if;
      end if;
      if tdays>3 then r.school := false; end if;
      if r.school and tdays=0 then
        select count(*) into attended from generate_series(coalesce(r.last_school_day, today-1)+1, today-1, interval '1 day') d where extract(isodow from d)<6;
        if attended>0 then r.grade := least(100, r.grade + least(attended,7)*1.2); r.mood := least(100, r.mood + 2); end if;
        r.last_school_day := today;
      end if;
    end if;
    r.satiety := greatest(0, r.satiety - hrs*2.5*f);
    r.mood := greatest(0, r.mood - hrs*1.2*f);
    if r.satiety<10 and r.mood<10 then
      if r.neglect_since is null then r.neglect_since := now();
      elsif now()-r.neglect_since > interval '72 hours' then r.status := 'taken_into_care'; end if;
    else r.neglect_since := null; end if;
    age := r.start_age + floor(extract(epoch from now()-r.adopted_at)/86400)::int;
    if r.status='active' and age>=18 then
      r.status := 'graduated';
      perform public._rp_credit(me, 50000 + case when r.grade>=70 then 100000 else 0 end);
      insert into public.player_achievements(player_id,key) select me,'proud_parent' where not exists(select 1 from public.player_achievements where player_id=me and key='proud_parent');
      update public.players set title='Proud Parent' where id=me and (title is null or title='');
    end if;
    update public.player_children set satiety=r.satiety, mood=r.mood, grade=r.grade, school=r.school, last_school_day=r.last_school_day,
      status=r.status, neglect_since=r.neglect_since, last_tick=now() where id=r.id;
  end loop;
end $$;

create or replace function public._child_json(c public.player_children) returns json
language sql stable security definer set search_path='' as $$
  select json_build_object('id',c.id,'name',c.name,'gender',c.gender,'status',c.status,
    'age', c.start_age + floor(extract(epoch from now()-c.adopted_at)/86400)::int,
    'stage', case when c.start_age + floor(extract(epoch from now()-c.adopted_at)/86400) < 4 then 'baby' when c.start_age + floor(extract(epoch from now()-c.adopted_at)/86400) < 13 then 'child' else 'teen' end,
    'satiety',round(c.satiety),'mood',round(c.mood),'grade',round(c.grade),'school',c.school,
    'at_school', c.school and extract(isodow from (now() at time zone 'Africa/Lagos'))<6 and extract(hour from (now() at time zone 'Africa/Lagos')) between 8 and 14,
    'neglect_hours', case when c.neglect_since is null then 0 else round(extract(epoch from now()-c.neglect_since)/3600) end,
    'fed_in', greatest(0, round(extract(epoch from (coalesce(c.fed_at,'-infinity') + interval '2 hours') - now())/60)),
    'play_in', greatest(0, round(extract(epoch from (coalesce(c.played_at,'-infinity') + interval '1 hour') - now())/60)),
    'study_in', greatest(0, round(extract(epoch from (coalesce(c.studied_at,'-infinity') + interval '3 hours') - now())/60))) $$;

create or replace function public.staff_state() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); today date := public._lagos_today(); ap boolean; owed bigint;
begin
  perform public._household_tick(me);
  select auto_pay into ap from public.player_household where player_id=me;
  select coalesce(sum(greatest(0, today-ps.paid_through)*c.daily_wage),0) into owed from public.player_staff ps join public.staff_catalog c on c.id=ps.staff_id where ps.player_id=me and ps.status='active';
  owed := owed + coalesce((select sum(greatest(0, today-coalesce(tuition_through,today))*3000) from public.player_children where player_id=me and status='active' and school),0);
  return json_build_object('auto_pay',ap,'owed',owed,'balance',(select balance from public.players where id=me),
    'catalog',(select coalesce(json_agg(json_build_object('id',c.id,'role',c.role,'name',c.name,'gender',c.gender,'wage',c.daily_wage,'skill',c.skill,'bio',c.bio) order by c.role,c.daily_wage),'[]'::json) from public.staff_catalog c where c.enabled),
    'mine',(select coalesce(json_agg(json_build_object('id',ps.id,'staff_id',ps.staff_id,'status',ps.status,'owed_days',greatest(0,today-ps.paid_through)) ),'[]'::json) from public.player_staff ps where ps.player_id=me and ps.status in ('active','quit')));
end $$;

create or replace function public.staff_hire(_staff text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); c public.staff_catalog; bal bigint;
begin
  perform public._rp_free(me);
  select * into c from public.staff_catalog where id=_staff and enabled;
  if c.id is null then raise exception 'That person is not available.'; end if;
  if exists(select 1 from public.player_staff ps join public.staff_catalog x on x.id=ps.staff_id where ps.player_id=me and ps.status='active' and x.role=c.role) then raise exception 'You already have a %. Let them go first.', c.role; end if;
  select balance into bal from public.players where id=me;
  if bal < c.daily_wage then raise exception 'You need ₦% for the first day.', c.daily_wage; end if;
  update public.players set balance=balance-c.daily_wage where id=me;
  insert into public.player_staff(player_id,staff_id) values(me,c.id)
    on conflict (player_id,staff_id) do update set status='active', hired_on=public._lagos_today(), paid_through=public._lagos_today();
  insert into public.player_household(player_id) values(me) on conflict do nothing;
  return json_build_object('message',c.name||' is now your '||c.role||'. First day paid.');
end $$;

create or replace function public.staff_fire(_staff text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  delete from public.player_staff where player_id=me and staff_id=_staff;
  return json_build_object('message','Contract ended.');
end $$;

create or replace function public.household_pay() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); b0 bigint; b1 bigint;
begin
  select balance into b0 from public.players where id=me;
  perform public._household_tick(me, true);
  select balance into b1 from public.players where id=me;
  return json_build_object('paid',b0-b1,'message',case when b0=b1 then 'Nothing to pay right now.' else 'Paid ₦'||(b0-b1)||' for staff and school.' end);
end $$;

create or replace function public.household_set_autopay(_on boolean) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  insert into public.player_household(player_id,auto_pay) values(me,_on) on conflict (player_id) do update set auto_pay=_on;
  return json_build_object('auto_pay',_on);
end $$;

create or replace function public._has_staff(me uuid, _role text) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.player_staff ps join public.staff_catalog c on c.id=ps.staff_id where ps.player_id=me and ps.status='active' and c.role=_role) $$;

create or replace function public.staff_chauffeur_travel(_location_id uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); p public.players; loc public.locations;
begin
  perform public._rp_free(me); perform public._household_tick(me);
  if not public._has_staff(me,'driver') then raise exception 'Hire a driver first (Hire app).'; end if;
  select * into p from public.players where id=me for update;
  select * into loc from public.locations where id=_location_id and enabled=true;
  if loc.id is null then raise exception 'Location not found'; end if;
  if _location_id=p.location_id then return json_build_object('message','You are already here.'); end if;
  if coalesce(loc.city_id,'oasis') <> coalesce((select city_id from public.locations where id=p.location_id),'oasis') then raise exception 'Your driver only works inside this city.'; end if;
  update public.players set location_id=_location_id, updated_at=now() where id=me;
  return json_build_object('message','Your driver took you to '||loc.name||'.');
end $$;

create or replace function public.staff_pilot_flight(_location_id uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); p public.players; loc public.locations; fare constant bigint := 15000;
begin
  perform public._rp_free(me); perform public._household_tick(me);
  if not public._has_staff(me,'pilot') then raise exception 'Hire a pilot first (Hire app).'; end if;
  select * into p from public.players where id=me for update;
  select * into loc from public.locations where id=_location_id and enabled=true;
  if loc.id is null then raise exception 'Location not found'; end if;
  if _location_id=p.location_id then return json_build_object('message','You are already here.'); end if;
  if coalesce(loc.city_id,'oasis') <> coalesce((select city_id from public.locations where id=p.location_id),'oasis') then raise exception 'Your pilot flies inside this city for now.'; end if;
  if p.balance<fare then raise exception 'A helicopter flight costs ₦15,000 (fuel and landing fees).'; end if;
  update public.players set balance=balance-fare, location_id=_location_id, updated_at=now() where id=me;
  return json_build_object('message','Your pilot landed you at '||loc.name||'.','cost',fare);
end $$;

create or replace function public.staff_housekeeper_help() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); lh timestamptz;
begin
  perform public._rp_free(me); perform public._household_tick(me);
  if not public._has_staff(me,'housekeeper') then raise exception 'Hire house help first (Hire app).'; end if;
  select last_help into lh from public.player_household where player_id=me;
  if lh is not null and now()-lh < interval '20 minutes' then raise exception 'Your house help just helped. Try again in a few minutes.'; end if;
  update public.lagos_hustle_state set hunger=least(100,hunger+25), hygiene=least(100,hygiene+25), energy=least(100,energy+15), updated_at=now() where player_id=me;
  update public.player_household set last_help=now() where player_id=me;
  return json_build_object('message','Your house help cooked, cleaned and tidied up.');
end $$;

create or replace function public.children_state() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._household_tick(me);
  return json_build_object('balance',(select balance from public.players where id=me),
    'has_home',exists(select 1 from public.player_homes where player_id=me),
    'children',(select coalesce(json_agg(public._child_json(c) order by c.adopted_at),'[]'::json) from public.player_children c where c.player_id=me and c.status<>'taken_into_care'),
    'catalog',(select coalesce(json_agg(json_build_object('id',x.id,'name',x.name,'gender',x.gender,'age',x.start_age,'bio',x.bio) order by x.start_age),'[]'::json) from public.child_catalog x where not exists(select 1 from public.player_children c where c.player_id=me and c.catalog_id=x.id)),
    'fee',150000,'tuition',3000);
end $$;

create or replace function public.child_adopt(_cat text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); x public.child_catalog; fee constant bigint := 150000; bal bigint;
begin
  perform public._rp_free(me);
  select * into x from public.child_catalog where id=_cat;
  if x.id is null then raise exception 'Child not found.'; end if;
  if not exists(select 1 from public.player_homes where player_id=me) then raise exception 'You need a home before you can adopt.'; end if;
  if (select count(*) from public.player_children where player_id=me and status='active')>=3 then raise exception 'Three children at a time is the limit.'; end if;
  if exists(select 1 from public.player_children where player_id=me and catalog_id=_cat) then raise exception 'You already adopted this child.'; end if;
  select balance into bal from public.players where id=me;
  if bal<fee then raise exception 'The adoption fee is ₦150,000.'; end if;
  update public.players set balance=balance-fee where id=me;
  insert into public.player_children(player_id,catalog_id,name,gender,start_age) values(me,x.id,x.name,x.gender,x.start_age);
  return json_build_object('message','Welcome home, '||x.name||'!');
end $$;

create or replace function public.child_care(_id uuid, _action text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); c public.player_children; age int; bal bigint;
begin
  perform public._rp_free(me); perform public._household_tick(me);
  select * into c from public.player_children where id=_id and player_id=me and status='active' for update;
  if c.id is null then raise exception 'Child not found.'; end if;
  age := c.start_age + floor(extract(epoch from now()-c.adopted_at)/86400)::int;
  if _action='feed' then
    if c.fed_at is not null and now()-c.fed_at < interval '2 hours' then raise exception '% is not hungry yet.', c.name; end if;
    select balance into bal from public.players where id=me; if bal<500 then raise exception 'Food costs ₦500.'; end if;
    update public.players set balance=balance-500 where id=me;
    update public.player_children set satiety=least(100,satiety+45), mood=least(100,mood+5), fed_at=now() where id=c.id;
    return json_build_object('message',c.name||' had a good meal.');
  elsif _action='play' then
    if c.played_at is not null and now()-c.played_at < interval '1 hour' then raise exception '% needs a break from playing.', c.name; end if;
    update public.player_children set mood=least(100,mood+28), played_at=now() where id=c.id;
    return json_build_object('message','You played with '||c.name||'.');
  elsif _action='study' then
    if age<4 then raise exception '% is too young for lessons.', c.name; end if;
    if c.studied_at is not null and now()-c.studied_at < interval '3 hours' then raise exception '% has studied enough for now.', c.name; end if;
    update public.player_children set grade=least(100,grade+3), mood=least(100,mood+3), studied_at=now() where id=c.id;
    return json_build_object('message','Homework done with '||c.name||'.');
  end if;
  raise exception 'Unknown care action.';
end $$;

create or replace function public.child_school(_id uuid, _on boolean) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); c public.player_children; age int; bal bigint; today date := public._lagos_today();
begin
  perform public._rp_free(me); perform public._household_tick(me);
  select * into c from public.player_children where id=_id and player_id=me and status='active' for update;
  if c.id is null then raise exception 'Child not found.'; end if;
  age := c.start_age + floor(extract(epoch from now()-c.adopted_at)/86400)::int;
  if _on then
    if age<4 then raise exception '% is too young for school (from age 4).', c.name; end if;
    if c.school then return json_build_object('message',c.name||' is already in school.'); end if;
    select balance into bal from public.players where id=me; if bal<3000 then raise exception 'School fees are ₦3,000 a day.'; end if;
    update public.players set balance=balance-3000 where id=me;
    update public.player_children set school=true, tuition_through=today, last_school_day=today where id=c.id;
    return json_build_object('message',c.name||' started school. First day paid.');
  end if;
  update public.player_children set school=false where id=c.id;
  return json_build_object('message',c.name||' left school.');
end $$;

create or replace function public.household_view() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._household_tick(me);
  return json_build_object(
    'children',(select coalesce(json_agg(public._child_json(c)),'[]'::json) from public.player_children c where c.player_id=me and c.status='active'),
    'help',(select json_build_object('name',x.name,'gender',x.gender) from public.player_staff ps join public.staff_catalog x on x.id=ps.staff_id where ps.player_id=me and ps.status='active' and x.role='housekeeper' limit 1));
end $$;

do $$ declare f text; begin
  foreach f in array array['_household_tick(uuid,boolean)','_child_json(public.player_children)','_has_staff(uuid,text)','_lagos_today()'] loop
    execute 'revoke all on function public.'||f||' from public, anon, authenticated';
  end loop;
  foreach f in array array['staff_state()','staff_hire(text)','staff_fire(text)','household_pay()','household_set_autopay(boolean)','staff_chauffeur_travel(uuid)','staff_pilot_flight(uuid)','staff_housekeeper_help()','children_state()','child_adopt(text)','child_care(uuid,text)','child_school(uuid,boolean)','household_view()'] loop
    execute 'revoke all on function public.'||f||' from public, anon';
    execute 'grant execute on function public.'||f||' to authenticated';
  end loop;
end $$;
