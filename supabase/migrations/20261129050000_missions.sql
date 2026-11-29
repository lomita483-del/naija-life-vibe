-- One-time mission rewards. Rewards are fixed on the server; the delivery mission is verified against street_deliveries.
create table if not exists public.mission_claims (
  player_id uuid not null references public.players(id) on delete cascade,
  mission_id text not null,
  claimed_at timestamptz not null default now(),
  primary key (player_id, mission_id)
);
alter table public.mission_claims enable row level security;

create or replace function public.mission_claim(_mission text)
returns json language plpgsql security definer set search_path = public as $$
declare pid uuid; pay bigint; done integer;
begin
  select id into pid from public.players where user_id = auth.uid() for update;
  if pid is null then raise exception 'Player not found'; end if;
  pay := case _mission when 'walk' then 1500 when 'deliver3' then 6000 when 'fighter' then 3000 when 'driver' then 4000 when 'acrobat' then 2000 else null end;
  if pay is null then raise exception 'Unknown mission'; end if;
  if _mission = 'deliver3' then
    select coalesce(total_done, 0) into done from public.street_deliveries where player_id = pid;
    if coalesce(done, 0) < 3 then raise exception 'Finish 3 deliveries first.'; end if;
  end if;
  insert into public.mission_claims(player_id, mission_id) values (pid, _mission);
  update public.players set balance = balance + pay, updated_at = now() where id = pid;
  return json_build_object('pay', pay);
exception when unique_violation then raise exception 'Mission reward already claimed.';
end $$;
revoke all on function public.mission_claim(text) from public;
grant execute on function public.mission_claim(text) to authenticated;

create or replace function public.mission_claimed()
returns setof text language sql security definer set search_path = public as $$
  select mission_id from public.mission_claims where player_id = (select id from public.players where user_id = auth.uid())
$$;
revoke all on function public.mission_claimed() from public;
grant execute on function public.mission_claimed() to authenticated;
