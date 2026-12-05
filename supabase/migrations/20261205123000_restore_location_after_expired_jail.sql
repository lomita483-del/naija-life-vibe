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
  elsif old.jail_return_location_id is not null
        and new.jail_until is null
        and new.location_id is not distinct from old.location_id then
    new.location_id := old.jail_return_location_id;
    new.jail_return_location_id := null;
  elsif new.jail_until is not null and new.jail_until > now() then
    if v_station is null then raise exception 'Police Station location is missing.'; end if;
    if new.location_id is distinct from v_station then
      raise exception 'A jailed player must be transferred to the Police Station.';
    end if;
  end if;
  return new;
end $$;