-- One interior per player: rent OR buy a single interior. Whole-building purchase is retired.
create or replace function public._unit_has_any(_pid uuid) returns boolean
language sql stable security definer set search_path to '' as $f$
  select exists(select 1 from public.unit_interiors where owner_player_id=_pid and public._unit_active(mode,rent_until)) $f$;

create or replace function public.unit_rent_interior(_code text, _slot integer) returns json
language plpgsql security definer set search_path to '' as $f$
declare r record; u public.unit_interiors; price bigint;
begin
  select * into r from public._auction_player();
  if public._unit_has_any(r.pid) then raise exception 'You already have an interior. Players can rent or buy only one.'; end if;
  select * into u from public.unit_interiors where building_code=_code and slot=_slot for update;
  if not found then raise exception 'No such interior.'; end if;
  if public._unit_active(u.mode,u.rent_until) and u.owner_player_id is not null then raise exception 'That interior is already taken.'; end if;
  price:=public._unit_price(u.area,'rent');
  perform public._uni_pay(r.pid,r.uid,price,'unit_rent',json_build_object('building',_code,'slot',_slot)::jsonb);
  update public.unit_interiors set owner_player_id=r.pid,mode='rented',rent_until=now()+interval '30 days' where building_code=_code and slot=_slot;
  return json_build_object('ok',true,'message','You now rent interior '||_slot||' in '||_code||' for 30 days.');
end $f$;

create or replace function public.unit_buy_interior(_code text, _slot integer) returns json
language plpgsql security definer set search_path to '' as $f$
declare r record; u public.unit_interiors; price bigint;
begin
  select * into r from public._auction_player();
  if public._unit_has_any(r.pid) then raise exception 'You already have an interior. Players can rent or buy only one.'; end if;
  select * into u from public.unit_interiors where building_code=_code and slot=_slot for update;
  if not found then raise exception 'No such interior.'; end if;
  if public._unit_active(u.mode,u.rent_until) and u.owner_player_id is not null then raise exception 'That interior is already taken.'; end if;
  price:=public._unit_price(u.area,'buy')/5;
  perform public._uni_pay(r.pid,r.uid,price,'unit_buy',json_build_object('building',_code,'slot',_slot)::jsonb);
  update public.unit_interiors set owner_player_id=r.pid,mode='owned',rent_until=null where building_code=_code and slot=_slot;
  return json_build_object('ok',true,'message','You bought interior '||_slot||' in '||_code||'.');
end $f$;

create or replace function public.unit_buy_building(_code text) returns json
language plpgsql security definer set search_path to '' as $f$
begin raise exception 'Whole buildings are no longer for sale. Rent or buy a single interior.'; end $f$;

revoke all on function public.unit_buy_interior(text,integer), public._unit_has_any(uuid) from public, anon;
grant execute on function public.unit_buy_interior(text,integer) to authenticated;
