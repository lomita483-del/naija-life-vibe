-- Stadium v2: scheduled matches that play out live (22 NPC players on the pitch), tickets, betting linked to the same matches,
-- plus generic entry tickets for other venues. Everything money-related is decided on the server.

alter table public.stadium_matches
  add column if not exists duration_s int not null default 360,
  add column if not exists res_hg int,
  add column if not exists res_ag int,
  add column if not exists goals jsonb not null default '[]'::jsonb,
  add column if not exists seed int not null default floor(random() * 1000000)::int,
  add column if not exists ticket_price bigint not null default 3000;

create table if not exists public.stadium_tickets(
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.stadium_matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  tier text not null default 'general' check (tier in ('general','vip')),
  price bigint not null,
  created_at timestamptz not null default now(),
  unique(match_id, player_id)
);
create index if not exists stadium_tickets_p on public.stadium_tickets(player_id);

create table if not exists public.venue_ticket_types(
  slug text primary key, name text not null, price bigint not null check (price >= 0), valid_minutes int not null default 180
);
create table if not exists public.venue_tickets(
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  slug text not null references public.venue_ticket_types(slug) on delete cascade,
  price bigint not null, expires_at timestamptz not null, created_at timestamptz not null default now()
);
create index if not exists venue_tickets_p on public.venue_tickets(player_id, slug, expires_at);

insert into public.venue_ticket_types(slug, name, price, valid_minutes) values
  ('michael-movie-theater', 'Cinema ticket', 2500, 180),
  ('michael-nightlife-venue', 'Nightlife cover charge', 5000, 360),
  ('michael-club-party', 'Club entry', 3500, 360),
  ('michael-uni-auditorium', 'Auditorium pass', 1000, 120)
on conflict (slug) do nothing;

do $$ declare t text; begin
 foreach t in array array['stadium_tickets','venue_ticket_types','venue_tickets'] loop
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on public.%I from anon, authenticated', t);
 end loop; end $$;

-- Schedule + settlement ---------------------------------------------------------------------
create or replace function public._match_tick() returns void language plpgsql security definer set search_path='' as $$
declare
  m public.stadium_matches; ph numeric; pa numeric; pd numeric; r numeric; v_hg int; v_ag int; w text; n int; last_k timestamptz; k timestamptz; g jsonb; x int;
  t text[] := array['Lagos Lions','Abuja Eagles','Kano Stars','Port Harcourt Pirates','Enugu Rangers','Ibadan Chiefs','Kaduna Kings','Benin Bronze'];
  s numeric[] := array[80,78,65,70,72,60,58,55]; i int; j int;
begin
  perform pg_advisory_xact_lock(776611);
  -- 1. full time: settle every match whose 90 (compressed) minutes are over
  for m in select * from public.stadium_matches where status = 'open' and kickoff + make_interval(secs => duration_s) <= now() for update loop
    v_hg := m.res_hg; v_ag := m.res_ag;
    if v_hg is null then
      ph := 1/m.odds_home; pd := 1/m.odds_draw; pa := 1/m.odds_away; r := random()*(ph+pd+pa);
      if r < ph then v_hg := 1+floor(random()*3)::int; v_ag := floor(random()*v_hg)::int;
      elsif r < ph+pd then v_hg := floor(random()*3)::int; v_ag := v_hg;
      else v_ag := 1+floor(random()*3)::int; v_hg := floor(random()*v_ag)::int; end if;
    end if;
    w := case when v_hg > v_ag then 'home' when v_hg < v_ag then 'away' else 'draw' end;
    update public.stadium_matches set status = 'done', hg = v_hg, ag = v_ag where id = m.id;
    with p as (update public.stadium_bets b set payout = case when b.pick = w then floor(b.stake*b.odds) else 0 end where b.match_id = m.id and b.payout is null returning b.player_id, b.payout)
    update public.players pl set balance = pl.balance + y.sm from (select player_id, sum(payout) sm from p group by player_id) y where pl.id = y.player_id and y.sm > 0;
    perform public._notify(b.player_id, 'Match result', m.home||' '||v_hg||' - '||v_ag||' '||m.away||case when b.payout > 0 then ' — you won ₦'||b.payout else ' — bet lost' end)
      from public.stadium_bets b where b.match_id = m.id;
  end loop;
  -- 2. keep five matches on the schedule, one every ten minutes
  select count(*), max(kickoff) into n, last_k from public.stadium_matches where status = 'open' and kickoff > now();
  while n < 5 loop
    k := greatest(now() + interval '90 seconds', coalesce(last_k, now()) + interval '10 minutes');
    i := 1 + floor(random()*8)::int; j := 1 + floor(random()*7)::int; if j >= i then j := j + 1; end if;
    ph := s[i]*1.15/(s[i]*1.15+s[j]+40); pa := s[j]/(s[i]*1.15+s[j]+40); pd := 1 - ph - pa;
    r := random()*(ph+pd+pa);
    if r < ph then v_hg := 1+floor(random()*3)::int; v_ag := floor(random()*v_hg)::int;
    elsif r < ph+pd then v_hg := floor(random()*3)::int; v_ag := v_hg;
    else v_ag := 1+floor(random()*3)::int; v_hg := floor(random()*v_ag)::int; end if;
    g := '[]'::jsonb;
    for x in 1..v_hg loop g := g || jsonb_build_object('t', 25 + floor(random()*(360-55))::int, 'team', 'home'); end loop;
    for x in 1..v_ag loop g := g || jsonb_build_object('t', 25 + floor(random()*(360-55))::int, 'team', 'away'); end loop;
    select coalesce(jsonb_agg(e order by (e->>'t')::int), '[]'::jsonb) into g from jsonb_array_elements(g) e;
    insert into public.stadium_matches(home, away, odds_home, odds_draw, odds_away, kickoff, res_hg, res_ag, goals, duration_s, ticket_price)
    values (t[i], t[j], round(0.9/ph, 2), round(0.9/pd, 2), round(0.9/pa, 2), k, v_hg, v_ag, g, 360, 3000);
    last_k := k; n := n + 1;
  end loop;
