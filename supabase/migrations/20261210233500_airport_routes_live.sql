-- Opens real destinations and keeps a rolling flight schedule so the airport is live without an admin scheduling every flight.
insert into public.air_destinations(code, city, country, base_price, duration_min, enabled) values
 ('ABV','Abuja','Nigeria',45000,35,true),
 ('PHC','Port Harcourt','Nigeria',42000,30,true),
 ('KAN','Kano','Nigeria',48000,40,true),
 ('ENU','Enugu','Nigeria',40000,30,true),
 ('CBQ','Calabar','Nigeria',44000,35,true),
 ('ACC','Accra','Ghana',120000,60,true),
 ('DXB','Dubai','United Arab Emirates',650000,240,true),
 ('LHR','London','United Kingdom',900000,330,true)
on conflict (code) do update set enabled = true;

create or replace function public.air_ensure_schedule() returns json language plpgsql security definer set search_path = '' as $$
declare d record; slot timestamptz; k int; rc int; fno text; made int := 0; base timestamptz := date_trunc('hour', now());
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  -- flights every 2 hours for the next 24 hours, per open destination
  for d in select * from public.air_destinations where enabled loop
    for k in 0..12 loop
      slot := base + make_interval(hours => k * 2) - make_interval(hours => (extract(hour from base)::int % 2));
      if slot < now() - interval '30 minutes' then continue; end if;
      if exists (select 1 from public.air_flights f where f.dest_code = d.code and f.depart_at = slot) then continue; end if;
      fno := 'OA' || (100 + (abs(hashtext(d.code || slot::text)) % 900));
      insert into public.air_flights(flight_no, dest_code, depart_at, gate, price, capacity)
      values (fno, d.code, slot, chr(65 + abs(hashtext(d.code)) % 3) || (1 + abs(hashtext(d.code || 'g')) % 9), d.base_price, 60)
      on conflict (flight_no) do nothing;
      get diagnostics rc = row_count; made := made + rc;
    end loop;
  end loop;
  -- move flights through their stages by the clock (delays push everything later)
  update public.air_flights set status = 'departed' where status in ('scheduled','check_in','boarding','delayed') and depart_at + make_interval(mins => delay_min) < now();
  update public.air_flights set status = 'boarding' where status in ('scheduled','check_in') and depart_at + make_interval(mins => delay_min) - interval '15 minutes' <= now();
  update public.air_flights set status = 'check_in' where status = 'scheduled' and depart_at + make_interval(mins => delay_min) - interval '60 minutes' <= now();
  return json_build_object('ok', true);
end $$;
revoke all on function public.air_ensure_schedule() from public, anon;
grant execute on function public.air_ensure_schedule() to authenticated;
