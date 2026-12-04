-- Mission progress (walking, driving, punches, moves) is counted on the device and cannot be fully proven server-side.
-- Harden the claim: delivery stays verified against street_deliveries, and every claim needs a plausible amount of play time
-- (account age, and a gap since the previous claim) so a script cannot claim everything in one burst.
create or replace function public.mission_claim(_mission text)
returns json language plpgsql security definer set search_path = '' as $$
declare pid uuid; pay bigint; done integer; born timestamptz; lastc timestamptz; need int;
begin
  select id, created_at into pid, born from public.players where user_id = (select auth.uid()) for update;
  if pid is null then raise exception 'Player not found'; end if;
  pay := case _mission when 'walk' then 1500 when 'deliver3' then 6000 when 'fighter' then 3000 when 'driver' then 4000 when 'acrobat' then 2000 else null end;
  if pay is null then raise exception 'Unknown mission'; end if;
  if _mission = 'deliver3' then
    select coalesce(total_done, 0) into done from public.street_deliveries where player_id = pid;
    if coalesce(done, 0) < 3 then raise exception 'Finish 3 deliveries first.'; end if;
  else
    need := case _mission when 'walk' then 100 when 'driver' then 120 when 'fighter' then 60 else 45 end;
    select max(claimed_at) into lastc from public.mission_claims where player_id = pid;
    if now() - born < make_interval(secs => need) or (lastc is not null and now() - lastc < interval '45 seconds') then
      raise exception 'Keep playing a little longer before claiming this reward.';
    end if;
  end if;
  insert into public.mission_claims(player_id, mission_id) values (pid, _mission);
  update public.players set balance = balance + pay, updated_at = now() where id = pid;
  return json_build_object('pay', pay);
exception when unique_violation then raise exception 'Mission reward already claimed.';
end $$;
