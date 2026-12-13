-- Oasis tower: floor 1 Lounge, floor 2 under construction, floor 3 Club. Venue-scoped tickets, VIP tables, menu, orders.
alter table public.nc_ticket_types add column if not exists venue text not null default 'club' check (venue in ('club','lounge'));
alter table public.nc_config add column if not exists lounge_enabled boolean not null default true;
insert into public.nc_ticket_types(slug,name,blurb,price,valid_minutes,vip,sort,venue) values
 ('lounge_vip','Lounge VIP Pass','Opens the VIP section of Oasis Lounge.',30000,480,true,10,'lounge')
on conflict do nothing;

create table if not exists public.nc_tables (
  id uuid primary key default gen_random_uuid(),
  venue text not null check (venue in ('club','lounge')),
  name text not null, seats int not null default 6, price bigint not null default 50000 check (price >= 0),
  enabled boolean not null default true, sort int not null default 0
);
create table if not exists public.nc_table_reservations (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references public.nc_tables(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists nc_res_table on public.nc_table_reservations(table_id, expires_at desc);
create table if not exists public.nc_menu (
  slug text primary key, venue text not null default 'both', name text not null, emoji text not null default '🍹',
  price bigint not null check (price >= 0), enabled boolean not null default true, sort int not null default 0
);
alter table public.nc_tables enable row level security;
alter table public.nc_table_reservations enable row level security;
alter table public.nc_menu enable row level security;

insert into public.nc_tables(venue,name,seats,price,sort)
select 'lounge','Lounge VIP table '||g, 6, 50000, g from generate_series(1,4) g
where not exists (select 1 from public.nc_tables where venue='lounge');
insert into public.nc_tables(venue,name,seats,price,sort)
select 'club','Club VIP table '||g, 8, 100000, g from generate_series(1,6) g
where not exists (select 1 from public.nc_tables where venue='club');
insert into public.nc_menu(slug,venue,name,emoji,price,sort) values
 ('water','both','Chilled water','💧',1500,1),('zobo','both','Zobo','🍷',2500,2),('chapman','both','Chapman','🍹',5000,3),
 ('mocktail','both','Mocktail','🍸',8000,4),('beer','both','Cold beer','🍺',6000,5),('wine','both','Red wine','🍷',20000,6),
 ('cocktail','both','Signature cocktail','🥂',15000,7),('champagne','both','Champagne glass','🍾',35000,8),
 ('snacks','both','Small chops','🍢',9000,9)
on conflict do nothing;

create or replace function public._nc_my_ticket(_me uuid) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('id', t.id, 'type', t.type_slug, 'name', y.name, 'vip', y.vip, 'expires_at', t.expires_at)
  from public.nc_tickets t join public.nc_ticket_types y on y.slug = t.type_slug
  where t.player_id = _me and t.expires_at > now() and y.venue = 'club' order by y.vip desc, t.expires_at desc limit 1
$$;
-- lounge VIP: lounge pass, any VIP club ticket, or an active lounge table reservation
create or replace function public._nc_lounge_vip(_me uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists (select 1 from public.nc_tickets t join public.nc_ticket_types y on y.slug = t.type_slug where t.player_id = _me and t.expires_at > now() and y.vip)
      or exists (select 1 from public.nc_table_reservations r join public.nc_tables x on x.id = r.table_id where r.player_id = _me and r.expires_at > now() and x.venue = 'lounge')
$$;

create or replace function public.nc_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); c public.nc_config;
begin
  select * into c from public.nc_config where id = 1;
  return json_build_object(
    'config', row_to_json(c), 'open', public._nc_open(),
    'types', (select coalesce(json_agg(row_to_json(t) order by t.sort), '[]'::json) from public.nc_ticket_types t where t.enabled),
    'ticket', public._nc_my_ticket(me),
    'lounge_vip', public._nc_lounge_vip(me) or public._is_game_admin(),
    'dj', exists(select 1 from public.nc_dj where player_id = me) or public._is_game_admin(),
    'menu', (select coalesce(json_agg(row_to_json(m) order by m.sort), '[]'::json) from public.nc_menu m where m.enabled),
    'bookings', (select coalesce(json_agg(row_to_json(b) order by b.created_at desc), '[]'::json) from (select id, occasion, event_date, guests, type_slug, price, status, created_at from public.nc_bookings where player_id = me order by created_at desc limit 10) b));
end $$;

create or replace function public.nc_elevator(_floor int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); staff boolean := public._is_game_admin(); t json; c public.nc_config;
begin
  select * into c from public.nc_config where id = 1;
  if _floor = 0 or _floor = 2 then return json_build_object('ok', true, 'floor', _floor); end if;
  if _floor = 1 then
    if not staff and not c.lounge_enabled then raise exception 'Oasis Lounge is closed right now.'; end if;
    insert into public.nc_visits(player_id, floor) values (me, 1);
    return json_build_object('ok', true, 'floor', 1, 'vip', staff or public._nc_lounge_vip(me));
  end if;
  if _floor <> 3 then raise exception 'That floor does not exist.'; end if;
  if not staff then
    if not public._nc_open() then raise exception 'The club is closed right now.'; end if;
    t := public._nc_my_ticket(me);
    if t is null and not exists (select 1 from public.nc_bookings where player_id = me and status = 'confirmed' and event_date = (now() at time zone 'Africa/Lagos')::date) then
      raise exception 'You need a valid club ticket. Buy one at the club desk.';
    end if;
  end if;
  insert into public.nc_visits(player_id, floor) values (me, 3);
  return json_build_object('ok', true, 'floor', 3, 'vip', staff or coalesce((t->>'vip')::boolean, false));
end $$;

create or replace function public.nc_tables_status(_venue text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  return (select coalesce(json_agg(json_build_object('id', x.id, 'name', x.name, 'seats', x.seats, 'price', x.price,
     'reserved', r.id is not null, 'mine', r.player_id = me, 'by', p.username, 'until', r.expires_at) order by x.sort), '[]'::json)
   from public.nc_tables x
   left join lateral (select * from public.nc_table_reservations rr where rr.table_id = x.id and rr.expires_at > now() order by rr.expires_at desc limit 1) r on true
   left join public.players p on p.id = r.player_id
   where x.venue = _venue and x.enabled);
end $$;

create or replace function public.nc_reserve_table(_table uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); x public.nc_tables;
begin
  perform public._rp_free(me);
  perform public._rp_cd(me, 'nc_table', 3);
  select * into x from public.nc_tables where id = _table and enabled;
  if x.id is null then raise exception 'That table is not available.'; end if;
  if exists (select 1 from public.nc_table_reservations where table_id = _table and expires_at > now()) then raise exception 'That table is already reserved.'; end if;
  perform public._rp_pay_treasury(me, x.price, 'nightclub_table');
  insert into public.nc_table_reservations(table_id, player_id, expires_at) values (_table, me, now() + interval '3 hours');
  return json_build_object('ok', true, 'price', x.price);
end $$;

create or replace function public.nc_order(_item text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); m public.nc_menu;
begin
  perform public._rp_free(me);
  perform public._rp_cd(me, 'nc_order', 2);
  select * into m from public.nc_menu where slug = _item and enabled;
  if m.slug is null then raise exception 'That item is not on the menu.'; end if;
  perform public._rp_pay_treasury(me, m.price, 'nightclub_menu');
  return json_build_object('ok', true, 'name', m.name, 'emoji', m.emoji, 'price', m.price);
end $$;

drop function if exists public.nc_admin_set_config(boolean,boolean,int,int,boolean,boolean);
create or replace function public.nc_admin_set_config(_enabled boolean, _always_open boolean, _open_hour int, _close_hour int, _vip boolean, _pool boolean, _lounge boolean) returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  update public.nc_config set enabled = _enabled, always_open = _always_open, open_hour = greatest(0, least(23, _open_hour)), close_hour = greatest(0, least(23, _close_hour)), vip_enabled = _vip, pool_enabled = _pool, lounge_enabled = _lounge, updated_at = now() where id = 1;
  return json_build_object('ok', true);
end $$;

create or replace function public.nc_admin_set_table(_id uuid, _name text, _price bigint, _enabled boolean) returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  if _price < 0 then raise exception 'Invalid price.'; end if;
  update public.nc_tables set name = left(_name, 40), price = _price, enabled = _enabled where id = _id;
  return json_build_object('ok', true);
end $$;

create or replace function public.nc_admin_set_menu(_slug text, _price bigint, _enabled boolean) returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  if _price < 0 then raise exception 'Invalid price.'; end if;
  update public.nc_menu set price = _price, enabled = _enabled where slug = _slug;
  return json_build_object('ok', true);
end $$;

create or replace function public.nc_admin_overview() returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  return json_build_object(
    'config', (select row_to_json(c) from public.nc_config c where id = 1),
    'types', (select coalesce(json_agg(row_to_json(t) order by t.sort), '[]'::json) from public.nc_ticket_types t),
    'tables', (select coalesce(json_agg(row_to_json(x) order by x.venue, x.sort), '[]'::json) from public.nc_tables x),
    'menu', (select coalesce(json_agg(row_to_json(m) order by m.sort), '[]'::json) from public.nc_menu m),
    'stats', json_build_object(
      'tickets_today', (select count(*) from public.nc_tickets where created_at > now() - interval '24 hours'),
      'revenue_today', (select coalesce(sum(price),0) from public.nc_tickets where created_at > now() - interval '24 hours') + (select coalesce(sum(price),0) from public.nc_bookings where created_at > now() - interval '24 hours' and status <> 'cancelled'),
      'visits_today', (select count(*) from public.nc_visits where at > now() - interval '24 hours'),
      'visitors_today', (select count(distinct player_id) from public.nc_visits where at > now() - interval '24 hours'),
      'tickets_total', (select count(*) from public.nc_tickets),
      'tables_reserved', (select count(*) from public.nc_table_reservations where expires_at > now()),
      'revenue_total', (select coalesce(sum(price),0) from public.nc_tickets) + (select coalesce(sum(price),0) from public.nc_bookings where status <> 'cancelled')),
    'bookings', (select coalesce(json_agg(row_to_json(b) order by b.created_at desc), '[]'::json) from (
       select k.id, p.username, k.occasion, k.event_date, k.guests, k.type_slug, k.price, k.status, k.created_at from public.nc_bookings k join public.players p on p.id = k.player_id order by k.created_at desc limit 60) b),
    'djs', (select coalesce(json_agg(json_build_object('id', d.player_id, 'username', p.username)), '[]'::json) from public.nc_dj d join public.players p on p.id = d.player_id));
end $$;

do $$ declare f text; begin
 foreach f in array array['nc_overview()','nc_elevator(int)','nc_tables_status(text)','nc_reserve_table(uuid)','nc_order(text)','nc_admin_overview()','nc_admin_set_config(boolean,boolean,int,int,boolean,boolean,boolean)','nc_admin_set_table(uuid,text,bigint,boolean)','nc_admin_set_menu(text,bigint,boolean)'] loop
  execute format('revoke all on function public.%s from public, anon', f);
  execute format('grant execute on function public.%s to authenticated', f);
 end loop;
 revoke all on function public._nc_lounge_vip(uuid) from public, anon, authenticated;
 revoke all on function public._nc_my_ticket(uuid) from public, anon, authenticated;
end $$;
