-- My Wrap memory capture: real location visits, shared-location encounters and selected character history.
create table if not exists public.player_location_visits (
  id bigserial primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  visited_at timestamptz not null default now()
);
create index if not exists player_location_visits_player_time_idx on public.player_location_visits(player_id, visited_at desc);
create index if not exists player_location_visits_player_location_idx on public.player_location_visits(player_id, location_id);

create table if not exists public.player_encounters (
  id bigserial primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  other_player_id uuid not null references public.players(id) on delete cascade,
  location_id uuid not null references public.locations(id) on delete cascade,
  met_year integer not null,
  met_at timestamptz not null default now(),
  constraint player_encounters_not_self check (player_id <> other_player_id),
  constraint player_encounters_unique_year_place unique(player_id, other_player_id, location_id, met_year)
);
create index if not exists player_encounters_player_year_idx on public.player_encounters(player_id, met_year);

create table if not exists public.player_character_usage (
  id bigserial primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  model_id text not null,
  model_label text not null,
  uses_count integer not null default 1 check (uses_count > 0),
  first_used_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  unique(player_id, model_id)
);
create index if not exists player_character_usage_player_idx on public.player_character_usage(player_id, uses_count desc);

alter table public.player_location_visits enable row level security;
alter table public.player_encounters enable row level security;
alter table public.player_character_usage enable row level security;
revoke all on public.player_location_visits, public.player_encounters, public.player_character_usage from anon, authenticated;
create policy "Players can read own wrap location visits" on public.player_location_visits for select to authenticated
using (exists(select 1 from public.players p where p.id=player_location_visits.player_id and p.user_id=(select auth.uid())));
create policy "Players can read own wrap encounters" on public.player_encounters for select to authenticated
using (exists(select 1 from public.players p where p.id=player_encounters.player_id and p.user_id=(select auth.uid())));
create policy "Players can read own wrap character usage" on public.player_character_usage for select to authenticated
using (exists(select 1 from public.players p where p.id=player_character_usage.player_id and p.user_id=(select auth.uid())));
revoke all on public.player_location_visits, public.player_encounters, public.player_character_usage from anon, authenticated;

create or replace function public.capture_wrap_presence()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_year integer := extract(year from (now() at time zone 'UTC'))::integer;
begin
  if new.location_id is null then return new; end if;
  if tg_op = 'UPDATE' and new.location_id is not distinct from old.location_id then return new; end if;
  insert into public.player_location_visits(player_id, location_id, visited_at) values (new.player_id, new.location_id, now());
  insert into public.player_encounters(player_id, other_player_id, location_id, met_year, met_at)
  select new.player_id, peer.player_id, new.location_id, v_year, now()
  from public.player_presence peer
  where peer.player_id <> new.player_id and peer.location_id = new.location_id
    and peer.online is true and peer.last_seen_at >= now() - interval '45 seconds'
  on conflict (player_id, other_player_id, location_id, met_year) do nothing;
  insert into public.player_encounters(player_id, other_player_id, location_id, met_year, met_at)
  select peer.player_id, new.player_id, new.location_id, v_year, now()
  from public.player_presence peer
  where peer.player_id <> new.player_id and peer.location_id = new.location_id
    and peer.online is true and peer.last_seen_at >= now() - interval '45 seconds'
  on conflict (player_id, other_player_id, location_id, met_year) do nothing;
  return new;
end;
$$;
revoke all on function public.capture_wrap_presence() from public, anon, authenticated;
drop trigger if exists player_presence_wrap_capture on public.player_presence;
create trigger player_presence_wrap_capture after insert or update of location_id on public.player_presence
for each row execute function public.capture_wrap_presence();

