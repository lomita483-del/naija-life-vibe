-- Owned furniture: store/place, sell at 60%; clearer catalogue names.
alter table public.player_furniture add column if not exists stored boolean not null default false;

create or replace function public.furniture_mine() returns json language plpgsql security definer set search_path='' as $f$
begin
  return coalesce((select json_agg(json_build_object('id',f.id,'item_id',f.item_id,'stored',f.stored) order by f.created_at) from public.player_furniture f where f.player_id=public._unit_me()),'[]'::json);
end $f$;

create or replace function public.furniture_set_stored(_id uuid, _stored boolean) returns void language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  update public.player_furniture set stored=_stored where id=_id and player_id=me;
  if not found then raise exception 'You do not own that item.'; end if;
end $f$;

create or replace function public.furniture_sell(_id uuid) returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me(); it text; pr bigint; refund bigint; nm text;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select f.item_id into it from public.player_furniture f where f.id=_id and f.player_id=me for update;
  if it is null then raise exception 'You do not own that item.'; end if;
  select c.price,c.name into pr,nm from public.furniture_catalog c where c.id=it;
  refund:=floor(coalesce(pr,0)*0.6)::bigint;
  delete from public.player_furniture where id=_id;
  perform public._credit(me,(select auth.uid()),refund,'furniture_sale',json_build_object('item',it)::jsonb);
  return json_build_object('ok',true,'refund',refund,'message','Sold '||coalesce(nm,'item')||' for ₦'||refund||' (60% of the price).');
end $f$;

revoke all on function public.furniture_set_stored(uuid,boolean), public.furniture_sell(uuid) from public, anon;
grant execute on function public.furniture_set_stored(uuid,boolean), public.furniture_sell(uuid) to authenticated;

-- names
update public.furniture_catalog set name = case id
 when 'imp_hh_pc' then 'Desktop PC' when 'imp_hosp_iv_stand' then 'IV Drip Stand' when 'imp_hosp_lamp_bedhead' then 'Bedhead Lamp'
 when 'imp_rar_vaselamp' then 'Vase Lamp' when 'imp_hh_hoover' then 'Vacuum Cleaner' when 'imp_hh_bin' then 'Waste Bin'
 when 'imp_pk1_trash_can' then 'Trash Can' when 'imp_hh_cupboard_sink' then 'Sink Cabinet' when 'imp_rar_big_mouse' then 'Large Computer Mouse'
 when 'imp_rar_small_mouse' then 'Small Computer Mouse' when 'imp_hh_kitchen_roll' then 'Kitchen Paper Roll' when 'imp_hh_toilet_rolls' then 'Toilet Rolls (Stack)'
 when 'imp_hh_toilet_roll_holder' then 'Toilet Roll Holder' when 'imp_rar_larger_case' then 'Large Storage Case' when 'imp_rar_dark_case' then 'Dark Storage Case'
 when 'imp_hh_drawer_a' then 'Chest of Drawers (Style A)' when 'imp_hh_drawer_b' then 'Chest of Drawers (Style B)'
 else name end where id like 'imp\_%';
update public.furniture_catalog set name = regexp_replace(name,'^Console ([A-D])$','Game Console (Style \1)') where id like 'imp\_hh\_console%';
update public.furniture_catalog set name = regexp_replace(name,'^Tv ([A-D])$','Flat-screen TV (Style \1)') where id like 'imp\_hh\_tv%';
update public.furniture_catalog set name = regexp_replace(name,'^Cupboard ([A-F])$','Kitchen Cupboard (Style \1)') where id like 'imp\_hh\_cupboard\_%' and name ~ '^Cupboard [A-F]$';
update public.furniture_catalog set name = regexp_replace(name,'^(Sofa|Chair|Table|Shelf|Lamp|Mirror|Plant|Radiator|Safe|Fridge|Carpet|Wall Shelf|Rounded Table) ([A-F])$','\1 (Style \2)') where id like 'imp\_hh\_%' and name ~ '^(Sofa|Chair|Table|Shelf|Lamp|Mirror|Plant|Radiator|Safe|Fridge|Carpet|Wall Shelf|Rounded Table) [A-F]$';
update public.furniture_catalog set name = regexp_replace(name,'^Books ([AB])$','Books (Set \1)') where id like 'imp\_hh\_books%';
update public.furniture_catalog set name = replace(replace(replace(name,'Standart','Standard'),'L Shaped','L-Shaped'),'Iv ','IV ') where id like 'imp\_%';
-- disambiguate names still duplicated (same name + category) by source pack
update public.furniture_catalog c set name = c.name || case when c.id like 'imp\_hh\_%' then ' (Modern)' when c.id like 'imp\_pk1\_%' then ' (Classic)' when c.id like 'imp\_rar\_%' then ' (Loft)' else '' end
 where c.id like 'imp\_%' and exists (select 1 from public.furniture_catalog d where d.id<>c.id and d.name=c.name);
