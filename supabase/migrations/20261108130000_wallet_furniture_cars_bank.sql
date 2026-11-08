-- Admin wallet, furniture catalog/arranging, car dealership catalog, mobile banking.
create table if not exists public.admin_wallet (id int primary key default 1 check (id=1), balance bigint not null default 0);
insert into public.admin_wallet(id,balance) values (1,0) on conflict do nothing;
create table if not exists public.admin_wallet_tx (
  id uuid primary key default gen_random_uuid(), amount bigint not null, kind text not null, who text, meta jsonb, created_at timestamptz not null default now());
create index if not exists admin_wallet_tx_created on public.admin_wallet_tx(created_at desc);
alter table public.admin_wallet enable row level security; alter table public.admin_wallet_tx enable row level security;
revoke all on public.admin_wallet, public.admin_wallet_tx from anon, authenticated;

create or replace function public._wallet_credit(_amount bigint,_kind text,_who text,_meta jsonb) returns void
language plpgsql security definer set search_path='' as $$
begin
  if _amount<=0 then return; end if;
  update public.admin_wallet set balance=balance+_amount where id=1;
  insert into public.admin_wallet_tx(amount,kind,who,meta) values(_amount,_kind,_who,_meta);
end $$;
revoke all on function public._wallet_credit(bigint,text,text,jsonb) from public,anon,authenticated;

