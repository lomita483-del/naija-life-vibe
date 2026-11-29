-- Street deliveries (GTA-style side job): the client picks a drop-off and walks/drives there; the server pays, rate-limited and capped.
create table if not exists public.street_deliveries (
  player_id uuid primary key references public.players(id) on delete cascade,
  last_paid_at timestamptz not null default now(),
  total_done integer not null default 0
);
alter table public.street_deliveries enable row level security;

create or replace function public.street_delivery_complete(_distance numeric)
returns json language plpgsql security definer set search_path = public as $$
declare pid uuid; last_at timestamptz; pay bigint;
begin
  select id into pid from public.players where user_id = auth.uid() for update;
  if pid is null then raise exception 'Player not found'; end if;
  select last_paid_at into last_at from public.street_deliveries where player_id = pid;
  if last_at is not null and now() - last_at < interval '25 seconds' then raise exception 'Too fast - wait a moment before the next delivery.'; end if;
  pay := least(6000, 700 + greatest(0, least(_distance, 400)) * 14)::bigint;
  update public.players set balance = balance + pay, updated_at = now() where id = pid;
  insert into public.street_deliveries(player_id, last_paid_at, total_done) values (pid, now(), 1)
    on conflict (player_id) do update set last_paid_at = now(), total_done = public.street_deliveries.total_done + 1;
  return json_build_object('pay', pay);
end $$;
revoke all on function public.street_delivery_complete(numeric) from public;
grant execute on function public.street_delivery_complete(numeric) to authenticated;
