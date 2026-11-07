-- MICHAEL CITY: Harbour Heights new land. Auction House (browse houses to rent or buy) and Harbour Apartments.
insert into public.locations
  (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
values
  ('michael-auction-house','Auction House','See the list of houses for rent or sale and bid for your next home.','gavel',12.24,85.23,1060,true,8,20,
   '{"buildingType":"auction"}'::jsonb,'michael_city','Harbour District'),
  ('michael-apartments','Harbour Apartments','Modern apartment block on the Harbour Heights waterfront.','apartment',26.6,93.5,1061,true,0,23,
   '{"buildingType":"apartments"}'::jsonb,'michael_city','Harbour District')
on conflict (slug) do update set name=excluded.name,description=excluded.description,icon=excluded.icon,
  map_x=excluded.map_x,map_y=excluded.map_y,enabled=true,activity_config=excluded.activity_config,
  city_id=excluded.city_id,region=excluded.region,updated_at=now();

create table if not exists public.auction_houses (
  code text primary key,
  name text not null,
  area text not null,
  kind text not null,
  bedrooms int not null,
  buy_price bigint not null check (buy_price > 0),
  rent_price bigint not null check (rent_price > 0),
  sort_order int not null default 0
);
create table if not exists public.auction_holdings (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  house_code text not null references public.auction_houses(code),
  mode text not null check (mode in ('owned','rented')),
  rent_until timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists auction_holdings_owned_one on public.auction_holdings(house_code) where mode='owned';
create index if not exists auction_holdings_player on public.auction_holdings(player_id);
alter table public.auction_houses enable row level security;
alter table public.auction_holdings enable row level security;
revoke all on public.auction_houses, public.auction_holdings from anon, authenticated;

insert into public.auction_houses(code,name,area,kind,bedrooms,buy_price,rent_price,sort_order) values
 ('hh-studio','Waterfront Studio','Harbour Heights','Studio flat',1,450000,15000,1),
 ('hh-2bed','Harbour 2-Bedroom Flat','Harbour Heights','Apartment',2,1200000,38000,2),
 ('hh-3bed','Marina 3-Bedroom Flat','Harbour Heights','Apartment',3,2100000,65000,3),
 ('es-bungalow','Estates Bungalow','Michael Estates','Bungalow',3,3200000,90000,4),
 ('es-duplex','Estates Duplex','Michael Estates','Duplex',4,5600000,150000,5),
 ('es-villa','Hilltop Villa','Michael Estates','Villa',5,12000000,320000,6)
on conflict (code) do nothing;

create or replace function public._auction_player()
returns table(pid uuid, uid uuid)
language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  return query
  select p.id,p.user_id from public.players p
  left join public.locations l on l.id=p.location_id
  where p.user_id=(select auth.uid()) and not p.is_banned and not p.is_frozen
    and l.slug='michael-auction-house'
  for update of p;
  if not found then raise exception 'You must be at the Auction House in Michael City.'; end if;
end $$;
revoke all on function public._auction_player() from public, anon, authenticated;

create or replace function public.auction_list()
returns json language plpgsql security definer set search_path='' stable as $$
declare v_pid uuid;
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  select id into v_pid from public.players where user_id=(select auth.uid());
  return coalesce((select json_agg(json_build_object(
    'code',h.code,'name',h.name,'area',h.area,'kind',h.kind,'bedrooms',h.bedrooms,'buy_price',h.buy_price,'rent_price',h.rent_price,
    'owner_taken',exists(select 1 from public.auction_holdings x where x.house_code=h.code and x.mode='owned'),
    'mine',(select x.mode from public.auction_holdings x where x.house_code=h.code and x.player_id=v_pid and (x.mode='owned' or x.rent_until>now()) limit 1),
    'rent_until',(select x.rent_until from public.auction_holdings x where x.house_code=h.code and x.player_id=v_pid and x.mode='rented' and x.rent_until>now() limit 1)
  ) order by h.sort_order) from public.auction_houses h),'[]'::json);
end $$;

create or replace function public.auction_buy(_code text)
returns json language plpgsql security definer set search_path='' as $$
declare r record; h public.auction_houses;
begin
  select * into r from public._auction_player();
  select * into h from public.auction_houses where code=_code;
  if not found then raise exception 'That listing no longer exists.'; end if;
  if exists(select 1 from public.auction_holdings where house_code=_code and mode='owned') then raise exception 'This house has already been sold.'; end if;
  perform public._uni_pay(r.pid,r.uid,h.buy_price,'auction_buy',json_build_object('house',h.code)::jsonb);
  insert into public.auction_holdings(player_id,house_code,mode) values(r.pid,h.code,'owned');
  return json_build_object('ok',true,'message','Congratulations! You now own the '||h.name||'.');
end $$;

create or replace function public.auction_rent(_code text)
returns json language plpgsql security definer set search_path='' as $$
declare r record; h public.auction_houses;
begin
  select * into r from public._auction_player();
  select * into h from public.auction_houses where code=_code;
  if not found then raise exception 'That listing no longer exists.'; end if;
  if exists(select 1 from public.auction_holdings where house_code=_code and mode='owned') then raise exception 'This house has been sold and is no longer for rent.'; end if;
  if exists(select 1 from public.auction_holdings where player_id=r.pid and house_code=_code and mode='rented' and rent_until>now()) then raise exception 'You already rent this house.'; end if;
  perform public._uni_pay(r.pid,r.uid,h.rent_price,'auction_rent',json_build_object('house',h.code,'days',30)::jsonb);
  insert into public.auction_holdings(player_id,house_code,mode,rent_until) values(r.pid,h.code,'rented',now()+interval '30 days');
  return json_build_object('ok',true,'message','You rented the '||h.name||' for 30 days.');
end $$;

revoke all on function public.auction_list(), public.auction_buy(text), public.auction_rent(text) from public, anon;
grant execute on function public.auction_list(), public.auction_buy(text), public.auction_rent(text) to authenticated;