end $$;

-- What the client may see: scores and goals only up to the current match minute -----------------
create or replace function public.stadium_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._match_tick();
  return json_build_object(
    'server_now', extract(epoch from now()),
    'at_stadium', coalesce(public._rp_slug(me), '') = 'michael-stadium',
    'matches', coalesce((select json_agg(row_to_json(z) order by z.kickoff) from (
      select m.id, m.home, m.away, m.odds_home as oh, m.odds_draw as od, m.odds_away as oa, extract(epoch from m.kickoff) as kickoff,
        m.duration_s as duration, m.seed, m.ticket_price, m.cheer_home, m.cheer_away,
        case when m.status = 'done' then 'done' when now() < m.kickoff then 'upcoming' else 'live' end as state,
        case when m.status = 'open' and now() >= m.kickoff then extract(epoch from now() - m.kickoff) else null end as elapsed,
        (select t.tier from public.stadium_tickets t where t.match_id = m.id and t.player_id = me) as ticket,
        (select json_build_object('pick', b.pick, 'stake', b.stake, 'payout', b.payout) from public.stadium_bets b where b.match_id = m.id and b.player_id = me limit 1) as my_bet,
        case when m.status = 'done' then m.hg
             when now() >= m.kickoff then (select count(*) from jsonb_array_elements(m.goals) e where e->>'team' = 'home' and (e->>'t')::numeric <= extract(epoch from now() - m.kickoff))
             else null end as hg,
        case when m.status = 'done' then m.ag
             when now() >= m.kickoff then (select count(*) from jsonb_array_elements(m.goals) e where e->>'team' = 'away' and (e->>'t')::numeric <= extract(epoch from now() - m.kickoff))
             else null end as ag,
        case when m.status = 'done' then m.goals
             when now() >= m.kickoff then (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(m.goals) e where (e->>'t')::numeric <= extract(epoch from now() - m.kickoff))
             else '[]'::jsonb end as goals
      from public.stadium_matches m
      where m.status = 'open' or m.kickoff > now() - interval '40 minutes'
      order by m.kickoff limit 12) z), '[]'::json),
    'pool', coalesce((select sum(stake) from public.stadium_bets b join public.stadium_matches m on m.id = b.match_id where m.status = 'open'), 0));
end $$;

