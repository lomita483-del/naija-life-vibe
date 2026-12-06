create table if not exists public.player_year_wraps (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  payload jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now(),
  unique (player_id, year)
);
alter table public.player_year_wraps enable row level security;
drop policy if exists "Players can read their own annual wraps" on public.player_year_wraps;
create policy "Players can read their own annual wraps" on public.player_year_wraps
for select to authenticated using (exists (
  select 1 from public.players p where p.id = player_year_wraps.player_id and p.user_id = auth.uid()
));
revoke all on public.player_year_wraps from anon, authenticated;
grant select on public.player_year_wraps to authenticated;
-- The authenticated RPC is the only writer. It derives the player from auth.uid(),
-- stores a per-player/year snapshot and never accepts another player's identifier.
create or replace function public.get_my_year_wrap(p_year integer default 2026)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_player public.players%rowtype;
  v_payload jsonb;
  v_from timestamptz;
  v_to timestamptz;
  v_activity bigint := 0;
  v_first_activity timestamptz;
  v_earned bigint := 0;
  v_spent bigint := 0;
  v_homes bigint := 0;
  v_vehicles bigint := 0;
  v_shifts bigint := 0;
  v_pay bigint := 0;
  v_achievements bigint := 0;
  v_flights bigint := 0;
  v_posts bigint := 0;
  v_trips bigint := 0;
  v_top_action text;
  v_identity text;
  v_identity_reason text;
begin
  if v_user_id is null then raise exception 'Sign in to view your annual wrap.'; end if;
  if p_year < 2000 or p_year > extract(year from now())::integer then raise exception 'That annual edition is not available yet.'; end if;
  select * into v_player from public.players where user_id = v_user_id limit 1;
  if not found then raise exception 'Create a player profile before viewing your wrap.'; end if;

  -- Past years are immutable; the current year is refreshed whenever opened.
  if p_year < extract(year from now())::integer then
    select payload into v_payload from public.player_year_wraps where player_id = v_player.id and year = p_year;
    if found then return v_payload; end if;
  end if;

  v_from := make_timestamptz(p_year,1,1,0,0,0,'UTC');
  v_to := make_timestamptz(p_year+1,1,1,0,0,0,'UTC');
  select count(*), min(at) into v_activity, v_first_activity from public.player_activity_log
    where player_id = v_player.id and at >= v_from and at < v_to;
  select coalesce(sum(greatest(amount,0)),0), coalesce(sum(abs(least(amount,0))),0) into v_earned, v_spent
    from public.economy_transactions where player_id = v_player.id and created_at >= v_from and created_at < v_to;
  select count(*) into v_homes from public.player_homes where player_id = v_player.id;
  select count(*) into v_vehicles from public.owned_vehicles where player_id = v_player.id;
  select count(*), coalesce(sum(payout),0) into v_shifts, v_pay from public.player_job_shifts
    where player_id = v_player.id and coalesce(ended_at,started_at) >= v_from
      and coalesce(ended_at,started_at) < v_to and status in ('completed','ended','finished');
  select count(*) into v_achievements from public.player_achievements
    where player_id = v_player.id and earned_at >= v_from and earned_at < v_to;
  select count(*) into v_flights from public.air_bookings
    where player_id = v_player.id and created_at >= v_from and created_at < v_to and status not in ('cancelled','refunded');
  select count(*) into v_trips from public.city_transport_bookings
    where player_id = v_player.id and created_at >= v_from and created_at < v_to and status not in ('cancelled','refunded');
  select count(*) into v_posts from public.social_posts
    where user_id = v_user_id and created_at >= v_from and created_at < v_to;
  select action into v_top_action from public.player_activity_log
    where player_id = v_player.id and at >= v_from and at < v_to
    group by action order by count(*) desc, action asc limit 1;

  if v_vehicles >= 3 then v_identity := 'THE ROAD COMMANDER'; v_identity_reason := 'You made the city yours, one journey at a time.';
  elsif v_homes >= 2 then v_identity := 'THE PROPERTY MOGUL'; v_identity_reason := 'You built a life with more than one place to call home.';
  elsif v_shifts >= 8 then v_identity := 'THE HUSTLER'; v_identity_reason := 'You kept showing up and turning effort into progress.';
  elsif v_posts >= 8 then v_identity := 'THE SOCIALITE'; v_identity_reason := 'Your year was full of stories, connections and moments shared.';
  elsif v_activity >= 25 then v_identity := 'THE CITY EXPLORER'; v_identity_reason := 'You kept discovering new corners of the city.';
  else v_identity := 'THE NEW CHAPTER'; v_identity_reason := 'Every legend starts somewhere. This was your beginning.'; end if;

  v_payload := jsonb_build_object(
    'year',p_year,
    'player',jsonb_build_object('id',v_player.id,'username',v_player.username,'display_name',coalesce(nullif(v_player.display_name,''),v_player.username),'avatar',v_player.avatar,'created_at',v_player.created_at,'balance_at_generation',v_player.balance,'title',v_player.title),
    'stats',jsonb_build_object('activity_count',v_activity,'first_activity_at',v_first_activity,'money_earned',v_earned,'money_spent',v_spent,'homes_owned_now',v_homes,'vehicles_owned_now',v_vehicles,'work_shifts_completed',v_shifts,'work_pay_received',v_pay,'achievements_earned',v_achievements,'flights_booked',v_flights,'city_rides_booked',v_trips,'social_posts_created',v_posts,'favourite_activity',v_top_action),
    'identity',jsonb_build_object('title',v_identity,'description',v_identity_reason),
    'data_coverage',jsonb_build_object('activity_tracking_available',v_activity > 0,'note',case when v_activity = 0 then 'No activity history was recorded for this year.' else 'Figures are based on recorded game events and transactions.' end),
    'generated_at',now()
  );
  insert into public.player_year_wraps(player_id,year,payload) values(v_player.id,p_year,v_payload)
    on conflict (player_id,year) do update set payload=excluded.payload, generated_at=now()
    where p_year >= extract(year from now())::integer;
  select payload into v_payload from public.player_year_wraps where player_id=v_player.id and year=p_year;
  return v_payload;
end; $$;
revoke all on function public.get_my_year_wrap(integer) from public, anon;
grant execute on function public.get_my_year_wrap(integer) to authenticated;