create or replace function public._uni_pay(_pid uuid,_uid uuid,_amount bigint,_kind text,_meta jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare v_before bigint; v_name text;
begin
  select balance,coalesce(display_name,username) into v_before,v_name from public.players where id=_pid for update;
  if v_before<_amount then raise exception 'Not enough money. You need %.', _amount; end if;
  update public.players set balance=balance-_amount where id=_pid;
  insert into public.economy_transactions(player_id,user_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
  values(_pid,_uid,-_amount,v_before,v_before-_amount,_kind,_meta,_uid);
  perform public._wallet_credit(_amount,_kind,v_name,_meta);
end $$;

create or replace function public.admin_wallet_get() returns json
language plpgsql security definer stable set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  return json_build_object('balance',(select balance from public.admin_wallet where id=1),
    'by_kind',coalesce((select json_agg(x) from (select kind,sum(amount) total,count(*) n from public.admin_wallet_tx where amount>0 group by kind order by 2 desc) x),'[]'::json),
    'recent',coalesce((select json_agg(y) from (select amount,kind,who,created_at from public.admin_wallet_tx order by created_at desc limit 40) y),'[]'::json));
end $$;

create or replace function public.admin_wallet_withdraw(_amount bigint) returns json
language plpgsql security definer set search_path='' as $$
declare b bigint;
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  if _amount<=0 then raise exception 'Enter an amount.'; end if;
  select balance into b from public.admin_wallet where id=1 for update;
  if b<_amount then raise exception 'The wallet only holds %.', b; end if;
  update public.admin_wallet set balance=balance-_amount where id=1;
  update public.players set balance=balance+_amount where user_id=(select auth.uid());
  insert into public.admin_wallet_tx(amount,kind,who) values(-_amount,'withdraw','admin');
  return json_build_object('ok',true,'message','Moved to your balance.');
end $$;

-- Furniture ---------------------------------------------------------------------------------------------
create table if not exists public.furniture_catalog (
  id text primary key, name text not null, category text not null, price bigint not null check (price>=0),
  icon text not null default '🪑', shape text not null default 'box', color text not null default '#8a6a4a',
  size_w numeric not null default 1, size_d numeric not null default 1, size_h numeric not null default 1,
  model_url text, enabled boolean not null default true, sort int not null default 0);
create table if not exists public.player_furniture (
  id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
  item_id text not null references public.furniture_catalog(id), created_at timestamptz not null default now());
create index if not exists player_furniture_player on public.player_furniture(player_id);
create table if not exists public.building_items (
  id uuid primary key default gen_random_uuid(), building_slug text not null, item_id text not null references public.furniture_catalog(id),
  x double precision not null, z double precision not null, rot double precision not null default 0, created_at timestamptz not null default now());
create index if not exists building_items_slug on public.building_items(building_slug);
alter table public.furniture_catalog enable row level security; alter table public.player_furniture enable row level security; alter table public.building_items enable row level security;
revoke all on public.furniture_catalog, public.player_furniture, public.building_items from anon, authenticated;

insert into public.furniture_catalog(id,name,category,price,icon,shape,color,size_w,size_d,size_h,sort) values
 ('sofa-grey','Grey Sofa','Seating',180000,'🛋️','sofa','#6b7280',2.2,.95,.9,1),
 ('armchair-tan','Tan Armchair','Seating',85000,'💺','chair','#a07850',.9,.9,.95,2),
 ('stool-bar','Bar Stool','Seating',25000,'🪑','stool','#2f2f33',.45,.45,.8,3),
 ('table-coffee','Coffee Table','Tables',60000,'☕','table','#7a5a3a',1.2,.7,.45,4),
 ('table-dining','Dining Table','Tables',140000,'🍽️','table','#5a3f28',1.8,1,.8,5),
 ('bed-queen','Queen Bed','Beds',320000,'🛏️','bed','#b9c4d6',1.7,2.1,.6,6),
 ('shelf-books','Bookshelf','Storage',95000,'📚','shelf','#6a4a2c',1.2,.4,2,7),
 ('wardrobe','Wardrobe','Storage',210000,'🚪','shelf','#7a5a40',1.3,.6,2,8),
 ('tv-wall','Flat-screen TV','Electronics',260000,'📺','tv','#111317',1.4,.1,.8,9),
 ('speaker-tall','Tower Speaker','Electronics',120000,'🔊','speaker','#18181b',.4,.4,1.1,10),
 ('lamp-floor','Floor Lamp','Lighting',45000,'💡','lamp','#f6e7b0',.4,.4,1.6,11),
 ('rug-persian','Persian Rug','Rugs',70000,'🟫','rug','#8a2f2f',2.4,1.6,.03,12),
 ('plant-large','Large Plant','Decor',30000,'🪴','plant','#3a7a4a',.6,.6,1.3,13),
 ('painting-art','Framed Painting','Decor',55000,'🖼️','painting','#c9a24a',1,.08,.7,14),
 ('gym-bench','Gym Bench','Equipment',90000,'🏋️','bench','#2b3340',1.4,.5,.5,15),
 ('desk-office','Office Desk','Equipment',150000,'🖥️','table','#3c3c42',1.6,.8,.8,16)
on conflict (id) do nothing;

create or replace function public.furniture_catalog_list() returns json
language plpgsql security definer stable set search_path='' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  return coalesce((select json_agg(c order by c.sort) from public.furniture_catalog c where c.enabled),'[]'::json);
end $$;
create or replace function public.furniture_mine() returns json
language plpgsql security definer stable set search_path='' as $$
begin
  return coalesce((select json_agg(json_build_object('id',f.id,'item_id',f.item_id) order by f.created_at) from public.player_furniture f where f.player_id=public._unit_me()),'[]'::json);
end $$;
create or replace function public.furniture_buy(_item text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); c public.furniture_catalog; fid uuid;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into c from public.furniture_catalog where id=_item and enabled;
  if not found then raise exception 'That item is not available.'; end if;
  perform public._uni_pay(me,(select auth.uid()),c.price,'furniture',json_build_object('item',c.id)::jsonb);
  insert into public.player_furniture(player_id,item_id) values(me,c.id) returning id into fid;
  return json_build_object('ok',true,'id',fid,'message','Bought '||c.name||'. Place it from Arrange.');
end $$;
create or replace function public.building_items_list(_slug text) returns json
language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',b.id,'item_id',b.item_id,'x',b.x,'z',b.z,'rot',b.rot)),'[]'::json) from public.building_items b where b.building_slug=_slug $$;
create or replace function public.admin_building_item_add(_slug text,_item text,_x double precision,_z double precision) returns uuid
language plpgsql security definer set search_path='' as $$
declare nid uuid;
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  insert into public.building_items(building_slug,item_id,x,z) values(_slug,_item,_x,_z) returning id into nid; return nid;
end $$;
create or replace function public.admin_building_item_move(_id uuid,_x double precision,_z double precision,_rot double precision) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  update public.building_items set x=_x,z=_z,rot=_rot where id=_id;
end $$;
create or replace function public.admin_building_item_delete(_id uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  delete from public.building_items where id=_id;
end $$;
create or replace function public.admin_furniture_upsert(_id text,_name text,_category text,_price bigint,_icon text,_shape text,_color text,_model_url text,_enabled boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  insert into public.furniture_catalog(id,name,category,price,icon,shape,color,model_url,enabled)
  values(_id,_name,_category,_price,coalesce(_icon,'🪑'),coalesce(_shape,'box'),coalesce(_color,'#8a6a4a'),_model_url,coalesce(_enabled,true))
  on conflict (id) do update set name=excluded.name,category=excluded.category,price=excluded.price,icon=excluded.icon,shape=excluded.shape,color=excluded.color,model_url=excluded.model_url,enabled=excluded.enabled;
end $$;

-- Car dealership --------------------------------------------------------------------------------------------
create table if not exists public.car_catalog (
  id text primary key, name text not null, kind text not null check (kind in ('obj','glb')), file text not null, price bigint not null,
  top_speed int not null default 120, seats int not null default 4, enabled boolean not null default true, sort int not null default 0);
create table if not exists public.player_cars (
  id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
  car_id text not null references public.car_catalog(id), active boolean not null default false, created_at timestamptz not null default now());
create index if not exists player_cars_player on public.player_cars(player_id);
alter table public.car_catalog enable row level security; alter table public.player_cars enable row level security;
revoke all on public.car_catalog, public.player_cars from anon, authenticated;
insert into public.car_catalog(id,name,kind,file,price,top_speed,seats,sort) values
 ('motorcycle','Street Motorbike','glb','/models/vehicles/motorcycle.glb',1200000,150,2,1),
 ('taxi','City Taxi','obj','Taxi',1800000,130,4,2),
 ('normal1','Family Sedan','obj','NormalCar1',3500000,150,4,3),
 ('normal2','Compact Hatch','obj','NormalCar2',4200000,150,4,4),
 ('suv','Executive SUV','obj','SUV',9000000,180,6,5),
 ('jeep','Safari Jeep','glb','/models/vehicles/jeep.glb',12000000,170,4,6),
 ('convertible','Open-roof Convertible','glb','/models/vehicles/convertible.glb',18000000,220,2,7),
 ('sports1','Sports Coupe','obj','SportsCar',25000000,260,2,8),
 ('sports2','Supercar','obj','SportsCar2',40000000,320,2,9)
on conflict (id) do nothing;

create or replace function public._player_at(_slug text) returns table(pid uuid,uid uuid)
language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  return query select p.id,p.user_id from public.players p left join public.locations l on l.id=p.location_id
    where p.user_id=(select auth.uid()) and not p.is_banned and not p.is_frozen and l.slug=_slug for update of p;
  if not found then raise exception 'You must be at the dealership to do that.'; end if;
end $$;
revoke all on function public._player_at(text) from public,anon,authenticated;

create or replace function public.car_catalog_list() returns json
language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  return coalesce((select json_agg(json_build_object('id',c.id,'name',c.name,'kind',c.kind,'file',c.file,'price',c.price,'top_speed',c.top_speed,'seats',c.seats,
    'owned',exists(select 1 from public.player_cars x where x.player_id=me and x.car_id=c.id),
    'active',exists(select 1 from public.player_cars x where x.player_id=me and x.car_id=c.id and x.active)) order by c.sort) from public.car_catalog c where c.enabled),'[]'::json);
end $$;
create or replace function public.car_buy(_id text) returns json
language plpgsql security definer set search_path='' as $$
declare r record; c public.car_catalog;
begin
  select * into r from public._player_at('michael-car-dealership');
  select * into c from public.car_catalog where id=_id and enabled;
  if not found then raise exception 'That car is not for sale.'; end if;
  if exists(select 1 from public.player_cars where player_id=r.pid and car_id=_id) then raise exception 'You already own this car.'; end if;
  perform public._uni_pay(r.pid,r.uid,c.price,'car_purchase',json_build_object('car',c.id)::jsonb);
  update public.player_cars set active=false where player_id=r.pid;
  insert into public.player_cars(player_id,car_id,active) values(r.pid,c.id,true);
  insert into public.owned_vehicles(player_id,name,estimated_value,condition) values(r.pid,c.name,c.price,100);
  return json_build_object('ok',true,'message','The '||c.name||' is yours! It is now your personal car.');
end $$;
create or replace function public.car_set_active(_id text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if not exists(select 1 from public.player_cars where player_id=me and car_id=_id) then raise exception 'You do not own that car.'; end if;
  update public.player_cars set active=(car_id=_id) where player_id=me;
  return json_build_object('ok',true,'message','Active car changed.');
end $$;
create or replace function public.my_active_car() returns json
language sql security definer stable set search_path='' as $$
  select (select json_build_object('id',c.id,'name',c.name,'kind',c.kind,'file',c.file) from public.player_cars x join public.car_catalog c on c.id=x.car_id
          where x.player_id=public._unit_me() and x.active limit 1) $$;

-- Mobile banking ------------------------------------------------------------------------------------------
create table if not exists public.bank_vault (player_id uuid primary key references public.players(id) on delete cascade, balance bigint not null default 0 check (balance>=0));
alter table public.bank_vault enable row level security; revoke all on public.bank_vault from anon,authenticated;
create or replace function public.bank_overview() returns json
language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  return json_build_object('balance',(select balance from public.players where id=me),
    'account','30'||lpad((abs(hashtext(me::text))%100000000)::text,8,'0'),
    'vault',coalesce((select balance from public.bank_vault where player_id=me),0),
    'history',coalesce((select json_agg(h) from (select amount,kind,metadata,created_at from public.economy_transactions where player_id=me order by created_at desc limit 40) h),'[]'::json));
end $$;
create or replace function public.bank_transfer_username(_username text,_amount bigint) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); b bigint; tgt uuid; tn text;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _amount<=0 then raise exception 'Enter an amount.'; end if;
  select id,coalesce(display_name,username) into tgt,tn from public.players where lower(username)=lower(regexp_replace(coalesce(_username,''),'^@',''));
  if tgt is null then raise exception 'No player with that username.'; end if;
  if tgt=me then raise exception 'You cannot send money to yourself.'; end if;
  select balance into b from public.players where id=me for update;
  if b<_amount then raise exception 'Insufficient balance.'; end if;
  update public.players set balance=balance-_amount where id=me;
  update public.players set balance=balance+_amount where id=tgt;
  return json_build_object('ok',true,'message','Sent to '||tn||'.');
end $$;
create or replace function public.bank_vault_move(_amount bigint) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); b bigint; v bigint;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _amount=0 then raise exception 'Enter an amount.'; end if;
  insert into public.bank_vault(player_id,balance) values(me,0) on conflict do nothing;
  select balance into b from public.players where id=me for update;
  select balance into v from public.bank_vault where player_id=me for update;
  if _amount>0 and b<_amount then raise exception 'Insufficient balance.'; end if;
  if _amount<0 and v<-_amount then raise exception 'The vault holds less than that.'; end if;
  update public.players set balance=balance-_amount where id=me;
  update public.bank_vault set balance=balance+_amount where player_id=me;
  return json_build_object('ok',true,'message',case when _amount>0 then 'Saved to your vault.' else 'Moved to your balance.' end);
end $$;

revoke all on function public.admin_wallet_get(),public.admin_wallet_withdraw(bigint),public.furniture_catalog_list(),public.furniture_mine(),public.furniture_buy(text),
  public.building_items_list(text),public.admin_building_item_add(text,text,double precision,double precision),
  public.admin_building_item_move(uuid,double precision,double precision,double precision),public.admin_building_item_delete(uuid),
  public.admin_furniture_upsert(text,text,text,bigint,text,text,text,text,boolean),public.car_catalog_list(),public.car_buy(text),public.car_set_active(text),
  public.my_active_car(),public.bank_overview(),public.bank_transfer_username(text,bigint),public.bank_vault_move(bigint) from public,anon;
grant execute on function public.admin_wallet_get(),public.admin_wallet_withdraw(bigint),public.furniture_catalog_list(),public.furniture_mine(),public.furniture_buy(text),
  public.building_items_list(text),public.admin_building_item_add(text,text,double precision,double precision),
  public.admin_building_item_move(uuid,double precision,double precision,double precision),public.admin_building_item_delete(uuid),
  public.admin_furniture_upsert(text,text,text,bigint,text,text,text,text,boolean),public.car_catalog_list(),public.car_buy(text),public.car_set_active(text),
  public.my_active_car(),public.bank_overview(),public.bank_transfer_username(text,bigint),public.bank_vault_move(bigint) to authenticated;
