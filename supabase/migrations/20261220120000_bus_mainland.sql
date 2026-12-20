-- The Oasis Mainland lies far outside the old map range, so widen the coordinate checks.
alter table public.locations drop constraint if exists locations_map_x_check;
alter table public.locations drop constraint if exists locations_map_y_check;
alter table public.locations add constraint locations_map_x_check check (map_x between -1500 and 1500);
alter table public.locations add constraint locations_map_y_check check (map_y between -1500 and 1500);

-- OASIS MAINLAND bus service: four bus stands (one per mainland town) and scheduled coaches between the Transit Hub and each stand.
-- Same pattern as the airport: routes with fares, departures on a fixed timetable, tickets you book and cancel, boarding only at the stand.
insert into public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region) values
 ('mainland-northgate-bus','Northgate Bus Stand','Coach stand for Northgate on the Oasis Mainland. Buses run to and from the Transit Hub.','bus',60,-496,1100,true,0,23,'{"buildingType":"bus_stand","terminal":true}'::jsonb,'michael_city','Oasis Mainland'),
 ('mainland-eastfield-bus','Eastfield Bus Stand','Coach stand for Eastfield on the Oasis Mainland. Buses run to and from the Transit Hub.','bus',690,50,1101,true,0,23,'{"buildingType":"bus_stand","terminal":true}'::jsonb,'michael_city','Oasis Mainland'),
 ('mainland-southport-bus','Southport Bus Stand','Coach stand for Southport on the Oasis Mainland. Buses run to and from the Transit Hub.','bus',142,557,1102,true,0,23,'{"buildingType":"bus_stand","terminal":true}'::jsonb,'michael_city','Oasis Mainland'),
 ('mainland-westbrook-bus','Westbrook Bus Stand','Coach stand for Westbrook on the Oasis Mainland. Buses run to and from the Transit Hub.','bus',-482,69,1103,true,0,23,'{"buildingType":"bus_stand","terminal":true}'::jsonb,'michael_city','Oasis Mainland')
on conflict (slug) do update set name=excluded.name,description=excluded.description,map_x=excluded.map_x,map_y=excluded.map_y,region=excluded.region,activity_config=excluded.activity_config;

create table if not exists public.bus_routes(
  id uuid primary key default gen_random_uuid(),
  from_slug text not null, to_slug text not null,
  fare bigint not null check (fare>=0), minutes int not null check (minutes>0),
  enabled boolean not null default true, sort int not null default 0,
  unique(from_slug,to_slug));
create table if not exists public.bus_tickets(
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,
  player_id uuid not null references public.players(id) on delete cascade,
  route_id uuid not null references public.bus_routes(id),
  depart_at timestamptz not null, seat int not null, price bigint not null,
  status text not null default 'booked' check (status in ('booked','used','cancelled')),
  created_at timestamptz not null default now());
create index if not exists bus_tickets_player on public.bus_tickets(player_id,depart_at desc);
create index if not exists bus_tickets_trip on public.bus_tickets(route_id,depart_at);
alter table public.bus_routes enable row level security;
alter table public.bus_tickets enable row level security;

insert into public.bus_routes(from_slug,to_slug,fare,minutes,sort)
select a,b,f,m,s from (values
 ('michael-transit-hub','mainland-northgate-bus',4000,6,1),('mainland-northgate-bus','michael-transit-hub',4000,6,2),
 ('michael-transit-hub','mainland-eastfield-bus',5500,8,3),('mainland-eastfield-bus','michael-transit-hub',5500,8,4),
 ('michael-transit-hub','mainland-southport-bus',4500,6,5),('mainland-southport-bus','michael-transit-hub',4500,6,6),
 ('michael-transit-hub','mainland-westbrook-bus',4500,7,7),('mainland-westbrook-bus','michael-transit-hub',4500,7,8)
) v(a,b,f,m,s) on conflict (from_slug,to_slug) do nothing;

-- A coach leaves every 10 minutes (on the :00, :10, :20 ... clock). Boarding opens 3 minutes before and closes 7 minutes after.
create or replace function public.bus_overview() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); here text:=public._rp_slug(me);
begin
  return json_build_object(
    'here',here,
    'balance',(select balance from public.players where id=me),
    'admin',public._is_admin_pid(me),
    'routes',(select coalesce(json_agg(json_build_object('id',r.id,'from_slug',r.from_slug,'to_slug',r.to_slug,'from_name',lf.name,'to_name',lt.name,'fare',r.fare,'minutes',r.minutes,'enabled',r.enabled) order by r.sort),'[]'::json)
              from public.bus_routes r join public.locations lf on lf.slug=r.from_slug join public.locations lt on lt.slug=r.to_slug),
    'departures',(select coalesce(json_agg(d order by d),'[]'::json) from (select to_timestamp(ceil(extract(epoch from now()+interval '1 minute')/600.0)*600+600*g) d from generate_series(0,11) g) x),
    'tickets',(select coalesce(json_agg(json_build_object('id',t.id,'ref',t.ref,'route_id',t.route_id,'from_slug',r.from_slug,'to_slug',r.to_slug,'from_name',lf.name,'to_name',lt.name,'depart_at',t.depart_at,'seat',t.seat,'price',t.price,'status',t.status) order by t.depart_at desc),'[]'::json)
              from (select * from public.bus_tickets where player_id=me and (status='booked' or created_at>now()-interval '1 day') order by depart_at desc limit 12) t
              join public.bus_routes r on r.id=t.route_id join public.locations lf on lf.slug=r.from_slug join public.locations lt on lt.slug=r.to_slug));
end $$;

