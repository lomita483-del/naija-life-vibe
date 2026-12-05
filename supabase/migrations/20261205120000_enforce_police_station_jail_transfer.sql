-- Enforce physical incarceration inside the existing Michael City Police Station.
alter table public.players
  add column if not exists jail_return_location_id uuid references public.locations(id) on delete set null;

-- Move existing active sentences before installing the movement guard.
do $$
declare v_station uuid;
begin
  select id into v_station from public.locations where slug='michael-police-station' limit 1;
  if v_station is not null then
    update public.players
       set jail_return_location_id=coalesce(jail_return_location_id, location_id),
           location_id=v_station
     where jail_until > now() and location_id is distinct from v_station;
  end if;
end $$;

create or replace function public.guard_player_jail_location()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_station uuid;
begin
  select id into v_station from public.locations where slug='michael-police-station' limit 1;
  if old.jail_until is not null and old.jail_until > now() then
    if new.jail_until is not null and new.jail_until > now() then
      if new.location_id is distinct from old.location_id then
        raise exception 'You are serving a sentence inside the Police Station.';
      end if;
    elsif new.jail_until is null or new.jail_until <= now() then
      new.location_id := coalesce(old.jail_return_location_id, new.location_id);
      new.jail_return_location_id := null;
    end if;
  elsif new.jail_until is not null and new.jail_until > now() then
    if v_station is null then raise exception 'Police Station location is missing.'; end if;
    if new.location_id is distinct from v_station then
      raise exception 'A jailed player must be transferred to the Police Station.';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_guard_player_jail_location on public.players;
create trigger trg_guard_player_jail_location
before update of location_id, jail_until on public.players
for each row execute function public.guard_player_jail_location();

create or replace function public.police_arrest(_target uuid,_minutes integer,_reason text)
returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rk int:=public._role_of(me,'police'); w int; mins int; fine bigint; v_station uuid;
begin
  perform public._rp_free(me);
  if rk<0 then raise exception 'Only police officers can arrest.'; end if;
  if _target=me then raise exception 'Not yourself.'; end if;
  if (select location_id from public.players where id=me) is distinct from (select location_id from public.players where id=_target) then
    raise exception 'The suspect is not here with you.';
  end if;
  select id into v_station from public.locations where slug='michael-police-station' limit 1;
  if v_station is null then raise exception 'Police Station location is missing.'; end if;
  select coalesce(wanted_level,0) into w from public.players where id=_target for update;
  if w<=0 then raise exception 'That person is not wanted. File a report first or wait for evidence.'; end if;
  perform public._rp_cd(me,'arrest',60);
  mins:=least(greatest(_minutes,3),10+rk*10,40);
  fine:=round(w*30000*public._rp_policy('fine_multiplier',100)/100.0);
  update public.players set jail_return_location_id=location_id,location_id=v_station,
    jail_until=now()+make_interval(mins=>mins),wanted_level=0 where id=_target;
  insert into public.rp_cases(defendant,officer,kind,title,description,category,fine,jail_minutes,status,court_state)
    values(_target,me,'arrest',left(coalesce(_reason,'Arrested on suspicion'),120),left(coalesce(_reason,''),600),'criminal',fine,mins,'open','filed');
  perform public._rp_credit(me,5000); perform public._rp_points(me,10);
  return json_build_object('ok',true,'jail_minutes',mins,'case_fine',fine,'station_location_id',v_station);
end $$;

create or replace function public.police_release(_target uuid)
returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._role_of(me,'police')<2 and not public._office(me,'minister_police') and not public._is_admin_pid(me) then
    raise exception 'Only an Inspector or above can release suspects.';
  end if;
  update public.players set jail_until=null where id=_target;
  update public.rp_cases set status='dismissed',verdict='Released by police',ruled_at=now()
   where defendant=_target and status='open';
end $$;

create or replace function public.sync_jail_state()
returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record;
begin
  select jail_until,jail_return_location_id,location_id into p from public.players where id=me for update;
  if p.jail_until is not null and p.jail_until<=now() then
    update public.players set jail_until=null where id=me;
  end if;
  select jail_until,jail_return_location_id,location_id into p from public.players where id=me;
  return json_build_object('jailed',p.jail_until is not null and p.jail_until>now(),'jail_until',p.jail_until,'location_id',p.location_id);
end $$;
grant execute on function public.sync_jail_state() to authenticated;
