-- Daily login reward with a streak (resets after a missed day). Day boundary is Lagos time.
create table if not exists public.daily_rewards (
  player_id uuid primary key references public.players(id) on delete cascade,
  last_claim date not null,
  streak int not null default 1,
  total_claims int not null default 1
);
alter table public.daily_rewards enable row level security;

create or replace function public.daily_reward_status() returns json language plpgsql security definer stable set search_path = '' as $$
declare me uuid := public._rp_me(); today date := (now() at time zone 'Africa/Lagos')::date; r public.daily_rewards; nxt int;
begin
  select * into r from public.daily_rewards where player_id = me;
  if not found then nxt := 1;
  elsif r.last_claim = today then return json_build_object('can_claim', false, 'streak', r.streak);
  elsif r.last_claim = today - 1 then nxt := least(r.streak + 1, 30);
  else nxt := 1; end if;
  return json_build_object('can_claim', true, 'streak', nxt, 'reward', 25000 * least(nxt, 7));
end $$;

create or replace function public.daily_reward_claim() returns json language plpgsql security definer set search_path = '' as $$
declare me uuid := public._rp_me(); today date := (now() at time zone 'Africa/Lagos')::date; r public.daily_rewards; nxt int; amt bigint;
begin
  perform public._rp_cd(me, 'daily_reward', 5);
  select * into r from public.daily_rewards where player_id = me for update;
  if not found then nxt := 1;
  elsif r.last_claim = today then raise exception 'You already collected today''s reward.';
  elsif r.last_claim = today - 1 then nxt := least(r.streak + 1, 30);
  else nxt := 1; end if;
  amt := 25000 * least(nxt, 7);
  insert into public.daily_rewards(player_id, last_claim, streak, total_claims) values (me, today, nxt, 1)
  on conflict (player_id) do update set last_claim = today, streak = nxt, total_claims = public.daily_rewards.total_claims + 1;
  update public.players set balance = balance + amt where id = me;
  return json_build_object('ok', true, 'streak', nxt, 'reward', amt, 'message', 'Day ' || nxt || ' reward collected: ₦' || amt);
end $$;
revoke all on function public.daily_reward_status() from public, anon;
revoke all on function public.daily_reward_claim() from public, anon;
grant execute on function public.daily_reward_status() to authenticated;
grant execute on function public.daily_reward_claim() to authenticated;
