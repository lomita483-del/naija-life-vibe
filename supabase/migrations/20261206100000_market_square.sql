-- Oasis City Market Square economy: permits, rentable stalls and mall units, goods catalogue, owner stock and prices, NPC customer sales (paid from the city treasury),
-- player-to-player buying, shop assistants, delivery orders, market careers (shared shift tables), complaints, manager tools. All validation is server side.

-- ---------------------------------------------------------------- locations (enterable parts)
insert into public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select v.slug,v.name,v.descr,v.icon,m.map_x+v.dx,m.map_y+v.dy,v.so,true,0,23,v.cfg::jsonb,'michael_city','Market District'
from (values
 ('michael-market-admin','Market Administration','Market management headquarters: trader permits, stall allocation, revenue, security and complaints.','office',0.0,0.6,1031,'{"buildingType":"market_admin"}'),
 ('michael-market-mall','Shopping Mall','Two-storey shopping complex with rentable and purchasable shops.','retail',-0.6,0.4,1032,'{"buildingType":"market_mall"}'),
 ('michael-market-food','Food Court','Nigerian food court: amala, jollof, suya, shawarma, bakery and drinks.','food',0.7,0.5,1033,'{"buildingType":"market_food"}')
) as v(slug,name,descr,icon,dx,dy,so,cfg)
cross join (select map_x,map_y from public.locations where slug='michael-market-square' and city_id='michael_city' limit 1) m
on conflict do nothing;
insert into public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select v.slug,v.name,v.descr,v.icon,m.map_x+v.dx,m.map_y+v.dy,v.so,true,0,23,v.cfg::jsonb,'michael_city','Michael City Village'
from (values
 ('village-market-admin','Village Market Administration','Village market office: trader permits, stall allocation and complaints.','office',0.0,0.5,1112,'{"buildingType":"market_admin"}'),
 ('village-market-mall','Village Shopping Mall','Two-storey shopping complex of the village market.','retail',-0.5,0.4,1113,'{"buildingType":"market_mall"}'),
 ('village-market-food','Village Food Court','Food court of the village market.','food',0.6,0.4,1114,'{"buildingType":"market_food"}')
) as v(slug,name,descr,icon,dx,dy,so,cfg)
cross join (select map_x,map_y from public.locations where slug='village-market' limit 1) m
on conflict do nothing;
update public.locations set description='Oasis City Market Square: stalls, shopping mall, food court, warehouses and the traders'' centre.', updated_at=now() where slug='michael-market-square' and city_id='michael_city';

-- ---------------------------------------------------------------- tables
create table if not exists public.mk_goods (
  code text primary key, dept text not null, shop text, name text not null, wholesale bigint not null check (wholesale>0), retail bigint not null check (retail>0),
  kind text not null check (kind in ('food','item','service')), hunger int not null default 0, item_id uuid references public.items(id) on delete set null);
create index if not exists mk_goods_dept on public.mk_goods(dept);
create index if not exists mk_goods_item on public.mk_goods(item_id);

create table if not exists public.mk_stalls (
  id text primary key, kind text not null check (kind in ('stall','unit','vendor')), dept text not null, label text not null, rent bigint not null default 0, buy_price bigint,
  owner_id uuid references public.players(id) on delete set null, rented_until timestamptz, biz_name text, rep int not null default 0, xp int not null default 0,
  cash bigint not null default 0, assistant_id uuid references public.players(id) on delete set null, last_tick timestamptz, floor int not null default 0, region text not null default 'city');
create index if not exists mk_stalls_owner on public.mk_stalls(owner_id);
create index if not exists mk_stalls_assistant on public.mk_stalls(assistant_id);

create table if not exists public.mk_stock (
  stall_id text not null references public.mk_stalls(id) on delete cascade, good_code text not null references public.mk_goods(code) on delete cascade,
  qty int not null default 0 check (qty>=0), price bigint not null check (price>0), primary key (stall_id, good_code));
create index if not exists mk_stock_good on public.mk_stock(good_code);

create table if not exists public.mk_permits (
  player_id uuid not null references public.players(id) on delete cascade, kind text not null check (kind in ('trader','retailer','wholesaler')),
  expires_at timestamptz not null, primary key (player_id, kind));

create table if not exists public.mk_profile (player_id uuid primary key references public.players(id) on delete cascade, xp int not null default 0, rep int not null default 0);

create table if not exists public.mk_orders (
  id uuid primary key default gen_random_uuid(), title text not null, dest text not null, reward bigint not null, xp int not null, rep int not null,
  status text not null default 'open' check (status in ('open','taken','done')), taken_by uuid references public.players(id) on delete set null,
  taken_at timestamptz, created_at timestamptz not null default now(), done_at timestamptz);
create index if not exists mk_orders_status on public.mk_orders(status, created_at desc);
create index if not exists mk_orders_taken on public.mk_orders(taken_by);

create table if not exists public.mk_complaints (
  id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade, body text not null check (length(body) between 5 and 400),
  status text not null default 'open' check (status in ('open','resolved')), handled_by uuid references public.players(id) on delete set null,
  created_at timestamptz not null default now(), closed_at timestamptz);
create index if not exists mk_complaints_status on public.mk_complaints(status, created_at desc);
create index if not exists mk_complaints_player on public.mk_complaints(player_id);
create index if not exists mk_complaints_handler on public.mk_complaints(handled_by);

create table if not exists public.mk_log (
  id bigserial primary key, player_id uuid references public.players(id) on delete set null, kind text not null, amount bigint not null default 0, note text, created_at timestamptz not null default now());
create index if not exists mk_log_player on public.mk_log(player_id, created_at desc);

