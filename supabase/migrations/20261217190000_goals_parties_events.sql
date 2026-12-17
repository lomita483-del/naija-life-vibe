-- Phase 3/4: life goals, home parties, city event participation, read-only home tours.
create table if not exists public.player_goal (
  player_id uuid primary key references public.players(id) on delete cascade,
  ambition text not null, claimed text[] not null default '{}', chosen_at timestamptz not null default now());
create table if not exists public.home_party (
  host_id uuid primary key references public.players(id) on delete cascade,
  ends_at timestamptz not null, started_at timestamptz not null default now(), title text not null default '');
create table if not exists public.home_party_guests (
  host_id uuid not null references public.players(id) on delete cascade,
  guest_id uuid not null references public.players(id) on delete cascade,
  started_at timestamptz not null, primary key (host_id, guest_id, started_at));
create table if not exists public.city_event_joins (
  player_id uuid not null references public.players(id) on delete cascade,
  event text not null, day date not null, primary key (player_id, event, day));
alter table public.player_goal enable row level security; alter table public.home_party enable row level security;
alter table public.home_party_guests enable row level security; alter table public.city_event_joins enable row level security;
revoke all on public.player_goal, public.home_party, public.home_party_guests, public.city_event_joins from anon, authenticated;

-- each ambition has 3 milestones: key, label, have, need, reward
create or replace function public._goal_miles(_pid uuid, _a text) returns json
language plpgsql stable security definer set search_path='' as $$
declare bal bigint; kids int; lvl int; items int; lk int;
begin
  select balance into bal from public.players where id=_pid;
  if _a='business' then
    return json_build_array(
      json_build_object('key','business:1','label','Hold ₦1,000,000 in your wallet','have',least(bal,1000000),'need',1000000,'reward',25000),
      json_build_object('key','business:2','label','Hold ₦10,000,000 in your wallet','have',least(bal,10000000),'need',10000000,'reward',100000),
      json_build_object('key','business:3','label','Hold ₦100,000,000 in your wallet','have',least(bal,100000000),'need',100000000,'reward',500000));
  elsif _a='family' then
    select count(*) into kids from public.player_children where player_id=_pid and status<>'taken_into_care';
    return json_build_array(
      json_build_object('key','family:1','label','Welcome your first child','have',least(kids,1),'need',1,'reward',20000),
      json_build_object('key','family:2','label','Raise two children','have',least(kids,2),'need',2,'reward',50000),
      json_build_object('key','family:3','label','Raise three children','have',least(kids,3),'need',3,'reward',120000));
  elsif _a='tycoon' then
    lvl := (public._home_score(_pid)->>'level')::int;
    return json_build_array(
      json_build_object('key','tycoon:1','label','Reach Home Level 2 (Cozy)','have',least(lvl,2),'need',2,'reward',20000),
      json_build_object('key','tycoon:2','label','Reach Home Level 3 (Stylish)','have',least(lvl,3),'need',3,'reward',80000),
      json_build_object('key','tycoon:3','label','Reach Home Level 4 (Luxury)','have',least(lvl,4),'need',4,'reward',250000));
  elsif _a='designer' then
    select count(*) into items from public.player_furniture where player_id=_pid and not coalesce(stored,false);
    return json_build_array(
      json_build_object('key','designer:1','label','Place 10 furnishings','have',least(items,10),'need',10,'reward',15000),
      json_build_object('key','designer:2','label','Place 25 furnishings','have',least(items,25),'need',25,'reward',50000),
      json_build_object('key','designer:3','label','Place 50 furnishings','have',least(items,50),'need',50,'reward',150000));
  elsif _a='social' then
    select h.likes into lk from public.home_showcase h where h.player_id=_pid;
    lk := coalesce(lk,0);
    return json_build_array(
      json_build_object('key','social:1','label','Get 5 likes on your home','have',least(lk,5),'need',5,'reward',10000),
      json_build_object('key','social:2','label','Get 25 likes on your home','have',least(lk,25),'need',25,'reward',50000),
      json_build_object('key','social:3','label','Get 100 likes on your home','have',least(lk,100),'need',100,'reward',200000));
  end if;
  return '[]'::json;
