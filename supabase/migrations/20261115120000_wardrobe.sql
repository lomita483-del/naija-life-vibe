-- Wardrobe: real clothing items players buy at the boutique and wear from their wardrobe.
alter table public.players add column if not exists worn jsonb not null default '{}'::jsonb;
create table if not exists public.clothing_catalog (
  id text primary key, name text not null, slot text not null check (slot in ('top','bottom','dress','shoes','outer')),
  price bigint not null check (price>=0), gender text not null default 'u' check (gender in ('u','m','f')), enabled boolean not null default true);
create table if not exists public.player_wardrobe (
  player_id uuid not null references public.players(id) on delete cascade,
  item_id text not null references public.clothing_catalog(id),
  acquired_at timestamptz not null default now(), primary key (player_id,item_id));
alter table public.clothing_catalog enable row level security;
alter table public.player_wardrobe enable row level security;
insert into public.clothing_catalog(id,name,slot,price,gender) values
 ('top_tee_white','White Tee','top',4500,'u'),
 ('top_tee_black','Black Tee','top',4500,'u'),
 ('top_tee_navy','Navy Tee','top',4500,'u'),
 ('top_tee_red','Red Tee','top',4500,'u'),
 ('top_tee_forest','Forest Tee','top',4500,'u'),
 ('top_tee_mustard','Mustard Tee','top',4500,'u'),
 ('top_tee_navy_stripe','Navy Stripe Tee','top',4500,'u'),
 ('top_tee_black_stripe','Black Stripe Tee','top',4500,'u'),
 ('top_tee_ankara_sun','Ankara Sun Tee','top',4500,'u'),
 ('top_tee_ankara_royal','Ankara Royal Tee','top',4500,'u'),
 ('top_tee_ankara_green','Ankara Green Tee','top',4500,'u'),
 ('top_tank_white','White Tank Top','top',3500,'u'),
 ('top_tank_black','Black Tank Top','top',3500,'u'),
 ('top_tank_navy','Navy Tank Top','top',3500,'u'),
 ('top_tank_red','Red Tank Top','top',3500,'u'),
 ('top_long_white','White Long Sleeve','top',7000,'u'),
 ('top_long_black','Black Long Sleeve','top',7000,'u'),
 ('top_long_navy','Navy Long Sleeve','top',7000,'u'),
 ('top_long_red','Red Long Sleeve','top',7000,'u'),
 ('top_long_forest','Forest Long Sleeve','top',7000,'u'),
 ('top_long_navy_stripe','Navy Stripe Long Sleeve','top',7000,'u'),
 ('top_hoodie_grey','Grey Hoodie','top',14000,'u'),
 ('top_hoodie_black','Black Hoodie','top',14000,'u'),
 ('top_hoodie_wine','Wine Hoodie','top',14000,'u'),
 ('top_hoodie_sky','Sky Hoodie','top',14000,'u'),
 ('top_crop_white','White Crop Top','top',6000,'f'),
 ('top_crop_black','Black Crop Top','top',6000,'f'),
 ('top_crop_navy','Navy Crop Top','top',6000,'f'),
 ('top_crop_red','Red Crop Top','top',6000,'f'),
 ('top_crop_ankara_sun','Ankara Sun Crop Top','top',6000,'f'),
 ('top_crop_ankara_royal','Ankara Royal Crop Top','top',6000,'f'),
 ('top_polo_white','White Polo Shirt','top',8000,'u'),
 ('top_polo_navy','Navy Polo Shirt','top',8000,'u'),
 ('top_polo_green','Green Polo Shirt','top',8000,'u'),
 ('bottom_jeans_blue','Blue Jeans','bottom',9000,'u'),
 ('bottom_jeans_dark','Dark Jeans','bottom',9000,'u'),
 ('bottom_jeans_black','Black Jeans','bottom',9000,'u'),
 ('bottom_jeans_grey','Grey Jeans','bottom',9000,'u'),
 ('bottom_chinos_khaki','Khaki Chinos','bottom',10000,'u'),
 ('bottom_chinos_navy','Navy Chinos','bottom',10000,'u'),
 ('bottom_chinos_black','Black Chinos','bottom',10000,'u'),
 ('bottom_chinos_olive','Olive Chinos','bottom',10000,'u'),
 ('bottom_shorts_denim','Denim Shorts','bottom',5500,'u'),
 ('bottom_shorts_black','Black Shorts','bottom',5500,'u'),
 ('bottom_shorts_khaki','Khaki Shorts','bottom',5500,'u'),
 ('bottom_joggers_grey','Grey Joggers','bottom',8000,'u'),
 ('bottom_joggers_black','Black Joggers','bottom',8000,'u'),
 ('bottom_joggers_navy','Navy Joggers','bottom',8000,'u'),
 ('bottom_skirt_black','Black Mini Skirt','bottom',7000,'f'),
 ('bottom_skirt_red','Red Mini Skirt','bottom',7000,'f'),
 ('bottom_skirt_denim','Denim Mini Skirt','bottom',7000,'f'),
 ('bottom_skirt_ankara_sun','Ankara Sun Mini Skirt','bottom',7000,'f'),
 ('bottom_skirt_ankara_royal','Ankara Royal Mini Skirt','bottom',7000,'f'),
 ('bottom_longskirt_black','Black Midi Skirt','bottom',9500,'f'),
 ('bottom_longskirt_cream','Cream Midi Skirt','bottom',9500,'f'),
 ('bottom_longskirt_forest','Forest Midi Skirt','bottom',9500,'f'),
 ('bottom_longskirt_ankara_green','Ankara Green Midi Skirt','bottom',9500,'f'),
 ('dress_dress_red','Red Dress','dress',18000,'f'),
 ('dress_dress_black','Black Dress','dress',18000,'f'),
 ('dress_dress_emerald','Emerald Dress','dress',18000,'f'),
 ('dress_dress_ankara_sun','Ankara Sun Dress','dress',18000,'f'),
 ('dress_dress_ankara_royal','Ankara Royal Dress','dress',18000,'f'),
 ('shoes_sneakers_white','White Sneakers','shoes',12000,'u'),
 ('shoes_sneakers_black','Black Sneakers','shoes',12000,'u'),
 ('shoes_sneakers_red','Red Sneakers','shoes',12000,'u'),
 ('shoes_boots_brown','Brown Boots','shoes',20000,'u'),
 ('shoes_boots_black','Black Boots','shoes',20000,'u'),
 ('shoes_slides_black','Black Slides','shoes',4000,'u'),
 ('shoes_slides_white','White Slides','shoes',4000,'u'),
 ('outer_jacket_black','Black Jacket','outer',25000,'u'),
 ('outer_jacket_denim','Denim Jacket','outer',25000,'u'),
 ('outer_jacket_olive','Olive Jacket','outer',25000,'u'),
 ('outer_blazer_black','Black Blazer','outer',30000,'u'),
 ('outer_blazer_navy','Navy Blazer','outer',30000,'u'),
 ('outer_blazer_grey','Grey Blazer','outer',30000,'u')