create or replace function public.bus_book(_route uuid,_depart timestamptz) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.bus_routes; lt public.locations; bal bigint; taken int; rf text; tries int:=0;
begin
  perform public._rp_free(me);
  perform public._rp_cd(me,'busbook',2);
  select * into r from public.bus_routes where id=_route;
  if not found or not r.enabled then raise exception 'That bus route is not running.'; end if;
  if _depart is null or mod(extract(epoch from _depart)::bigint,600)<>0 then raise exception 'Choose one of the listed departures.'; end if;
  if _depart<now()+interval '1 minute' or _depart>now()+interval '3 hours' then raise exception 'That departure is not open for booking.'; end if;
  if (select count(*) from public.bus_tickets where player_id=me and status='booked')>=3 then raise exception 'You already hold 3 unused bus tickets.'; end if;
  if exists(select 1 from public.bus_tickets where player_id=me and route_id=r.id and depart_at=_depart and status<>'cancelled') then raise exception 'You already have a ticket for this departure.'; end if;
  select count(*) into taken from public.bus_tickets where route_id=r.id and depart_at=_depart and status<>'cancelled';
  if taken>=30 then raise exception 'This coach is full. Try the next departure.'; end if;
  select balance into bal from public.players where id=me for update;
  if bal<r.fare then raise exception 'Not enough money for this ticket.'; end if;
  update public.players set balance=balance-r.fare where id=me;
  perform public._treasury_add(r.fare);
  loop
    rf:='BS'||upper(substr(md5(random()::text||clock_timestamp()::text),1,6)); tries:=tries+1;
    begin
      insert into public.bus_tickets(ref,player_id,route_id,depart_at,seat,price) values(rf,me,r.id,_depart,taken+1,r.fare);
      exit;
    exception when unique_violation then
      if tries>5 then raise exception 'Could not issue a ticket. Try again.'; end if;
    end;
  end loop;
  select * into lt from public.locations where slug=r.to_slug;
  return json_build_object('ok',true,'ref',rf,'price',r.fare,'message','Ticket '||rf||' to '||lt.name||', seat '||(taken+1)||'.');
end $$;

create or replace function public.bus_cancel(_ticket uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t public.bus_tickets; back bigint;
begin
  select * into t from public.bus_tickets where id=_ticket and player_id=me for update;
  if not found then raise exception 'Ticket not found.'; end if;
  if t.status<>'booked' then raise exception 'This ticket can no longer be cancelled.'; end if;
  if now()<t.depart_at-interval '2 minutes' then back:=floor(t.price*.85);
  elsif now()<=t.depart_at+interval '60 minutes' then back:=floor(t.price*.5);
  else raise exception 'This ticket has expired.'; end if;
  update public.bus_tickets set status='cancelled' where id=t.id;
  update public.players set balance=balance+back where id=me;
  return json_build_object('ok',true,'refund',back,'message','Ticket cancelled. Refunded '||back||'.');
end $$;

-- Board at the departure stand inside the boarding window; the ticket is used and you arrive at the other stand.
create or replace function public.bus_ride(_ticket uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t public.bus_tickets; r public.bus_routes; lf public.locations; lt public.locations;
begin
  perform public._rp_free(me);
  select * into t from public.bus_tickets where id=_ticket and player_id=me for update;
  if not found then raise exception 'Ticket not found.'; end if;
  if t.status<>'booked' then raise exception 'This ticket has already been used or cancelled.'; end if;
  select * into r from public.bus_routes where id=t.route_id;
  select * into lf from public.locations where slug=r.from_slug;
  select * into lt from public.locations where slug=r.to_slug;
  if coalesce(public._rp_slug(me),'')<>r.from_slug then raise exception 'You must be at % to board this bus.', lf.name; end if;
  if now()<t.depart_at-interval '3 minutes' then raise exception 'Boarding opens 3 minutes before departure.'; end if;
  if now()>t.depart_at+interval '7 minutes' then raise exception 'You missed this bus. Cancel the ticket for a part refund.'; end if;
  update public.bus_tickets set status='used' where id=t.id;
  update public.players set location_id=lt.id,updated_at=now() where id=me;
  return json_build_object('ok',true,'location_id',lt.id,'minutes',r.minutes,'message','Welcome to '||lt.name||'.');
end $$;

create or replace function public.bus_admin_route(_from text,_to text,_fare bigint,_minutes int,_enabled boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._is_admin_pid(me) then raise exception 'Admins only.'; end if;
  if not exists(select 1 from public.locations where slug=_from) or not exists(select 1 from public.locations where slug=_to) then raise exception 'Unknown stand.'; end if;
  insert into public.bus_routes(from_slug,to_slug,fare,minutes,enabled,sort) values(_from,_to,greatest(0,_fare),greatest(1,least(120,_minutes)),_enabled,100)
  on conflict(from_slug,to_slug) do update set fare=excluded.fare,minutes=excluded.minutes,enabled=excluded.enabled;
  return json_build_object('ok',true,'message','Route saved.');
end $$;

revoke all on function public.bus_overview() from public, anon; revoke all on function public.bus_book(uuid,timestamptz) from public, anon;
revoke all on function public.bus_cancel(uuid) from public, anon; revoke all on function public.bus_ride(uuid) from public, anon;
revoke all on function public.bus_admin_route(text,text,bigint,int,boolean) from public, anon;
grant execute on function public.bus_overview() to authenticated; grant execute on function public.bus_book(uuid,timestamptz) to authenticated;
grant execute on function public.bus_cancel(uuid) to authenticated; grant execute on function public.bus_ride(uuid) to authenticated;
grant execute on function public.bus_admin_route(text,text,bigint,int,boolean) to authenticated;
