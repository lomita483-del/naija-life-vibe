-- Home power: a city grid with rare outages, prepaid units, generators (fuel) and inverters (battery + solar).
-- The outage schedule is a pure function of time, so the client computes the same answer without asking the server.

-- Grid: every 3-hour block has ~20% chance of one outage of 20-59 minutes. Keep in step with src/lib/power.ts (gridOn).
create or replace function public._grid_on(_t timestamptz default now()) returns boolean
language sql immutable set search_path='' as $$
  with b as (select floor(extract(epoch from _t)/10800)::bigint blk, ((extract(epoch from _t)::bigint % 10800)/60) m),
       h as (select m, ((blk*7919+13)%101) hv from b)
  select not (hv%100 < 20 and m >= (hv*37)%120 and m < (hv*37)%120 + 20 + (hv*53)%40) from h $$;

create table if not exists public.player_power (
  player_id uuid primary key references public.players(id) on delete cascade,
  units numeric(10,2) not null default 5,
  last_tick timestamptz not null default now());
create table if not exists public.power_device (
  furniture_id uuid primary key references public.player_furniture(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  kind text not null check (kind in ('generator','inverter')),
  is_on boolean not null default false,
  fuel numeric(7,2) not null default 0,
  charge numeric(7,2) not null default 0);
alter table public.player_power enable row level security;
alter table public.power_device enable row level security;
revoke all on public.player_power, public.power_device from anon, authenticated;

-- Catalogue: a "Power" category.
insert into public.furniture_catalog(id,name,category,price,icon,shape,color,size_w,size_d,size_h,sort) values
 ('pw_gen_small','Petrol generator (small, 15 L tank)','Power',185000,'⛽','generator','#c0392b',.8,.6,.7,10),
 ('pw_gen_large','Silent generator (large, 40 L tank)','Power',460000,'⛽','generator','#2c6e49',1.1,.7,.9,11),
 ('pw_inverter','Inverter + battery (10 units)','Power',320000,'🔋','inverter','#34495e',.7,.4,.9,12),
 ('pw_solar_inverter','Solar inverter + battery (20 units)','Power',950000,'☀️','inverter','#d4a017',.8,.4,1.0,13)
on conflict (id) do nothing;

-- tank litres, burn litres/hour, battery units, solar units/hour (daytime)
create or replace function public._pw_spec(_item text) returns table(kind text, tank numeric, burn numeric, batt numeric, solar numeric)
language sql immutable set search_path='' as $$
  select v.kind,v.tank,v.burn,v.batt,v.solar from (values
   ('pw_gen_small','generator',15::numeric,1.6::numeric,0::numeric,0::numeric),
   ('pw_gen_large','generator',40,3.2,0,0),
   ('pw_inverter','inverter',0,0,10,0),
   ('pw_solar_inverter','inverter',0,0,20,4)) v(id,kind,tank,burn,batt,solar)
  where v.id=_item $$;

create or replace function public._pw_sync(_me uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  insert into public.player_power(player_id) values(_me) on conflict do nothing;
  insert into public.power_device(furniture_id,player_id,kind,fuel,charge)
  select f.id,_me,s.kind,case when s.kind='generator' then least(s.tank,5) else 0 end,case when s.kind='inverter' then s.batt*.3 else 0 end
  from public.player_furniture f cross join lateral public._pw_spec(f.item_id) s
  where f.player_id=_me on conflict do nothing;
end $$;

-- grid | inverter | generator | none
create or replace function public._pw_source(_me uuid) returns text
language sql stable security definer set search_path='' as $$
  select case
    when public._grid_on() and coalesce((select units from public.player_power where player_id=_me),0)>0 then 'grid'
    when exists(select 1 from public.power_device d join public.player_furniture f on f.id=d.furniture_id where d.player_id=_me and d.kind='inverter' and d.is_on and d.charge>.05 and not f.stored) then 'inverter'
    when exists(select 1 from public.power_device d join public.player_furniture f on f.id=d.furniture_id where d.player_id=_me and d.kind='generator' and d.is_on and d.fuel>.05 and not f.stored) then 'generator'
    else 'none' end $$;

create or replace function public._pw_json(_me uuid) returns json
language sql stable security definer set search_path='' as $$
  select json_build_object(
    'grid_on',public._grid_on(),
    'units',(select units from public.player_power where player_id=_me),
    'source',public._pw_source(_me),
    'unit_price',150,'fuel_price',1100,
    'balance',(select balance from public.players where id=_me),
    'devices',coalesce((select json_agg(json_build_object('id',d.furniture_id,'item',f.item_id,'name',c.name,'kind',d.kind,'on',d.is_on,
        'fuel',d.fuel,'tank',s.tank,'charge',d.charge,'batt',s.batt,'solar',s.solar,'stored',f.stored) order by c.sort)
      from public.power_device d join public.player_furniture f on f.id=d.furniture_id
      join public.furniture_catalog c on c.id=f.item_id cross join lateral public._pw_spec(f.item_id) s
      where d.player_id=_me),'[]'::json)) $$;

create or replace function public.power_status() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._pw_sync(me);
  return public._pw_json(me);
end $$;

-- Called about once a minute while the player is at home. _load = units/hour of everything switched on (capped).
create or replace function public.power_tick(_load numeric) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); pp public.player_power; mins numeric; dt numeric; ld numeric := least(greatest(coalesce(_load,0),0),8);
        src text; d record; hr int := extract(hour from (now() at time zone 'Africa/Lagos'))::int; pen boolean := false;
begin
  perform public._pw_sync(me);
  select * into pp from public.player_power where player_id=me for update;
  mins := least(5, greatest(0, extract(epoch from (now()-pp.last_tick))/60)); dt := mins/60;
  update public.player_power set last_tick=now() where player_id=me;
  if mins<=0 then return public._pw_json(me); end if;
  -- inverters charge from the grid and (solar models) from the sun while they are switched on
  for d in select pd.furniture_id, s.batt, s.solar from public.power_device pd join public.player_furniture f on f.id=pd.furniture_id
           cross join lateral public._pw_spec(f.item_id) s where pd.player_id=me and pd.kind='inverter' and pd.is_on and not f.stored loop
    update public.power_device set charge=least(d.batt, charge + (case when public._grid_on() and pp.units>0 then 3 else 0 end)*dt
        + (case when hr between 7 and 17 then d.solar else 0 end)*dt) where furniture_id=d.furniture_id;
  end loop;
  src := public._pw_source(me);
  if src='grid' then
    update public.player_power set units=greatest(0,units-ld*dt) where player_id=me;
  elsif src='inverter' then
    update public.power_device set charge=greatest(0,charge-ld*dt) where furniture_id=(
      select pd.furniture_id from public.power_device pd join public.player_furniture f on f.id=pd.furniture_id
      where pd.player_id=me and pd.kind='inverter' and pd.is_on and pd.charge>.05 and not f.stored order by pd.charge desc limit 1);
  elsif src='generator' then
    for d in select pd.furniture_id, s.burn from public.power_device pd join public.player_furniture f on f.id=pd.furniture_id
             cross join lateral public._pw_spec(f.item_id) s where pd.player_id=me and pd.kind='generator' and pd.is_on and pd.fuel>.05 and not f.stored limit 1 loop
      update public.power_device set fuel=greatest(0,fuel-d.burn*dt) where furniture_id=d.furniture_id;
    end loop;
  end if;
  -- a generator that has run dry switches itself off
  update public.power_device set is_on=false where player_id=me and kind='generator' and is_on and fuel<=.05;
  if src='none' and exists(select 1 from public.player_homes where player_id=me) then
    pen := true;
    update public.lagos_hustle_state set fun=greatest(0,fun-1.5*mins), energy=greatest(0,energy-.4*mins), health=greatest(1,health-.1*mins), updated_at=now() where player_id=me;
  end if;
  return public._pw_json(me);
end $$;

create or replace function public.power_buy_units(_naira bigint) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); bal bigint; u numeric;
begin
  perform public._rp_free(me); perform public._pw_sync(me);
  if _naira<1000 or _naira>500000 then raise exception 'Buy between ₦1,000 and ₦500,000 of units.'; end if;
  select balance into bal from public.players where id=me for update;
  if bal<_naira then raise exception 'Not enough cash for ₦%.', _naira; end if;
  u := round(_naira/150.0,2);
  update public.players set balance=balance-_naira where id=me;
  update public.player_power set units=units+u where player_id=me;
  return json_build_object('message','Meter topped up: +'||u||' units for ₦'||_naira||'.');