on conflict (id) do update set name=excluded.name,slot=excluded.slot,price=excluded.price,gender=excluded.gender;

create or replace function public.wardrobe_catalog() returns json
language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',id,'name',name,'slot',slot,'price',price,'gender',gender) order by slot,price,id),'[]'::json) from public.clothing_catalog where enabled $$;

create or replace function public.wardrobe_mine() returns json
language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then return json_build_object('owned','[]'::json,'worn','{}'::json); end if;
  return json_build_object(
    'owned',coalesce((select json_agg(item_id order by acquired_at) from public.player_wardrobe where player_id=me),'[]'::json),
    'worn',coalesce((select worn from public.players where id=me),'{}'::jsonb));
end $$;

create or replace function public.wardrobe_buy(_item text) returns json
language plpgsql security definer set search_path='' as $$
declare r record; c public.clothing_catalog; pg text;
begin
  select * into r from public._player_at('michael-boutique');
  select * into c from public.clothing_catalog where id=_item and enabled;
  if not found then raise exception 'That item is not available.'; end if;
  select gender into pg from public.players where id=r.pid;
  if c.gender<>'u' and pg is not null and ((c.gender='f' and pg not in ('female','woman')) or (c.gender='m' and pg in ('female','woman'))) then
    raise exception 'That item is not in your size range.'; end if;
  if exists(select 1 from public.player_wardrobe where player_id=r.pid and item_id=c.id) then raise exception 'You already own that.'; end if;
  perform public._uni_pay(r.pid,r.uid,c.price,'clothing',json_build_object('item',c.id)::jsonb);
  insert into public.player_wardrobe(player_id,item_id) values(r.pid,c.id);
  return json_build_object('ok',true,'message','Bought '||c.name||'. It is in your wardrobe.');
end $$;

create or replace function public.wardrobe_wear(_slot text,_item text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me(); c public.clothing_catalog; w jsonb;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if _slot not in ('top','bottom','dress','shoes','outer') then raise exception 'Unknown slot.'; end if;
  select worn into w from public.players where id=me for update;
  w:=coalesce(w,'{}'::jsonb);
  if _item is null or _item in ('','default') then w:=w-_slot;
  elsif _item='none' then w:=jsonb_set(w,array[_slot],'"none"');
  else
    select * into c from public.clothing_catalog where id=_item and slot=_slot;
    if not found then raise exception 'Unknown item.'; end if;
    if not exists(select 1 from public.player_wardrobe where player_id=me and item_id=_item) then raise exception 'You do not own that yet.'; end if;
    w:=jsonb_set(w,array[_slot],to_jsonb(_item));
    if _slot='dress' then w:=w-'top'-'bottom'; elsif _slot in ('top','bottom') then w:=w-'dress'; end if;
  end if;
  update public.players set worn=w where id=me;
  return json_build_object('ok',true,'worn',w);
end $$;

revoke all on function public.wardrobe_catalog(),public.wardrobe_mine(),public.wardrobe_buy(text),public.wardrobe_wear(text,text) from public,anon;
grant execute on function public.wardrobe_catalog(),public.wardrobe_mine(),public.wardrobe_buy(text),public.wardrobe_wear(text,text) to authenticated;
