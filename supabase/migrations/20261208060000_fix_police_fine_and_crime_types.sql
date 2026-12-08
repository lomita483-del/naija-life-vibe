-- police_fine passed a numeric to _rp_credit(uuid,bigint) (function does not exist) and crime_incidents rejected most crime kinds.
alter table public.crime_incidents drop constraint if exists crime_incidents_crime_type_check;
alter table public.crime_incidents add constraint crime_incidents_crime_type_check check (crime_type ~ '^[a-z0-9_]{2,40}$');

create or replace function public.police_fine(_target uuid, _amount bigint, _reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._role_of(me,'police'); cap bigint; amt bigint;
begin
  perform public._rp_free(me);
  if rk<0 then raise exception 'Only police officers can issue fines.'; end if;
  if _target=me then raise exception 'Not yourself.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then raise exception 'The suspect is not here with you.'; end if;
  perform public._rp_cd(me,'pfine',30);
  cap:=20000::bigint*(rk+1); amt:=least(greatest(_amount,1000),cap);
  perform public._rp_pay_treasury(_target,least(amt,(select balance from public.players where id=_target)),'police_fine');
  insert into public.rp_cases(defendant,officer,kind,title,fine,status,verdict) values(_target,me,'fine',left(coalesce(_reason,'Traffic / public order offence'),120),amt,'paid','Fine paid on the spot');
  perform public._rp_credit(me,round(amt*0.1)::bigint);
  perform public._rp_points(me,3);
  return json_build_object('ok',true,'fined',amt);
end $$;