end $$;

create or replace function public.goal_state() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); g public.player_goal;
begin
  perform public._rp_free(me);
  select * into g from public.player_goal where player_id=me;
  return json_build_object('ambition',g.ambition,'claimed',coalesce(g.claimed,'{}'),
    'milestones',case when g.ambition is null then null else public._goal_miles(me,g.ambition) end,
    'ambitions',json_build_array(
      json_build_object('id','business','icon','💼','label','Business owner','blurb','Build up your wealth.'),
      json_build_object('id','family','icon','👨‍👩‍👧','label','Family person','blurb','Adopt and raise children.'),
      json_build_object('id','tycoon','icon','🏙️','label','Property tycoon','blurb','Raise your Home Level.'),
      json_build_object('id','designer','icon','🎨','label','Interior designer','blurb','Furnish your home.'),
      json_build_object('id','social','icon','🌟','label','Social star','blurb','Be loved on the showcase.')));
end $$;

create or replace function public.goal_choose(_a text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._rp_free(me);
  if _a not in ('business','family','tycoon','designer','social') then raise exception 'Unknown ambition.'; end if;
  insert into public.player_goal(player_id,ambition) values(me,_a)
  on conflict(player_id) do update set ambition=excluded.ambition, chosen_at=now();
  return json_build_object('message','New life goal chosen. Progress you earned earlier still counts.');
end $$;

create or replace function public.goal_claim(_key text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); g public.player_goal; m json; r bigint;
begin
  perform public._rp_free(me);
  select * into g from public.player_goal where player_id=me for update;
  if g.ambition is null then raise exception 'Choose a life goal first.'; end if;
  if _key = any(g.claimed) then raise exception 'You already claimed this.'; end if;
  select x into m from json_array_elements(public._goal_miles(me,g.ambition)) x where x->>'key'=_key;
  if m is null then raise exception 'That milestone is not part of your goal.'; end if;
  if (m->>'have')::bigint < (m->>'need')::bigint then raise exception 'Not there yet.'; end if;
  r := (m->>'reward')::bigint;
  update public.player_goal set claimed=array_append(claimed,_key) where player_id=me;
  perform public._rp_credit(me,r);
  return json_build_object('message','Milestone complete! +₦'||r);
end $$;

-- parties
create or replace function public.home_party_start(_title text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); bal bigint; cost constant bigint := 5000; p public.home_party;
begin
  perform public._rp_free(me);
  if not exists(select 1 from public.player_homes where player_id=me) then raise exception 'You need a home to host a party.'; end if;
  select * into p from public.home_party where host_id=me;
  if p.host_id is not null and p.ends_at>now() then raise exception 'Your party is already on.'; end if;
  if p.host_id is not null and now()-p.started_at < interval '3 hours' then raise exception 'You hosted recently. Give the neighbours a rest.'; end if;
  select balance into bal from public.players where id=me;
  if bal<cost then raise exception 'A party costs ₦5,000 for food and drinks.'; end if;
  update public.players set balance=balance-cost where id=me;
  insert into public.home_party(host_id,ends_at,started_at,title) values(me,now()+interval '1 hour',now(),left(trim(coalesce(_title,'')),40))
  on conflict(host_id) do update set ends_at=excluded.ends_at, started_at=excluded.started_at, title=excluded.title;
  update public.lagos_hustle_state set fun=least(100,fun+10), social=least(100,social+10), updated_at=now() where player_id=me;
  return json_build_object('message','Your party is on for the next hour!');
end $$;

create or replace function public.home_parties() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._rp_free(me);
  return (select coalesce(json_agg(json_build_object('host',p.host_id,'name',coalesce(pl.display_name,pl.username),'title',p.title,
      'mins_left',greatest(1,ceil(extract(epoch from p.ends_at-now())/60))::int,'mine',p.host_id=me,
      'guests',(select count(*) from public.home_party_guests g where g.host_id=p.host_id and g.started_at=p.started_at),
      'joined',exists(select 1 from public.home_party_guests g where g.host_id=p.host_id and g.started_at=p.started_at and g.guest_id=me))
      order by p.ends_at desc),'[]'::json)
    from public.home_party p join public.players pl on pl.id=p.host_id where p.ends_at>now());
end $$;

create or replace function public.home_party_join(_host uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); p public.home_party; n int;
begin
  perform public._rp_free(me);
  if _host=me then raise exception 'You are the host!'; end if;
  select * into p from public.home_party where host_id=_host and ends_at>now();
  if p.host_id is null then raise exception 'That party is over.'; end if;
  insert into public.home_party_guests(host_id,guest_id,started_at) values(_host,me,p.started_at) on conflict do nothing;
  get diagnostics n = row_count;
  if n=0 then raise exception 'You already joined this party.'; end if;
  update public.lagos_hustle_state set fun=least(100,fun+8), social=least(100,social+10), updated_at=now() where player_id=me;
  if (select count(*) from public.home_party_guests where host_id=_host and started_at=p.started_at)<=10 then perform public._rp_credit(_host,1000); end if;
  return json_build_object('message','You joined the party! Fun and social restored.');
end $$;

-- city events (Lagos time schedule mirrors src/lib/cityEvents.ts)
create or replace function public.city_event_join(_event text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); t timestamp := now() at time zone 'Africa/Lagos'; dow int := extract(dow from (now() at time zone 'Africa/Lagos'))::int;
        h numeric := extract(hour from (now() at time zone 'Africa/Lagos')) + extract(minute from (now() at time zone 'Africa/Lagos'))/60.0; ok boolean; n int; nm text;
begin
  perform public._rp_free(me);
  if _event='sunset' then ok := h>=17.5 and h<19.5; nm:='Beach sunset meet-up';
  elsif _event='square' then ok := dow in (0,6) and h>=16 and h<19; nm:='Village cultural square';
  elsif _event='match' then ok := dow=5 and h>=19 and h<22; nm:='Stadium match night';
  else raise exception 'Unknown event.'; end if;
  if not ok then raise exception 'That event is not on right now.'; end if;
  insert into public.city_event_joins(player_id,event,day) values(me,_event,t::date) on conflict do nothing;
  get diagnostics n = row_count;
  if n=0 then raise exception 'You already joined this event today.'; end if;
  update public.lagos_hustle_state set fun=least(100,fun+12), social=least(100,social+15), updated_at=now() where player_id=me;
  perform public._rp_credit(me,2000);
  return json_build_object('message','You joined '||nm||'. +₦2,000, fun and social boost!');
end $$;

-- read-only tour of a public home
create or replace function public.home_tour(_owner uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._rp_free(me);
  if not exists(select 1 from public.home_showcase where player_id=_owner and is_public) then raise exception 'That home is private.'; end if;
  return json_build_object('score',public._home_score(_owner),
    'title',(select title from public.home_showcase where player_id=_owner),
    'owner',(select coalesce(display_name,username) from public.players where id=_owner),
    'highlights',(select coalesce(json_agg(json_build_object('name',x.name,'icon',x.icon)),'[]'::json) from (
        select c.name,c.icon from public.player_furniture f join public.furniture_catalog c on c.id=f.item_id
        where f.player_id=_owner and not coalesce(f.stored,false) and c.category<>'Walls' order by c.price desc limit 10) x));
end $$;

do $$ declare f text; begin
  foreach f in array array['goal_state()','goal_choose(text)','goal_claim(text)','home_party_start(text)','home_parties()','home_party_join(uuid)','city_event_join(text)','home_tour(uuid)'] loop
    execute 'revoke all on function public.'||f||' from public, anon';
    execute 'grant execute on function public.'||f||' to authenticated';
  end loop;
  revoke all on function public._goal_miles(uuid,text) from public, anon, authenticated;
end $$;