end $$;

create or replace function public.power_device_toggle(_fid uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); d public.power_device; st boolean;
begin
  perform public._pw_sync(me);
  select * into d from public.power_device where furniture_id=_fid and player_id=me for update;
  if not found then raise exception 'That is not your power equipment.'; end if;
  select stored into st from public.player_furniture where id=_fid;
  if st then raise exception 'Place it in your home first.'; end if;
  if not d.is_on then
    if d.kind='generator' and d.fuel<=.05 then raise exception 'The generator is out of fuel. Buy fuel first.'; end if;
    if d.kind='inverter' and d.charge<=.05 and not public._grid_on() and extract(hour from (now() at time zone 'Africa/Lagos'))::int not between 7 and 17 then
      raise exception 'The battery is flat. It needs grid power or sunshine to charge.'; end if;
  end if;
  update public.power_device set is_on=not d.is_on where furniture_id=_fid;
  return json_build_object('on',not d.is_on,'message',case when d.is_on then 'Switched off.' else 'Switched on.' end);
end $$;

create or replace function public.power_fuel_buy(_fid uuid, _liters numeric) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); d public.power_device; tank numeric; cost bigint; bal bigint; l numeric := round(coalesce(_liters,0),1);
begin
  perform public._rp_free(me); perform public._pw_sync(me);
  select * into d from public.power_device where furniture_id=_fid and player_id=me and kind='generator' for update;
  if not found then raise exception 'That is not your generator.'; end if;
  select s.tank into tank from public.player_furniture f cross join lateral public._pw_spec(f.item_id) s where f.id=_fid;
  if l<=0 then raise exception 'Choose how many litres to buy.'; end if;
  if d.fuel>=tank-.05 then raise exception 'The tank is already full.'; end if;
  l := least(l, tank-d.fuel); cost := ceil(l*1100)::bigint;
  select balance into bal from public.players where id=me for update;
  if bal<cost then raise exception 'Not enough cash: % L costs ₦%.', l, cost; end if;
  update public.players set balance=balance-cost where id=me;
  update public.power_device set fuel=fuel+l where furniture_id=_fid;
  return json_build_object('message','Added '||l||' L of fuel for ₦'||cost||'.','liters',l);
end $$;

do $$ declare f text; begin
  foreach f in array array['power_status()','power_tick(numeric)','power_buy_units(bigint)','power_device_toggle(uuid)','power_fuel_buy(uuid,numeric)'] loop
    execute 'revoke all on function public.'||f||' from public, anon';
    execute 'grant execute on function public.'||f||' to authenticated';
  end loop;
  revoke all on function public._grid_on(timestamptz), public._pw_spec(text), public._pw_sync(uuid), public._pw_source(uuid), public._pw_json(uuid) from public, anon, authenticated;
end $$;