do $$ declare t text; begin
  foreach t in array array['mk_goods','mk_stalls','mk_stock','mk_permits','mk_profile','mk_orders','mk_complaints','mk_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop; end $$;

-- ---------------------------------------------------------------- catalogue
insert into public.mk_goods(code,dept,shop,name,wholesale,retail,kind,hunger) values
 ('veg','Food & groceries',null,'Fresh vegetables',400,700,'item',0),('tomato','Food & groceries',null,'Tomatoes',700,1100,'item',0),('pepper','Food & groceries',null,'Peppers',600,1000,'item',0),
 ('onion','Food & groceries',null,'Onions',500,850,'item',0),('ginger','Food & groceries',null,'Ginger',550,900,'item',0),('rice','Food & groceries',null,'Bag of rice',9000,13500,'item',0),
 ('beans','Food & groceries',null,'Beans',5000,7800,'item',0),('yam','Food & groceries',null,'Tuber of yam',1800,2800,'item',0),('potato','Food & groceries',null,'Potatoes',1200,2000,'item',0),
 ('orange','Food & groceries',null,'Oranges',500,900,'food',6),('banana','Food & groceries',null,'Bananas',450,800,'food',7),('watermelon','Food & groceries',null,'Watermelon',2200,3500,'food',12),
 ('beef','Food & groceries',null,'Beef',3500,5200,'item',0),('fish','Food & groceries',null,'Fresh fish',3000,4600,'item',0),('palmoil','Food & groceries',null,'Palm oil',3500,5200,'item',0),('spices','Food & groceries',null,'Spice pack',800,1300,'item',0),
 ('chicken','Household & general',null,'Frozen chicken',4200,6200,'item',0),('icecream','Household & general',null,'Ice cream',600,1000,'food',5),('pot','Household & general',null,'Cooking pot',4500,7000,'item',0),
 ('plates','Household & general',null,'Plate set',3000,4800,'item',0),('bucket','Household & general',null,'Plastic bucket',1200,2000,'item',0),('basin','Household & general',null,'Basin',1000,1700,'item',0),
 ('soap','Household & general',null,'Soap',500,900,'item',0),('detergent','Household & general',null,'Detergent',1200,2000,'item',0),
 ('gown','Clothing & fashion',null,'Ankara gown',6500,10500,'item',0),('blouse','Clothing & fashion',null,'Blouse',3500,5800,'item',0),('shirt','Clothing & fashion',null,'Men''s shirt',4500,7500,'item',0),
 ('trousers','Clothing & fashion',null,'Trousers',5500,9000,'item',0),('kidswear','Clothing & fashion',null,'Children''s wear',3000,5200,'item',0),
 ('phone','Electronics',null,'Smartphone',85000,125000,'item',0),('basicphone','Electronics',null,'Basic phone',20000,32000,'item',0),('laptop','Electronics',null,'Laptop',220000,320000,'item',0),
 ('tv','Electronics',null,'Television',140000,210000,'item',0),('gamepad','Electronics',null,'Game controller',18000,28000,'item',0),('charger','Electronics',null,'Phone charger',2500,4200,'item',0),
 ('earphones','Electronics',null,'Earphones',3000,5000,'item',0),('fan','Electronics',null,'Standing fan',22000,34000,'item',0),('blender','Electronics',null,'Blender',15000,24000,'item',0),
 ('para','Pharmacy',null,'Paracetamol pack',600,1100,'item',0),('vitc','Pharmacy',null,'Vitamin C',900,1600,'item',0),('lotion','Cosmetics',null,'Body lotion',1800,3200,'item',0),('spray','Cosmetics',null,'Perfume spray',4000,7000,'item',0),
 ('haircut','Barber shop',null,'Haircut',1200,3000,'service',0),('braids','Hair salon',null,'Braids and styling',3500,8000,'service',0),('fitting','Tailoring',null,'Custom outfit fitting',2500,6000,'service',0),
 ('repair','Repairs',null,'Phone repair',1800,4000,'service',0),('sneakers','Shoes',null,'Sneakers',14000,22000,'item',0),('leathershoes','Shoes',null,'Leather shoes',12000,19000,'item',0),
 ('handbag','Bags',null,'Handbag',8000,13500,'item',0),('backpack','Bags',null,'Backpack',6000,10000,'item',0),('chain','Jewellery',null,'Gold chain',45000,72000,'item',0),('beads','Jewellery',null,'Bead necklace',3500,6000,'item',0),
 ('watch','Watches',null,'Wrist watch',18000,30000,'item',0),('ankara','Fabrics',null,'Ankara fabric (6 yards)',6000,10000,'item',0),('cement','Hardware',null,'Bag of cement',6500,9500,'item',0),('paint','Hardware',null,'Paint bucket',8000,12500,'item',0),
 ('amala','Food court','Amala Spot','Amala and ewedu',1000,2800,'food',35),('jollof','Food court','Mama Put Kitchen','Jollof rice and chicken',1300,3200,'food',38),('friedrice','Food court','Mama Put Kitchen','Fried rice and plantain',1300,3000,'food',34),
 ('suya','Food court','Suya Corner','Suya',1000,2800,'food',28),('pepsoup','Food court','Pepper Soup Hut','Goat pepper soup',1100,2600,'food',25),('grillfish','Food court','Grill House','Grilled fish',1700,3800,'food',36),
 ('shawarma','Food court','Shawarma Express','Chicken shawarma',1000,2500,'food',26),('burger','Food court','Quick Bites','Burger and fries',1400,3400,'food',32),('pie','Food court','Bakery & Drinks','Meat pie',300,800,'food',12),
 ('bread','Food court','Bakery & Drinks','Fresh bread',250,700,'food',10),('zobo','Food court','Bakery & Drinks','Zobo drink',200,600,'food',5),('water','Food court','Bakery & Drinks','Bottled water',100,300,'food',2)
on conflict do nothing;
insert into public.items(category,name,description,price,stackable)
select 'market', g.name, 'Bought at Oasis City Market Square.', g.retail, true from public.mk_goods g
where g.kind='item' and not exists(select 1 from public.items i where i.name=g.name and i.category='market');
update public.mk_goods g set item_id=(select i.id from public.items i where i.name=g.name and i.category='market' limit 1) where g.item_id is null and g.kind='item';

insert into public.mk_stalls(id,kind,dept,label,rent,floor) values
 ('S01','stall','Food & groceries','Fresh vegetables',1800,0),('S02','stall','Food & groceries','Tomatoes & peppers',1800,0),('S03','stall','Food & groceries','Onions & ginger',1800,0),('S04','stall','Food & groceries','Rice & beans',1800,0),
 ('S05','stall','Food & groceries','Yam & potatoes',1800,0),('S06','stall','Food & groceries','Fruit stall',1800,0),('S07','stall','Food & groceries','Meat & fish',1800,0),('S08','stall','Food & groceries','Palm oil & spices',1800,0),
 ('S09','stall','Household & general','Frozen foods',2000,0),('S10','stall','Household & general','Kitchen utensils',2000,0),('S11','stall','Household & general','Plastics & buckets',2000,0),('S12','stall','Household & general','Cleaning supplies',2000,0),
 ('S13','stall','Clothing & fashion','Women''s clothing',2600,0),('S14','stall','Clothing & fashion','Men''s clothing',2600,0),
 ('S15','stall','Electronics','Mobile phones',3200,0),('S16','stall','Electronics','Computers',3200,0),('S17','stall','Electronics','Televisions',3200,0),('S18','stall','Electronics','Gaming gear',3200,0),('S19','stall','Electronics','Phone accessories',3200,0),('S20','stall','Electronics','Electrical appliances',3200,0),
 ('M01','unit','Pharmacy','Pharmacy',6500,0),('M02','unit','Cosmetics','Cosmetics',6000,0),('M03','unit','Barber shop','Barber shop',5000,0),('M04','unit','Hair salon','Hair salon',5500,0),
 ('M05','unit','Tailoring','Tailoring',5000,0),('M06','unit','Repairs','Repair workshop',5000,0),('M07','unit','Shoes','Shoes & sneakers',7000,1),('M08','unit','Bags','Bags',6500,1),
 ('M09','unit','Jewellery','Jewellery',9000,1),('M10','unit','Watches','Watches',8000,1),('M11','unit','Fabrics','Fabrics & Ankara',6000,1),('M12','unit','Hardware','Hardware & building materials',7500,1),
 ('F01','vendor','Food court','Amala Spot',0,0),('F02','vendor','Food court','Mama Put Kitchen',0,0),('F03','vendor','Food court','Suya Corner',0,0),('F04','vendor','Food court','Pepper Soup Hut',0,0),
 ('F05','vendor','Food court','Grill House',0,0),('F06','vendor','Food court','Shawarma Express',0,0),('F07','vendor','Food court','Quick Bites',0,0),('F08','vendor','Food court','Bakery & Drinks',0,0)
on conflict do nothing;
insert into public.mk_stalls(id,kind,dept,label,rent,floor,region)
select 'V'||id,kind,dept,label,case when kind='vendor' then 0 else (rent*7/10)::bigint end,floor,'village' from public.mk_stalls where region='city' on conflict do nothing;
update public.mk_stalls set buy_price=rent*180 where kind='unit' and buy_price is null;

-- market careers (same career machinery: role_apply, salary, XP ranks, shared shift + mission tables)
insert into public.rp_role_defs(role,rank_level,title,min_points,salary)
select r.role,k.rk,r.titles[k.rk+1],(array[0,40,150,400])[k.rk+1],(r.base*(array[1.0,1.8,3.2,5.0])[k.rk+1])::int
from (values
 ('mk_porter',array['Market Porter','Senior Porter','Loading Supervisor','Logistics Lead'],2200),
 ('mk_vendor',array['Vendor Assistant','Senior Vendor','Shop Supervisor','Master Trader'],2000),
 ('mk_security',array['Market Guard','Security Officer','Security Supervisor','Head of Market Security'],2600),
 ('mk_cleaner',array['Market Cleaner','Senior Cleaner','Sanitation Supervisor','Head of Sanitation'],1800),
 ('mk_clerk',array['Registry Clerk','Revenue Officer','Deputy Market Manager','Market Manager'],3000)
) as r(role,titles,base) cross join (values (0),(1),(2),(3)) as k(rk)
on conflict do nothing;
insert into public.air_missions(code,role,title,descr,min_minutes,reward,xp)
select m.role||'_'||x.s,m.role,case x.s when 'a' then m.ta else m.tb end,case x.s when 'a' then m.da else m.db end,case x.s when 'a' then 2 else 6 end,case x.s when 'a' then 1500 else 4000 end,case x.s when 'a' then 3 else 8 end
from (values
 ('mk_porter','Assist with loading trucks','Load crates onto a delivery truck.','Transport goods to a warehouse','Move pallets into Warehouse A.'),
 ('mk_vendor','Help a market trader','Arrange merchandise on a stall.','Restock a shop','Carry new stock to a shop unit.'),
 ('mk_security','Gate check','Check traders and visitors at the gate.','Patrol the market','Walk the aisles and parking.'),
 ('mk_cleaner','Clean a market section','Sweep one row of stalls.','Empty the waste points','Collect rubbish from the bins.'),
 ('mk_clerk','Register traders','Process trader permit paperwork.','Allocate stalls','Update the stall allocation board.')
) as m(role,ta,da,tb,db) cross join (values ('a'),('b')) as x(s)
on conflict do nothing;

-- ---------------------------------------------------------------- helpers
create or replace function public._mk_at(_pid uuid) returns void language plpgsql security definer stable set search_path='' as $$
declare s text:=coalesce(public._rp_slug(_pid),'');
begin if s not in ('michael-market-square','michael-market-admin','michael-market-mall','michael-market-food','village-market','village-market-admin','village-market-mall','village-market-food') then raise exception 'Go to a Market Square first.'; end if; end $$;
create or replace function public._mk_reg_of(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select case when coalesce(public._rp_slug(_pid),'') like 'village-%' then 'village' else 'city' end $$;
create or replace function public._mk_same(_pid uuid,_reg text) returns void language plpgsql security definer stable set search_path='' as $$
begin if public._mk_reg_of(_pid)<>_reg then raise exception 'That belongs to the other market. Go there first.'; end if; end $$;
create or replace function public._mk_mgr(_pid uuid) returns boolean language sql security definer stable set search_path='' as $$
  select public._is_admin_pid(_pid) or public._role_of(_pid,'mk_clerk')>=2 $$;
create or replace function public._mk_permit(_pid uuid,_kind text) returns boolean language sql security definer stable set search_path='' as $$
  select exists(select 1 from public.mk_permits where player_id=_pid and kind=_kind and expires_at>now()) $$;
create or replace function public._mk_log(_pid uuid,_kind text,_amt bigint,_note text) returns void language sql security definer set search_path='' as $$
  insert into public.mk_log(player_id,kind,amount,note) values(_pid,_kind,_amt,_note) $$;
create or replace function public._mk_profile_add(_pid uuid,_xp int,_rep int) returns void language sql security definer set search_path='' as $$
  insert into public.mk_profile(player_id,xp,rep) values(_pid,greatest(_xp,0),greatest(_rep,0)) on conflict(player_id) do update set xp=public.mk_profile.xp+greatest(_xp,0),rep=least(1000,public.mk_profile.rep+greatest(_rep,0)) $$;
create or replace function public._mk_give(_pid uuid,_g public.mk_goods,_qty int) returns text language plpgsql security definer set search_path='' as $$
declare n int;
begin
  if _g.kind in ('food','service') then
    if _g.hunger>0 then update public.players set hunger=least(100,hunger+_g.hunger*_qty) where id=_pid; end if;
    return case when _g.kind='food' then 'You enjoyed '||_g.name||'.' else _g.name||' done.' end;
  end if;
  update public.inventory set quantity=quantity+_qty,updated_at=now() where player_id=_pid and item_id=_g.item_id;
  get diagnostics n=row_count;
  if n=0 then insert into public.inventory(player_id,item_id,quantity) values(_pid,_g.item_id,_qty); end if;
  return 'Bought '||_qty||' x '||_g.name||'. It is in your inventory.';
end $$;

-- expire lapsed leases (stock returns to the market, cash is paid out to the former owner)
create or replace function public._mk_expire() returns void language plpgsql security definer set search_path='' as $$
declare s record;
begin
  for s in select * from public.mk_stalls where owner_id is not null and rented_until is not null and rented_until<now() and rented_until<>'infinity' for update loop
    if s.cash>0 then perform public._rp_credit(s.owner_id,s.cash); end if;
    delete from public.mk_stock where stall_id=s.id;
    update public.mk_stalls set owner_id=null,rented_until=null,biz_name=null,cash=0,assistant_id=null,last_tick=null where id=s.id;
  end loop;
end $$;

-- NPC customer sales since the last tick (at most 6 hours back). Customers pay from the city treasury, so revenue is bounded by the city economy.
create or replace function public._mk_tick(_id text) returns void language plpgsql security definer set search_path='' as $$
declare s public.mk_stalls; hrs numeric; r record; sold int; tot int:=0; earn bigint:=0; got bigint; net bigint; mult numeric; ratio numeric;
begin
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.owner_id is null then return; end if;
  hrs:=least(6,extract(epoch from now()-coalesce(s.last_tick,now()))/3600.0);
  if hrs<0.02 then return; end if;
  mult:=(1+s.rep/200.0)*case when s.assistant_id is not null then 1.25 else 1 end;
  for r in select k.good_code,k.qty,k.price,g.retail from public.mk_stock k join public.mk_goods g on g.code=k.good_code where k.stall_id=_id and k.qty>0 for update of k loop
    ratio:=least(3,r.retail::numeric/greatest(r.price,1));
    sold:=least(r.qty,floor(3*hrs*mult*power(ratio,1.6))::int);
    if sold>0 then update public.mk_stock set qty=qty-sold where stall_id=_id and good_code=r.good_code; earn:=earn+sold*r.price; tot:=tot+sold; end if;
  end loop;
  if earn>0 then
    got:=public._tre_take(earn); net:=got-got*5/100; perform public._treasury_add(got-net);
    update public.mk_stalls set cash=cash+net,rep=least(1000,rep+ceil(tot/8.0)::int),xp=xp+tot where id=_id;
    perform public._mk_profile_add(s.owner_id,ceil(tot/4.0)::int,ceil(tot/10.0)::int);
  end if;
  update public.mk_stalls set last_tick=now() where id=_id;
end $$;
revoke all on function public._mk_reg_of(uuid),public._mk_same(uuid,text),public._mk_at(uuid),public._mk_mgr(uuid),public._mk_permit(uuid,text),public._mk_log(uuid,text,bigint,text),public._mk_profile_add(uuid,int,int),
  public._mk_give(uuid,public.mk_goods,int),public._mk_expire(),public._mk_tick(text) from anon, authenticated, public;

-- ---------------------------------------------------------------- overview
create or replace function public.mk_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); ro record; sh record; bal bigint; r record;
begin
  perform public._mk_expire();
  for r in select id from public.mk_stalls where owner_id=me loop perform public._mk_tick(r.id); end loop;
  select balance into bal from public.players where id=me;
  select r2.role,r2.rank_level,r2.points,d.title,d.salary into ro from public.rp_roles r2 join public.rp_role_defs d on d.role=r2.role and d.rank_level=r2.rank_level where r2.player_id=me and r2.role like 'mk\_%';
  select * into sh from public.air_shifts where player_id=me and ended_at is null;
  return json_build_object(
   'balance',bal,'here',public._rp_slug(me),'manager',public._mk_mgr(me),'admin',public._is_admin_pid(me),
   'profile',coalesce((select json_build_object('xp',xp,'rep',rep) from public.mk_profile where player_id=me),json_build_object('xp',0,'rep',0)),
   'permits',(select coalesce(json_agg(json_build_object('kind',kind,'expires_at',expires_at)),'[]'::json) from public.mk_permits where player_id=me and expires_at>now()),
   'prices',json_build_object('trader',15000,'retailer',40000,'wholesaler',120000),
   'stalls',coalesce((select json_agg(json_build_object('id',s.id,'kind',s.kind,'dept',s.dept,'label',s.label,'rent',s.rent,'buy_price',s.buy_price,'floor',s.floor,'biz_name',s.biz_name,
        'region',s.region,'mine',s.owner_id=me,'vacant',s.owner_id is null,'owner',case when s.owner_id is null then null else public._rp_pname(s.owner_id) end,'rented_until',s.rented_until,'rep',s.rep,
        'assistant',case when s.assistant_id is null then null else public._rp_pname(s.assistant_id) end,'i_assist',s.assistant_id=me,
        'cash',case when s.owner_id=me then s.cash else null end,
        'stock',case when s.owner_id=me then (select coalesce(json_agg(json_build_object('good',k.good_code,'qty',k.qty,'price',k.price) order by k.good_code),'[]'::json) from public.mk_stock k where k.stall_id=s.id) else null end) order by s.id) from public.mk_stalls s where s.region=public._mk_reg_of(me) or s.owner_id=me),'[]'::json),
   'goods',coalesce((select json_agg(json_build_object('code',code,'dept',dept,'shop',shop,'name',name,'wholesale',wholesale,'retail',retail,'kind',kind) order by dept,name) from public.mk_goods),'[]'::json),
   'career',case when ro.role is null then null else json_build_object('role',ro.role,'title',ro.title,'rank',ro.rank_level,'points',ro.points,'salary',ro.salary,
     'next_points',(select min(min_points) from public.rp_role_defs where role=ro.role and rank_level>ro.rank_level and min_points is not null)) end,
   'on_shift',sh.id is not null and sh.role like 'mk\_%','shift_started',case when sh.role like 'mk\_%' then sh.started_at end,
   'missions',coalesce((select json_agg(json_build_object('code',m.code,'title',m.title,'descr',m.descr,'reward',m.reward,'xp',m.xp,'min_minutes',m.min_minutes,
        'done',exists(select 1 from public.air_mission_log l where l.shift_id=sh.id and l.mission_code=m.code)) order by m.code) from public.air_missions m where m.role=ro.role),'[]'::json),
   'careers',coalesce((select json_agg(json_build_object('role',role,'title',title,'salary',salary) order by role) from public.rp_role_defs where role like 'mk\_%' and min_points=0 and rank_level=0),'[]'::json),
   'orders',coalesce((select json_agg(json_build_object('id',o.id,'title',o.title,'dest',o.dest,'reward',o.reward,'xp',o.xp,'status',o.status,'mine',o.taken_by=me,'taken_at',o.taken_at) order by o.created_at)
        from public.mk_orders o where o.status='open' or (o.status='taken' and o.taken_by=me)),'[]'::json),
   'my_complaints',coalesce((select json_agg(c) from (select id,body,status,created_at from public.mk_complaints where player_id=me order by created_at desc limit 5) c),'[]'::json));
end $$;

-- ---------------------------------------------------------------- permits, leases
create or replace function public.mk_permit_buy(_kind text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); fee bigint; bal bigint;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._rp_cd(me,'mkpermit',2);
  fee:=case _kind when 'trader' then 15000 when 'retailer' then 40000 when 'wholesaler' then 120000 else null end;
  if fee is null then raise exception 'Unknown permit.'; end if;
  select balance into bal from public.players where id=me for update;
  if bal<fee then raise exception 'Not enough money. The permit costs ₦%.', fee; end if;
  update public.players set balance=balance-fee where id=me; perform public._treasury_add(fee);
  insert into public.mk_permits(player_id,kind,expires_at) values(me,_kind,now()+interval '7 days')
  on conflict(player_id,kind) do update set expires_at=greatest(public.mk_permits.expires_at,now())+interval '7 days';
  perform public._mk_log(me,'permit',fee,_kind);
  return json_build_object('ok',true,'message',initcap(_kind)||' permit valid for 7 days.');
end $$;

create or replace function public.mk_stall_rent(_id text,_days int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls; fee bigint; bal bigint; d int:=greatest(1,least(coalesce(_days,1),14)); mine int;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._rp_cd(me,'mkrent',2); perform public._mk_expire();
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.kind='vendor' then raise exception 'That space cannot be rented.'; end if;
  perform public._mk_same(me,s.region);
  if s.owner_id is not null and s.owner_id<>me then raise exception 'That space is already taken.'; end if;
  if not public._mk_permit(me,case when s.kind='unit' then 'retailer' else 'trader' end) then raise exception 'You need a valid % permit first.', case when s.kind='unit' then 'retailer' else 'trader' end; end if;
  if s.owner_id is null then select count(*) into mine from public.mk_stalls where owner_id=me and kind=s.kind and region=s.region; if mine>=(case s.kind when 'stall' then 2 else 1 end) then raise exception 'You already hold the maximum number of these spaces.'; end if; end if;
  if s.rented_until='infinity' then raise exception 'You own this unit outright.'; end if;
  fee:=s.rent*d; select balance into bal from public.players where id=me for update;
  if bal<fee then raise exception 'Not enough money. Rent is ₦%.', fee; end if;
  update public.players set balance=balance-fee where id=me; perform public._treasury_add(fee);
  update public.mk_stalls set owner_id=me,rented_until=greatest(coalesce(rented_until,now()),now())+make_interval(days=>d),last_tick=coalesce(last_tick,now()) where id=_id;
  perform public._mk_log(me,'rent',fee,_id||' x'||d);
  return json_build_object('ok',true,'message','Space '||_id||' is yours for '||d||' day(s).');
end $$;

create or replace function public.mk_unit_buy(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls; bal bigint;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._rp_cd(me,'mkrent',2); perform public._mk_expire();
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.kind<>'unit' or s.buy_price is null then raise exception 'That shop is not for sale.'; end if;
  perform public._mk_same(me,s.region);
  if s.owner_id is not null and not (s.owner_id=me and s.rented_until<>'infinity') then raise exception 'That shop is already taken.'; end if;
  if not public._mk_permit(me,'retailer') then raise exception 'You need a valid retailer permit first.'; end if;
  select balance into bal from public.players where id=me for update;
  if bal<s.buy_price then raise exception 'Not enough money. The price is ₦%.', s.buy_price; end if;
  update public.players set balance=balance-s.buy_price where id=me; perform public._treasury_add(s.buy_price);
  update public.mk_stalls set owner_id=me,rented_until='infinity',last_tick=coalesce(last_tick,now()) where id=_id;
  perform public._mk_log(me,'buy_unit',s.buy_price,_id);
  return json_build_object('ok',true,'message','You now own shop '||_id||'.');
end $$;

create or replace function public.mk_stall_release(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls;
begin
  perform public._mk_at(me); perform public._mk_tick(_id);
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.owner_id is distinct from me then raise exception 'That is not your space.'; end if;
  if s.cash>0 then perform public._rp_credit(me,s.cash); end if;
  delete from public.mk_stock where stall_id=_id;
  update public.mk_stalls set owner_id=null,rented_until=null,biz_name=null,cash=0,assistant_id=null,last_tick=null where id=_id;
  return json_build_object('ok',true,'message','You gave up '||_id||'. Your takings were paid out.');
end $$;

create or replace function public.mk_stall_rename(_id text,_name text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); n text:=btrim(coalesce(_name,''));
begin
  if length(n) not between 3 and 28 then raise exception 'Choose a name of 3 to 28 characters.'; end if;
  update public.mk_stalls set biz_name=n where id=_id and owner_id=me;
  if not found then raise exception 'That is not your space.'; end if;
  return json_build_object('ok',true,'message','Renamed to '||n||'.');
end $$;

-- ---------------------------------------------------------------- stock, prices, sales
create or replace function public.mk_stall_stock(_id text,_good text,_qty int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls; g public.mk_goods; q int:=coalesce(_qty,0); cost bigint; bal bigint; cur int; tot int;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._rp_cd(me,'mkstock',1);
  if q<1 or q>40 then raise exception 'Order 1 to 40 units at a time.'; end if;
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.owner_id is distinct from me then raise exception 'That is not your space.'; end if;
  perform public._mk_same(me,s.region);
  select * into g from public.mk_goods where code=_good;
  if not found or g.dept<>s.dept then raise exception 'That product does not belong in this shop.'; end if;
  if not public._mk_permit(me,'trader') and not public._mk_permit(me,'retailer') then raise exception 'You need a valid trader or retailer permit to order wholesale.'; end if;
  perform public._mk_tick(_id);
  select coalesce(sum(qty),0) into tot from public.mk_stock where stall_id=_id;
  select coalesce(qty,0) into cur from public.mk_stock where stall_id=_id and good_code=_good;
  if coalesce(cur,0)+q>80 or tot+q>240 then raise exception 'There is no room for that much stock.'; end if;
  cost:=(g.wholesale*q*case when public._mk_permit(me,'wholesaler') then 85 else 100 end/100)::bigint;
  select balance into bal from public.players where id=me for update;
  if bal<cost then raise exception 'Not enough money. This order costs ₦%.', cost; end if;
  update public.players set balance=balance-cost where id=me; perform public._treasury_add(cost);
  insert into public.mk_stock(stall_id,good_code,qty,price) values(_id,_good,q,g.retail)
  on conflict(stall_id,good_code) do update set qty=public.mk_stock.qty+q;
  if tot=0 then update public.mk_stalls set last_tick=now() where id=_id; end if;
  perform public._mk_profile_add(me,1,0); perform public._mk_log(me,'restock',cost,_id||' '||_good||' x'||q);
  return json_build_object('ok',true,'message','Delivered '||q||' x '||g.name||' for ₦'||cost||'.');
end $$;

create or replace function public.mk_stall_price(_id text,_good text,_price bigint) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); g public.mk_goods; n int;
begin
  select * into g from public.mk_goods where code=_good;
  if not found then raise exception 'Unknown product.'; end if;
  if _price is null or _price<g.retail*60/100 or _price>g.retail*250/100 then raise exception 'Price must be between ₦% and ₦%.', g.retail*60/100, g.retail*250/100; end if;
  perform public._mk_tick(_id);
  update public.mk_stock k set price=_price from public.mk_stalls s where k.stall_id=_id and k.good_code=_good and s.id=k.stall_id and s.owner_id=me;
  get diagnostics n=row_count; if n=0 then raise exception 'You do not stock that product.'; end if;
  return json_build_object('ok',true,'message','Price updated.');
end $$;

create or replace function public.mk_collect(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls; wage bigint:=0; pay bigint;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._mk_tick(_id);
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.owner_id is distinct from me then raise exception 'That is not your space.'; end if;
  perform public._mk_same(me,s.region);
  if s.cash<=0 then raise exception 'There are no takings to collect yet.'; end if;
  if s.assistant_id is not null then wage:=least(s.cash,700); perform public._rp_credit(s.assistant_id,wage); end if;
  pay:=s.cash-wage; perform public._rp_credit(me,pay);
  update public.mk_stalls set cash=0 where id=_id;
  perform public._mk_log(me,'collect',pay,_id);
  return json_build_object('ok',true,'message','Collected ₦'||pay||case when wage>0 then ' (assistant paid ₦'||wage||')' else '' end||'.');
end $$;

create or replace function public.mk_buy(_stall text,_good text,_qty int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls; g public.mk_goods; q int:=coalesce(_qty,0); k public.mk_stock; price bigint; total bigint; bal bigint; net bigint; msg text;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._rp_cd(me,'mkbuy',1);
  if q<1 or q>5 then raise exception 'Buy 1 to 5 at a time.'; end if;
  perform public._mk_expire();
  select * into s from public.mk_stalls where id=_stall;
  if not found then raise exception 'Unknown stall.'; end if;
  perform public._mk_same(me,s.region);
  select * into g from public.mk_goods where code=_good;
  if not found then raise exception 'Unknown product.'; end if;
  if s.owner_id=me then raise exception 'You cannot buy from your own shop.'; end if;
  if s.kind='vendor' then
    if g.dept<>'Food court' or g.shop is distinct from s.label then raise exception 'This vendor does not sell that.'; end if;
    price:=g.retail;
  elsif s.owner_id is null then
    if g.dept<>s.dept then raise exception 'This stall does not sell that.'; end if;
    price:=g.retail;
  else
    select * into k from public.mk_stock where stall_id=_stall and good_code=_good for update;
    if not found or k.qty<q then raise exception 'Not enough in stock.'; end if;
    price:=k.price;
  end if;
  total:=price*q;
  select balance into bal from public.players where id=me for update;
  if bal<total then raise exception 'Not enough money.'; end if;
  update public.players set balance=balance-total where id=me;
  if s.kind<>'vendor' and s.owner_id is not null then
    update public.mk_stock set qty=qty-q where stall_id=_stall and good_code=_good;
    net:=total-total*5/100; perform public._treasury_add(total-net);
    update public.mk_stalls set cash=cash+net,rep=least(1000,rep+q),xp=xp+q where id=_stall;
    perform public._mk_profile_add(s.owner_id,q,1);
  else perform public._treasury_add(total);
  end if;
  msg:=public._mk_give(me,g,q);
  perform public._mk_profile_add(me,1,0); perform public._mk_log(me,'buy',total,_stall||' '||_good||' x'||q);
  return json_build_object('ok',true,'message',msg);
end $$;

-- ---------------------------------------------------------------- shop assistants
create or replace function public.mk_assistant_apply(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls;
begin
  perform public._rp_free(me); perform public._mk_at(me);
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.owner_id is null or s.owner_id=me then raise exception 'You cannot assist at that shop.'; end if;
  perform public._mk_same(me,s.region);
  if s.assistant_id is not null then raise exception 'That shop already has an assistant.'; end if;
  if exists(select 1 from public.mk_stalls where assistant_id=me) then raise exception 'You already assist at another shop.'; end if;
  update public.mk_stalls set assistant_id=me where id=_id;
  return json_build_object('ok',true,'message','You are now the shop assistant at '||coalesce(s.biz_name,s.label)||'. You are paid when the owner collects takings.');
end $$;
create or replace function public.mk_assistant_end(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); n int;
begin
  update public.mk_stalls set assistant_id=null where id=_id and (owner_id=me or assistant_id=me);
  get diagnostics n=row_count; if n=0 then raise exception 'Nothing to change.'; end if;
  return json_build_object('ok',true,'message','The assistant position is now vacant.');
end $$;

-- ---------------------------------------------------------------- delivery orders (repeatable daily tasks)
create or replace function public._mk_orders_roll() returns void language plpgsql security definer set search_path='' as $$
declare n int; t text[]:=array['Deliver goods to a customer','Restock a shop','Purchase groceries for a customer','Transport goods to a warehouse','Help a market trader','Complete a wholesale order','Deliver food from the food court','Clean a market section','Assist with loading trucks','Complete a business transaction'];
        d text[]:=array['Stall S03','Shopping Mall M07','Food Court','Warehouse A','Stall S15','Warehouse B','Market Administration','Stall S09','Loading bay','Shopping Mall M02']; i int; r bigint;
begin
  delete from public.mk_orders where status='open' and created_at<now()-interval '3 hours';
  select count(*) into n from public.mk_orders where status='open';
  while n<6 loop
    i:=1+floor(random()*10)::int; r:=2500+floor(random()*13)*500;
    insert into public.mk_orders(title,dest,reward,xp,rep) values(t[i],d[i],r,3+(r/1500)::int,1+(r/4000)::int); n:=n+1;
  end loop;
end $$;
revoke all on function public._mk_orders_roll() from anon, authenticated, public;

create or replace function public.mk_orders_refresh() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin perform public._mk_orders_roll(); return json_build_object('ok',true); end $$;

create or replace function public.mk_order_take(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o public.mk_orders;
begin
  perform public._rp_free(me); perform public._mk_at(me); perform public._rp_cd(me,'mkorder',3);
  if exists(select 1 from public.mk_orders where taken_by=me and status='taken') then raise exception 'Finish your current delivery first.'; end if;
  select * into o from public.mk_orders where id=_id for update;
  if not found or o.status<>'open' then raise exception 'That order was already taken.'; end if;
  update public.mk_orders set status='taken',taken_by=me,taken_at=now() where id=_id;
  return json_build_object('ok',true,'message','Order accepted: '||o.title||' ('||o.dest||'). Deliver it at the market.');
end $$;

create or replace function public.mk_order_deliver(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o public.mk_orders; pay bigint;
begin
  perform public._rp_free(me); perform public._mk_at(me);
  select * into o from public.mk_orders where id=_id and taken_by=me for update;
  if not found or o.status<>'taken' then raise exception 'You have not taken that order.'; end if;
  if now()<o.taken_at+interval '45 seconds' then raise exception 'Keep working: you need about % more seconds.', ceil(extract(epoch from o.taken_at+interval '45 seconds'-now()))::int; end if;
  update public.mk_orders set status='done',done_at=now() where id=_id;
  pay:=public._tre_take(o.reward); if pay>0 then perform public._rp_credit(me,pay); end if;
  perform public._rp_points(me,o.xp); perform public._mk_profile_add(me,o.xp,o.rep); perform public._mk_log(me,'order',pay,o.title);
  return json_build_object('ok',true,'message','Delivered: ₦'||pay||', '||o.xp||' XP and market reputation.');
end $$;

-- ---------------------------------------------------------------- careers: shifts and missions (shared shift table)
create or replace function public.mk_shift_start() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r record;
begin
  perform public._rp_free(me); perform public._mk_at(me);
  select * into r from public.rp_roles where player_id=me and role like 'mk\_%';
  if not found then raise exception 'You are not market staff. Apply for a market job first.'; end if;
  perform public._rp_cd(me,'mkshift',60);
  insert into public.air_shifts(player_id,role) values(me,r.role);
  return json_build_object('ok',true,'message','Shift started. Complete missions, then end your shift to be paid.');
exception when unique_violation then raise exception 'You are already on shift.';
end $$;
create or replace function public.mk_shift_end() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.air_shifts; r record; mins int; v_xp int; v_pay bigint;
begin
  select * into s from public.air_shifts where player_id=me and ended_at is null and role like 'mk\_%' for update;
  if not found then raise exception 'You are not on a market shift.'; end if;
  mins:=least(60,floor(extract(epoch from now()-s.started_at)/60)::int);
  if mins<3 then raise exception 'A shift must run at least 3 minutes.'; end if;
  select * into r from public.rp_roles where player_id=me;
  v_xp:=least(20,mins/2); v_pay:=mins*110*(1+coalesce(r.rank_level,0));
  update public.air_shifts set ended_at=now(),minutes=mins,xp=v_xp,pay=v_pay where id=s.id;
  v_pay:=public._tre_take(v_pay); if v_pay>0 then perform public._rp_credit(me,v_pay); end if;
  perform public._rp_points(me,v_xp); perform public._mk_profile_add(me,v_xp,2);
  return json_build_object('ok',true,'pay',v_pay,'xp',v_xp,'message','Shift complete: ₦'||v_pay||' and '||v_xp||' XP.');
end $$;
create or replace function public.mk_mission_claim(_code text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.air_shifts; m public.air_missions; pay bigint;
begin
  perform public._rp_free(me); perform public._mk_at(me);
  select * into s from public.air_shifts where player_id=me and ended_at is null and role like 'mk\_%';
  if not found then raise exception 'Start a shift first.'; end if;
  select * into m from public.air_missions where code=_code and role=s.role;
  if not found then raise exception 'That mission is not part of your job.'; end if;
  if now()<s.started_at+make_interval(mins=>m.min_minutes) then raise exception 'Keep working: this mission needs % minutes on shift.', m.min_minutes; end if;
  insert into public.air_mission_log(player_id,shift_id,mission_code,reward,xp) values(me,s.id,m.code,m.reward,m.xp);
  pay:=public._tre_take(m.reward); if pay>0 then perform public._rp_credit(me,pay); end if;
  perform public._rp_points(me,m.xp); perform public._mk_profile_add(me,m.xp,2);
  return json_build_object('ok',true,'message','Mission complete: ₦'||pay||' and '||m.xp||' XP.');
exception when unique_violation then raise exception 'You already completed that mission this shift.';
end $$;

-- ---------------------------------------------------------------- complaints and manager tools
create or replace function public.mk_complaint(_body text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b text:=btrim(coalesce(_body,''));
begin
  perform public._rp_free(me); perform public._mk_at(me);
  if length(b)<5 or length(b)>400 then raise exception 'Describe the complaint in 5 to 400 characters.'; end if;
  perform public._rp_cd(me,'mkcomplaint',60);
  insert into public.mk_complaints(player_id,body) values(me,b);
  return json_build_object('ok',true,'message','Complaint filed. The market office will review it.');
end $$;
create or replace function public.mk_admin_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._mk_mgr(me) then raise exception 'Market managers only.'; end if;
  perform public._mk_expire();
  return json_build_object(
   'complaints',coalesce((select json_agg(x order by x.created_at desc) from (select c.id,c.body,c.status,c.created_at,public._rp_pname(c.player_id) as who from public.mk_complaints c order by (c.status='open') desc,c.created_at desc limit 25) x),'[]'::json),
   'stats',json_build_object('rented',(select count(*) from public.mk_stalls where owner_id is not null),'spaces',(select count(*) from public.mk_stalls where kind<>'vendor'),
     'revenue_7d',(select coalesce(sum(amount),0) from public.mk_log where kind in ('permit','rent','buy_unit') and created_at>now()-interval '7 days'),
     'permits',(select count(*) from public.mk_permits where expires_at>now())));
end $$;
create or replace function public.mk_complaint_resolve(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._mk_mgr(me) then raise exception 'Market managers only.'; end if;
  update public.mk_complaints set status='resolved',handled_by=me,closed_at=now() where id=_id and status='open';
  if not found then raise exception 'That complaint was already handled.'; end if;
  return json_build_object('ok',true,'message','Complaint resolved.');
end $$;
create or replace function public.mk_admin_set_rent(_id text,_rent bigint) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._mk_mgr(me) then raise exception 'Market managers only.'; end if;
  if _rent is null or _rent<500 or _rent>50000 then raise exception 'Rent must be between ₦500 and ₦50,000 a day.'; end if;
  update public.mk_stalls set rent=_rent where id=_id and kind<>'vendor';
  if not found then raise exception 'Unknown space.'; end if;
  return json_build_object('ok',true,'message','Rent for '||_id||' is now ₦'||_rent||' a day.');
end $$;
create or replace function public.mk_admin_evict(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls;
begin
  if not public._mk_mgr(me) then raise exception 'Market managers only.'; end if;
  select * into s from public.mk_stalls where id=_id for update;
  if not found or s.owner_id is null then raise exception 'That space is already vacant.'; end if;
  if s.cash>0 then perform public._rp_credit(s.owner_id,s.cash); end if;
  delete from public.mk_stock where stall_id=_id;
  update public.mk_stalls set owner_id=null,rented_until=null,biz_name=null,cash=0,assistant_id=null,last_tick=null where id=_id;
  perform public._mk_log(me,'evict',0,_id);
  return json_build_object('ok',true,'message','Space '||_id||' is vacant again. The owner was paid their takings.');
end $$;

do $$ declare f text; begin
  foreach f in array array['mk_overview()','mk_permit_buy(text)','mk_stall_rent(text,int)','mk_unit_buy(text)','mk_stall_release(text)','mk_stall_rename(text,text)','mk_stall_stock(text,text,int)','mk_stall_price(text,text,bigint)',
    'mk_collect(text)','mk_buy(text,text,int)','mk_assistant_apply(text)','mk_assistant_end(text)','mk_orders_refresh()','mk_order_take(uuid)','mk_order_deliver(uuid)','mk_shift_start()','mk_shift_end()','mk_mission_claim(text)',
    'mk_complaint(text)','mk_admin_overview()','mk_complaint_resolve(uuid)','mk_admin_set_rent(text,bigint)','mk_admin_evict(text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop; end $$;

-- ---------------------------------------------------------------- what a stall is selling (for buyers)
create or replace function public.mk_stall_view(_id text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.mk_stalls;
begin
  select * into s from public.mk_stalls where id=_id;
  if not found then raise exception 'Unknown stall.'; end if;
  return json_build_object('id',s.id,'label',s.label,'biz_name',s.biz_name,'owner',case when s.owner_id is null then null else public._rp_pname(s.owner_id) end,'mine',s.owner_id=me,'rep',s.rep,
    'items',case
      when s.kind='vendor' then (select coalesce(json_agg(json_build_object('good',g.code,'name',g.name,'qty',null,'price',g.retail) order by g.name),'[]'::json) from public.mk_goods g where g.dept='Food court' and g.shop=s.label)
      when s.owner_id is null then (select coalesce(json_agg(json_build_object('good',g.code,'name',g.name,'qty',null,'price',g.retail) order by g.name),'[]'::json) from public.mk_goods g where g.dept=s.dept)
      else (select coalesce(json_agg(json_build_object('good',k.good_code,'name',g.name,'qty',k.qty,'price',k.price) order by g.name),'[]'::json) from public.mk_stock k join public.mk_goods g on g.code=k.good_code where k.stall_id=s.id and k.qty>0) end);
end $$;
revoke all on function public.mk_stall_view(text) from public, anon;
grant execute on function public.mk_stall_view(text) to authenticated;
