-- Harden the Michael City travel guard against null-location and first-spawn bypasses.
create or replace function public.guard_michael_city_location_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_city text;
  v_new_city text;
begin
  if old.location_id is not distinct from new.location_id then
    return new;
  end if;

  if old.location_id is not null then
    select coalesce(city_id,'oasis') into v_old_city
    from public.locations where id=old.location_id;
  end if;

  if new.location_id is null then
    if v_old_city='michael_city' then
      raise exception 'Book a return Flight, Intercity Transit or Train before leaving Michael City';
    end if;
    return new;
  end if;

  select coalesce(city_id,'oasis') into v_new_city
  from public.locations where id=new.location_id;

  if old.location_id is null then
    if v_new_city='michael_city' then
      raise exception 'Start in Oasis City, then book a ticket to enter Michael City';
    end if;
    return new;
  end if;

  if v_old_city is null or v_new_city is null then return new; end if;
  if v_old_city<>v_new_city and (v_old_city='michael_city' or v_new_city='michael_city') then
    if not exists (
      select 1 from public.city_transport_bookings b
      where b.player_id=new.id
        and b.origin_city_id=v_old_city
        and b.destination_city_id=v_new_city
        and b.status='arrived'
        and b.created_at>=now()-interval '5 minutes'
    ) then
      raise exception 'Book a Flight, Intercity Transit or Train ticket to enter or leave Michael City';
    end if;
  end if;
  return new;
end;
$$;
