-- Licences are issued at Government House (the separate licence centre is retired).
create or replace function public.license_buy(_kind text) returns json
language plpgsql security definer set search_path to '' as $f$
declare me uuid:=public._rp_me(); price bigint;
begin
  if coalesce(public._rp_slug(me),'') not in ('michael-government','michael-license-center') then
    raise exception 'You must be at Government House to do that.';
  end if;
  perform public._rp_prof(me);
  price:=case _kind when 'driver' then 25000 when 'business' then 75000 when 'hawker' then 5000 when 'voter_card' then 0 else null end;
  if price is null then raise exception 'Unknown licence.'; end if;
  if _kind=any((select licenses from public.rp_profile where player_id=me)) then raise exception 'You already have this licence.'; end if;
  if price>0 then perform public._rp_pay_treasury(me,price,'license'); end if;
  update public.rp_profile set licenses=array_append(licenses,_kind) where player_id=me;
  return json_build_object('ok',true,'paid',price);
end $f$;
revoke all on function public.license_buy(text) from public, anon;
grant execute on function public.license_buy(text) to authenticated;
update public.players set location_id=(select id from public.locations where slug='michael-government')
 where location_id=(select id from public.locations where slug='michael-license-center');
update public.locations set enabled=false where slug='michael-license-center';