create or replace function public.log_my_wrap_character(_model_id text, _model_label text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_player_id uuid;
  v_model_id text := left(trim(coalesce(_model_id, 'default')), 60);
  v_label text := left(trim(coalesce(_model_label, 'Classic')), 80);
begin
  if (select auth.uid()) is null then raise exception 'Sign in to record your character.'; end if;
  if v_model_id = '' then raise exception 'Choose a valid character.'; end if;
  select p.id into v_player_id from public.players p where p.user_id = (select auth.uid()) limit 1;
  if v_player_id is null then raise exception 'Player profile not found.'; end if;
  insert into public.player_character_usage(player_id, model_id, model_label, uses_count, first_used_at, last_used_at)
  values(v_player_id, v_model_id, coalesce(nullif(v_label,''),v_model_id), 1, now(), now())
  on conflict(player_id, model_id) do update set model_label=excluded.model_label,
    uses_count=public.player_character_usage.uses_count+1,last_used_at=now();
end;
$$;
revoke all on function public.log_my_wrap_character(text,text) from public, anon;
grant execute on function public.log_my_wrap_character(text,text) to authenticated;

create or replace function public.get_my_year_wrap(p_year integer default 2026)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := (select auth.uid());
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
  v_location_visits bigint := 0;
  v_unique_locations bigint := 0;
  v_players_met bigint := 0;
  v_events_attended bigint := 0;
  v_event_tickets bigint := 0;
  v_top_locations jsonb := '[]'::jsonb;
  v_event_archive jsonb := '[]'::jsonb;
  v_character_archive jsonb := '[]'::jsonb;
  v_tracking_started_at timestamptz := '2026-12-06 00:00:00+00'::timestamptz;
begin
  if v_user_id is null then raise exception 'Sign in to view your annual wrap.'; end if;
  if p_year < 2000 or p_year > extract(year from now())::integer then raise exception 'That annual edition is not available yet.'; end if;
  select * into v_player from public.players where user_id=v_user_id limit 1;
  if not found then raise exception 'Create a player profile before viewing your wrap.'; end if;
  if p_year < extract(year from now())::integer then
    select payload into v_payload from public.player_year_wraps where player_id=v_player.id and year=p_year;
    if found then return v_payload; end if;
  end if;
  v_from:=make_timestamptz(p_year,1,1,0,0,0,'UTC');
  v_to:=make_timestamptz(p_year+1,1,1,0,0,0,'UTC');
  select count(*),min(at) into v_activity,v_first_activity from public.player_activity_log where player_id=v_player.id and at>=v_from and at<v_to;
  select coalesce(sum(greatest(amount,0)),0),coalesce(sum(abs(least(amount,0))),0) into v_earned,v_spent from public.economy_transactions where player_id=v_player.id and created_at>=v_from and created_at<v_to;
  select count(*) into v_homes from public.player_homes where player_id=v_player.id;
  select count(*) into v_vehicles from public.owned_vehicles where player_id=v_player.id;
  select count(*),coalesce(sum(payout),0) into v_shifts,v_pay from public.player_job_shifts where player_id=v_player.id and coalesce(ended_at,started_at)>=v_from and coalesce(ended_at,started_at)<v_to and status in ('completed','ended','finished');
  select count(*) into v_achievements from public.player_achievements where player_id=v_player.id and earned_at>=v_from and earned_at<v_to;
  select count(*) into v_flights from public.air_bookings where player_id=v_player.id and created_at>=v_from and created_at<v_to and status not in ('cancelled','refunded');
  select count(*) into v_trips from public.city_transport_bookings where player_id=v_player.id and created_at>=v_from and created_at<v_to and status not in ('cancelled','refunded');
  select count(*) into v_posts from public.social_posts where user_id=v_user_id and created_at>=v_from and created_at<v_to;
  select action into v_top_action from public.player_activity_log where player_id=v_player.id and at>=v_from and at<v_to group by action order by count(*) desc,action asc limit 1;
  select count(*),count(distinct location_id) into v_location_visits,v_unique_locations from public.player_location_visits where player_id=v_player.id and visited_at>=greatest(v_from,v_tracking_started_at) and visited_at<v_to;
  select count(distinct other_player_id) into v_players_met from public.player_encounters where player_id=v_player.id and met_year=p_year;
  select coalesce(jsonb_agg(jsonb_build_object('location_id',q.location_id,'name',q.name,'visits',q.visits,'first_visited_at',q.first_visited_at,'last_visited_at',q.last_visited_at) order by q.visits desc,q.last_visited_at desc),'[]'::jsonb)
  into v_top_locations from (
    select l.id as location_id,l.name,count(*)::bigint as visits,min(v.visited_at) as first_visited_at,max(v.visited_at) as last_visited_at
    from public.player_location_visits v join public.locations l on l.id=v.location_id
    where v.player_id=v_player.id and v.visited_at>=greatest(v_from,v_tracking_started_at) and v.visited_at<v_to
    group by l.id,l.name order by count(*) desc,max(v.visited_at) desc limit 5
  ) q;
  select count(*) into v_events_attended from public.gov_event_att a join public.gov_events e on e.id=a.event
  where a.player_id=v_player.id and a.at>=greatest(v_from,v_tracking_started_at) and a.at<v_to;
  select count(*) into v_event_tickets from public.stadium_tickets where player_id=v_player.id and created_at>=v_from and created_at<v_to;
  select coalesce(jsonb_agg(jsonb_build_object('title',q.title,'kind',q.kind,'at',q.at,'source',q.source) order by q.at desc),'[]'::jsonb)
  into v_event_archive from (
    select e.title,e.kind,a.at,'CITY EVENT'::text as source from public.gov_event_att a join public.gov_events e on e.id=a.event
    where a.player_id=v_player.id and a.at>=greatest(v_from,v_tracking_started_at) and a.at<v_to
    union all
    select (m.home || ' vs ' || m.away), 'football_match', t.created_at, 'STADIUM TICKET'
    from public.stadium_tickets t join public.stadium_matches m on m.id=t.match_id
    where t.player_id=v_player.id and t.created_at>=v_from and t.created_at<v_to
  ) q;
  select coalesce(jsonb_agg(jsonb_build_object('id',q.model_id,'name',q.model_label,'uses',q.uses_count) order by q.uses_count desc,q.last_used_at desc),'[]'::jsonb)
  into v_character_archive from (
    select model_id,model_label,uses_count,last_used_at from public.player_character_usage
    where player_id=v_player.id order by uses_count desc,last_used_at desc limit 5
  ) q;
  if v_vehicles>=3 then v_identity:='THE ROAD COMMANDER';v_identity_reason:='You made the city yours, one journey at a time.';
  elsif v_homes>=2 then v_identity:='THE PROPERTY MOGUL';v_identity_reason:='You built a life with more than one place to call home.';
  elsif v_shifts>=8 then v_identity:='THE HUSTLER';v_identity_reason:='You kept showing up and turning effort into progress.';
  elsif v_posts>=8 then v_identity:='THE SOCIALITE';v_identity_reason:='Your year was full of stories, connections and moments shared.';
  elsif v_activity>=25 then v_identity:='THE CITY EXPLORER';v_identity_reason:='You kept discovering new corners of the city.';
  else v_identity:='THE NEW CHAPTER';v_identity_reason:='Every legend starts somewhere. This was your beginning.'; end if;
  v_payload:=jsonb_build_object(
    'year',p_year,
    'player',jsonb_build_object('id',v_player.id,'username',v_player.username,'display_name',coalesce(nullif(v_player.display_name,''),v_player.username),'avatar',v_player.avatar,'gender',v_player.gender,'created_at',v_player.created_at,'balance_at_generation',v_player.balance,'title',v_player.title),
    'stats',jsonb_build_object('activity_count',v_activity,'first_activity_at',v_first_activity,'money_earned',v_earned,'money_spent',v_spent,'homes_owned_now',v_homes,'vehicles_owned_now',v_vehicles,'work_shifts_completed',v_shifts,'work_pay_received',v_pay,'achievements_earned',v_achievements,'flights_booked',v_flights,'city_rides_booked',v_trips,'social_posts_created',v_posts,'favourite_activity',v_top_action,'locations_visited',v_unique_locations,'location_visits',v_location_visits,'other_players_met',v_players_met,'events_attended',v_events_attended,'event_tickets',v_event_tickets),
    'identity',jsonb_build_object('title',v_identity,'description',v_identity_reason),
    'memories',jsonb_build_object('top_locations',v_top_locations,'events',v_event_archive,'characters',v_character_archive),
    'data_coverage',jsonb_build_object('activity_tracking_available',v_activity>0,'location_tracking_started_at',v_tracking_started_at,'location_history_available',v_location_visits>0,'encounter_history_available',v_players_met>0,'character_history_available',jsonb_array_length(v_character_archive)>0,'note','Financial, activity, travel and achievement totals use existing game records. Location visits, player encounters and selected character usage are recorded from the feature rollout onward; earlier history is not reconstructed.'),
    'generated_at',now()
  );
  insert into public.player_year_wraps(player_id,year,payload) values(v_player.id,p_year,v_payload)
  on conflict(player_id,year) do update set payload=excluded.payload,generated_at=now()
  where p_year>=extract(year from now())::integer;
  select payload into v_payload from public.player_year_wraps where player_id=v_player.id and year=p_year;
  return v_payload;
end;
$$;
revoke all on function public.get_my_year_wrap(integer) from public,anon;
grant execute on function public.get_my_year_wrap(integer) to authenticated;