-- Tickets -------------------------------------------------------------------------------------
create or replace function public.stadium_buy_ticket(_match uuid, _tier text default 'general') returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); m public.stadium_matches; p bigint;
begin
  perform public._rp_free(me);
  if _tier not in ('general','vip') then raise exception 'Pick general or VIP.'; end if;
  select * into m from public.stadium_matches where id = _match for update;
  if m.id is null or m.status <> 'open' or m.kickoff + make_interval(secs => m.duration_s) <= now() then raise exception 'This match is over.'; end if;
  if exists (select 1 from public.stadium_tickets where match_id = _match and player_id = me) then raise exception 'You already have a ticket for this match.'; end if;
  p := m.ticket_price * case _tier when 'vip' then 4 else 1 end;
  perform public._rp_pay_treasury(me, p, 'stadium_ticket');
  insert into public.stadium_tickets(match_id, player_id, tier, price) values (_match, me, _tier, p);
  return json_build_object('ok', true, 'price', p, 'tier', _tier);
end $$;

-- Cheering needs a ticket for that match
create or replace function public.stadium_cheer(_match uuid, _team text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me, 'michael-stadium', 'Stadium');
  if not exists (select 1 from public.stadium_tickets where match_id = _match and player_id = me) then raise exception 'You need a ticket for this match to cheer.'; end if;
  perform public._rp_cd(me, 'cheer', 15);
  if _team = 'home' then update public.stadium_matches set cheer_home = cheer_home + 1 where id = _match and status = 'open';
  elsif _team = 'away' then update public.stadium_matches set cheer_away = cheer_away + 1 where id = _match and status = 'open';
  else raise exception 'Pick a side.'; end if;
  update public.players set clout_points = coalesce(clout_points,0) + 1, energy = greatest(0, energy - 2) where id = me;
  return json_build_object('ok', true);
end $$;

-- Other venues ------------------------------------------------------------------------------
create or replace function public.venue_ticket_status(_slug text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); ty public.venue_ticket_types; tk public.venue_tickets;
begin
  select * into ty from public.venue_ticket_types where slug = _slug;
  if ty.slug is null then return json_build_object('required', false); end if;
  select * into tk from public.venue_tickets where player_id = me and slug = _slug and expires_at > now() order by expires_at desc limit 1;
  return json_build_object('required', true, 'name', ty.name, 'price', ty.price, 'valid_minutes', ty.valid_minutes, 'active', tk.id is not null, 'expires', extract(epoch from tk.expires_at));
end $$;

create or replace function public.venue_ticket_buy(_slug text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); ty public.venue_ticket_types;
begin
  perform public._rp_free(me);
  select * into ty from public.venue_ticket_types where slug = _slug;
  if ty.slug is null then raise exception 'This place does not sell tickets.'; end if;
  if exists (select 1 from public.venue_tickets where player_id = me and slug = _slug and expires_at > now()) then raise exception 'You already have a valid ticket.'; end if;
  perform public._rp_pay_treasury(me, ty.price, 'venue_ticket');
  insert into public.venue_tickets(player_id, slug, price, expires_at) values (me, _slug, ty.price, now() + make_interval(mins => ty.valid_minutes));
  return json_build_object('ok', true, 'price', ty.price);
end $$;

do $$ declare f text; begin
 foreach f in array array['stadium_overview()','stadium_buy_ticket(uuid,text)','stadium_cheer(uuid,text)','venue_ticket_status(text)','venue_ticket_buy(text)'] loop
  execute format('revoke all on function public.%s from public, anon', f);
  execute format('grant execute on function public.%s to authenticated', f);
 end loop;
 revoke all on function public._match_tick() from public, anon, authenticated;
end $$;

-- Shared world clock: every client measures its offset to this so traffic and other world sims line up between devices.
create or replace function public.server_time() returns double precision language sql stable security definer set search_path='' as $$ select extract(epoch from clock_timestamp())::double precision $$;
revoke all on function public.server_time() from public;
grant execute on function public.server_time() to anon, authenticated;

-- Once a match has kicked off (bets are closed) the goal timeline may be shown ahead of time so the NPC players can build up to each goal.
create or replace function public.stadium_match_plan(_match uuid) returns json language plpgsql stable security definer set search_path='' as $$
declare m public.stadium_matches;
begin
  perform public._rp_me();
  select * into m from public.stadium_matches where id = _match;
  if m.id is null or now() < m.kickoff then return null; end if;
  return json_build_object('id', m.id, 'goals', m.goals, 'seed', m.seed, 'duration', m.duration_s, 'kickoff', extract(epoch from m.kickoff));
end $$;
revoke all on function public.stadium_match_plan(uuid) from public, anon;
grant execute on function public.stadium_match_plan(uuid) to authenticated;
