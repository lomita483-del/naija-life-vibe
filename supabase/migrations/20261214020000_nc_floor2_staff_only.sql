-- Floor 2 is still under construction: only game admins may ride to it.
create or replace function public.nc_elevator(_floor int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); staff boolean := public._is_game_admin(); t json; c public.nc_config;
begin
  select * into c from public.nc_config where id = 1;
  if _floor = 0 then return json_build_object('ok', true, 'floor', 0); end if;
  if _floor = 2 then
    if not staff then raise exception 'Floor 2 is under construction and closed to visitors.'; end if;
    return json_build_object('ok', true, 'floor', 2);
  end if;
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
      raise exception 'You need a valid club ticket. Buy one at the club reception.';
    end if;
  end if;
  insert into public.nc_visits(player_id, floor) values (me, 3);
  return json_build_object('ok', true, 'floor', 3, 'vip', staff or coalesce((t->>'vip')::boolean, false));
end $$;
revoke all on function public.nc_elevator(int) from public, anon;
grant execute on function public.nc_elevator(int) to authenticated;
