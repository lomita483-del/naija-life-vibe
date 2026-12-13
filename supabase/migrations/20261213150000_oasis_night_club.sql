-- Oasis Night Club: reception, configurable tickets, occasion bookings, ticket-gated elevator, DJ permissions, admin controls.
create table if not exists public.nc_config (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default true,
  open_hour int not null default 18 check (open_hour between 0 and 23),
  close_hour int not null default 5 check (close_hour between 0 and 23),
  always_open boolean not null default true,
  vip_enabled boolean not null default true,
  pool_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.nc_config(id) values (1) on conflict do nothing;

create table if not exists public.nc_ticket_types (
  slug text primary key,
  name text not null,
  blurb text not null default '',
  price bigint not null default 0 check (price >= 0),
  valid_minutes int not null default 360 check (valid_minutes > 0),
  vip boolean not null default false,
  enabled boolean not null default true,
  sort int not null default 0
);
insert into public.nc_ticket_types(slug,name,blurb,price,valid_minutes,vip,sort) values
 ('regular','Regular','Dance floor, pool deck and bar.',15000,360,false,1),
 ('vip','VIP','Everything in Regular plus the VIP lounge and reserved sofas.',60000,360,true,2),
 ('premium','Premium Experience','VIP lounge, bottle welcome, DJ stage view.',150000,480,true,3),
 ('special','Special Event','One-night special event pass.',40000,480,false,4)
on conflict do nothing;

create table if not exists public.nc_tickets (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  type_slug text not null references public.nc_ticket_types(slug),
  price bigint not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists nc_tickets_player on public.nc_tickets(player_id, expires_at desc);

create table if not exists public.nc_bookings (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  occasion text not null check (occasion in ('birthday','private_party','anniversary','vip_event','group','special_event')),
  event_date date not null,
  guests int not null check (guests between 1 and 200),
  type_slug text not null references public.nc_ticket_types(slug),
  price bigint not null,
  status text not null default 'confirmed' check (status in ('pending','confirmed','completed','cancelled')),
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists nc_bookings_player on public.nc_bookings(player_id, created_at desc);

create table if not exists public.nc_visits (
  id bigserial primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  floor int not null,
  at timestamptz not null default now()
);
create index if not exists nc_visits_at on public.nc_visits(at desc);

create table if not exists public.nc_dj (
  player_id uuid primary key references public.players(id) on delete cascade,
  granted_at timestamptz not null default now()
);

alter table public.nc_config enable row level security;
alter table public.nc_ticket_types enable row level security;
alter table public.nc_tickets enable row level security;
alter table public.nc_bookings enable row level security;
alter table public.nc_visits enable row level security;
alter table public.nc_dj enable row level security;
-- all access goes through the SECURITY DEFINER functions below

create or replace function public._nc_open() returns boolean language plpgsql stable security definer set search_path='' as $$
declare c public.nc_config; h int := extract(hour from (now() at time zone 'Africa/Lagos'))::int;
begin
  select * into c from public.nc_config where id = 1;
  if not c.enabled then return false; end if;
  if c.always_open or c.open_hour = c.close_hour then return true; end if;
  if c.open_hour < c.close_hour then return h >= c.open_hour and h < c.close_hour; end if;
  return h >= c.open_hour or h < c.close_hour;
end $$;

create or replace function public._nc_my_ticket(_me uuid) returns json language sql stable security definer set search_path='' as $$
  select json_build_object('id', t.id, 'type', t.type_slug, 'name', y.name, 'vip', y.vip, 'expires_at', t.expires_at)
  from public.nc_tickets t join public.nc_ticket_types y on y.slug = t.type_slug
  where t.player_id = _me and t.expires_at > now() order by y.vip desc, t.expires_at desc limit 1
$$;

create or replace function public.nc_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); c public.nc_config;
begin
  select * into c from public.nc_config where id = 1;
  return json_build_object(
    'config', row_to_json(c), 'open', public._nc_open(),
    'types', (select coalesce(json_agg(row_to_json(t) order by t.sort), '[]'::json) from public.nc_ticket_types t where t.enabled),
    'ticket', public._nc_my_ticket(me),
    'dj', exists(select 1 from public.nc_dj where player_id = me) or public._is_game_admin(),
    'bookings', (select coalesce(json_agg(row_to_json(b) order by b.created_at desc), '[]'::json) from (select id, occasion, event_date, guests, type_slug, price, status, created_at from public.nc_bookings where player_id = me order by created_at desc limit 10) b));
end $$;

create or replace function public.nc_buy_ticket(_type text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); ty public.nc_ticket_types; c public.nc_config;
begin
  perform public._rp_free(me);
  perform public._rp_cd(me, 'nc_buy', 3);
  select * into c from public.nc_config where id = 1;
  if not c.enabled then raise exception 'Oasis Night Club is closed right now.'; end if;
  select * into ty from public.nc_ticket_types where slug = _type and enabled;
  if ty.slug is null then raise exception 'That ticket is not on sale.'; end if;
  if ty.vip and not c.vip_enabled then raise exception 'VIP access is paused.'; end if;
  if exists (select 1 from public.nc_tickets where player_id = me and type_slug = _type and expires_at > now()) then raise exception 'You already have a valid % ticket.', ty.name; end if;
  perform public._rp_pay_treasury(me, ty.price, 'nightclub_ticket');
  insert into public.nc_tickets(player_id, type_slug, price, expires_at) values (me, _type, ty.price, now() + make_interval(mins => ty.valid_minutes));
  return json_build_object('ok', true, 'price', ty.price);
end $$;

create or replace function public.nc_book(_occasion text, _date date, _guests int, _type text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); ty public.nc_ticket_types; cost bigint; bid uuid;
begin
  perform public._rp_free(me);
  perform public._rp_cd(me, 'nc_book', 5);
  if _occasion not in ('birthday','private_party','anniversary','vip_event','group','special_event') then raise exception 'Pick an occasion.'; end if;
  if _date is null or _date < (now() at time zone 'Africa/Lagos')::date then raise exception 'Pick today or a future date.'; end if;
  if _date > (now() at time zone 'Africa/Lagos')::date + 180 then raise exception 'Bookings open up to 6 months ahead.'; end if;
  if _guests is null or _guests < 1 or _guests > 200 then raise exception 'Guests must be 1 to 200.'; end if;
  select * into ty from public.nc_ticket_types where slug = _type and enabled;
  if ty.slug is null then raise exception 'Pick a reservation category.'; end if;
  cost := ty.price * _guests;
  perform public._rp_pay_treasury(me, cost, 'nightclub_booking');
  insert into public.nc_bookings(player_id, occasion, event_date, guests, type_slug, price, status)
    values (me, _occasion, _date, _guests, _type, cost, 'confirmed') returning nc_bookings.id into bid;
  return json_build_object('ok', true, 'id', bid, 'price', cost);
end $$;

-- Elevator: floor 0 = reception, 1 = club. Club needs an open club and a valid ticket (or a confirmed booking for today, or staff).
create or replace function public.nc_elevator(_floor int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); staff boolean := public._is_game_admin(); t json;
begin
  if _floor = 0 then return json_build_object('ok', true, 'floor', 0); end if;
  if _floor <> 1 then raise exception 'That floor is not built yet.'; end if;
  if not staff then
    if not public._nc_open() then raise exception 'The club is closed right now.'; end if;
    t := public._nc_my_ticket(me);
    if t is null and not exists (select 1 from public.nc_bookings where player_id = me and status = 'confirmed' and event_date = (now() at time zone 'Africa/Lagos')::date) then
      raise exception 'You need a valid ticket. Buy one at the reception desk.';
    end if;
  end if;
  insert into public.nc_visits(player_id, floor) values (me, _floor);
  return json_build_object('ok', true, 'floor', 1, 'vip', staff or coalesce((t->>'vip')::boolean, false));
end $$;

-- Admin
create or replace function public.nc_admin_overview() returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  return json_build_object(
    'config', (select row_to_json(c) from public.nc_config c where id = 1),
    'types', (select coalesce(json_agg(row_to_json(t) order by t.sort), '[]'::json) from public.nc_ticket_types t),
    'stats', json_build_object(
      'tickets_today', (select count(*) from public.nc_tickets where created_at > now() - interval '24 hours'),
      'revenue_today', (select coalesce(sum(price),0) from public.nc_tickets where created_at > now() - interval '24 hours') + (select coalesce(sum(price),0) from public.nc_bookings where created_at > now() - interval '24 hours' and status <> 'cancelled'),
      'visits_today', (select count(*) from public.nc_visits where at > now() - interval '24 hours'),
      'visitors_today', (select count(distinct player_id) from public.nc_visits where at > now() - interval '24 hours'),
      'tickets_total', (select count(*) from public.nc_tickets),
      'revenue_total', (select coalesce(sum(price),0) from public.nc_tickets) + (select coalesce(sum(price),0) from public.nc_bookings where status <> 'cancelled')),
    'bookings', (select coalesce(json_agg(row_to_json(b) order by b.event_date, b.created_at), '[]'::json) from (
       select k.id, p.username, k.occasion, k.event_date, k.guests, k.type_slug, k.price, k.status, k.created_at from public.nc_bookings k join public.players p on p.id = k.player_id order by k.created_at desc limit 60) b),
    'djs', (select coalesce(json_agg(json_build_object('id', d.player_id, 'username', p.username)), '[]'::json) from public.nc_dj d join public.players p on p.id = d.player_id));
end $$;

create or replace function public.nc_admin_set_config(_enabled boolean, _always_open boolean, _open_hour int, _close_hour int, _vip boolean, _pool boolean) returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  update public.nc_config set enabled = _enabled, always_open = _always_open, open_hour = greatest(0, least(23, _open_hour)), close_hour = greatest(0, least(23, _close_hour)), vip_enabled = _vip, pool_enabled = _pool, updated_at = now() where id = 1;
  return json_build_object('ok', true);
end $$;

create or replace function public.nc_admin_set_type(_slug text, _name text, _blurb text, _price bigint, _valid_minutes int, _enabled boolean) returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  if _price < 0 or _valid_minutes < 1 then raise exception 'Invalid price or validity.'; end if;
  update public.nc_ticket_types set name = left(_name, 40), blurb = left(_blurb, 140), price = _price, valid_minutes = _valid_minutes, enabled = _enabled where slug = _slug;
  return json_build_object('ok', true);
end $$;

create or replace function public.nc_admin_booking_status(_id uuid, _status text) returns json language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  if _status not in ('pending','confirmed','completed','cancelled') then raise exception 'Bad status.'; end if;
  update public.nc_bookings set status = _status where id = _id;
  return json_build_object('ok', true);
end $$;

create or replace function public.nc_admin_dj(_username text, _on boolean) returns json language plpgsql security definer set search_path='' as $$
declare pid uuid;
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  select id into pid from public.players where lower(username) = lower(_username);
  if pid is null then raise exception 'No player with that username.'; end if;
  if _on then insert into public.nc_dj(player_id) values (pid) on conflict do nothing; else delete from public.nc_dj where player_id = pid; end if;
  return json_build_object('ok', true);
end $$;

do $$ declare f text; begin
 foreach f in array array['nc_overview()','nc_buy_ticket(text)','nc_book(text,date,int,text)','nc_elevator(int)','nc_admin_overview()','nc_admin_set_config(boolean,boolean,int,int,boolean,boolean)','nc_admin_set_type(text,text,text,bigint,int,boolean)','nc_admin_booking_status(uuid,text)','nc_admin_dj(text,boolean)'] loop
  execute format('revoke all on function public.%s from public, anon', f);
  execute format('grant execute on function public.%s to authenticated', f);
 end loop;
 revoke all on function public._nc_open() from public, anon, authenticated;
 revoke all on function public._nc_my_ticket(uuid) from public, anon, authenticated;
end $$;
