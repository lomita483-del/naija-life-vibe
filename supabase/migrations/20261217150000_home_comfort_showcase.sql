-- Phase 1 home upgrade: room-purpose Comfort score, Home Level, relax perk, public showcase with likes.
create table if not exists public.home_showcase (
  player_id uuid primary key references public.players(id) on delete cascade,
  is_public boolean not null default false,
  title text not null default '',
  likes int not null default 0,
  relax_at timestamptz,
  best_level int not null default 0,
  updated_at timestamptz not null default now());
create table if not exists public.home_likes (
  owner_id uuid not null references public.players(id) on delete cascade,
  liker_id uuid not null references public.players(id) on delete cascade,
  day date not null,
  primary key (owner_id, liker_id, day));
alter table public.home_showcase enable row level security;
alter table public.home_likes enable row level security;
revoke all on public.home_showcase, public.home_likes from anon, authenticated;

insert into public.achievements(id,title,description,reward_cash,reward_title)
values ('home_stylish','Interior Designer','Reach Home Level 3 (Stylish).',50000,'Interior Designer')
on conflict (id) do nothing;

-- zone of a catalog item
create or replace function public._home_zone(_cat text, _id text) returns text
language sql immutable set search_path='' as $$
  select case
    when _cat='Beds' then 'sleep'
    when _cat='Kitchen' then 'kitchen'
    when _cat='Bathroom' then 'bath'
    when _cat in ('Seating','Tables','Rugs') then 'living'
    when _cat='Office' or _id ~ '(laptop|_pc|desktop|computer|monitor|keyboard)' then 'work'
    when _cat in ('Electronics','Equipment') then 'fun'
    when _cat in ('Decor','Lighting') then 'decor'
    else null end $$;

create or replace function public._home_score(_pid uuid) returns json
language plpgsql stable security definer set search_path='' as $$
declare total int := 0; zones json; essentials int := 0; lvl int; bonus int := 0;
begin
  with h as (
    select public._home_zone(c.category,c.id) zone, count(*)::int n, coalesce(sum(c.price),0) worth
    from public.player_furniture f join public.furniture_catalog c on c.id=f.item_id
    where f.player_id=_pid and not coalesce(f.stored,false) and public._home_zone(c.category,c.id) is not null
    group by 1),
  z as (
    select v.k,v.l,v.i,v.o,coalesce(h.n,0) n,
      case when coalesce(h.n,0)=0 then 0 else least(4,h.n)*5 + least(10,floor(h.worth/50000))::int end pts
    from (values ('sleep','Bedroom','🛏️',1),('kitchen','Kitchen','🍳',2),('living','Living room','🛋️',3),('bath','Bathroom','🚿',4),('work','Workspace','💻',5),('fun','Entertainment','🎮',6),('decor','Style & lighting','🪴',7)) v(k,l,i,o)
    left join h on h.zone=v.k)
  select json_agg(json_build_object('key',k,'label',l,'icon',i,'count',n,'points',pts) order by o),
         coalesce(sum(pts),0)::int,
         count(*) filter (where k in ('sleep','kitchen','living','bath') and n>0)::int
    into zones,total,essentials from z;
  if essentials=4 then bonus := 15; end if;
  total := total + bonus;
  lvl := case when total>=200 then 5 when total>=120 then 4 when total>=60 then 3 when total>=20 then 2 else 1 end;
  return json_build_object('score',total,'level',lvl,'bonus',bonus,'complete',essentials=4,'zones',zones,
    'level_name',(array['Starter','Cozy','Stylish','Luxury','Mansion-grade'])[lvl],
    'next_at',case lvl when 1 then 20 when 2 then 60 when 3 then 120 when 4 then 200 else null end);
end $$;

create or replace function public.home_comfort() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); s json; sh public.home_showcase; lvl int; mins int;
begin
  perform public._rp_free(me);
  s := public._home_score(me); lvl := (s->>'level')::int;
  insert into public.home_showcase(player_id) values(me) on conflict do nothing;
  select * into sh from public.home_showcase where player_id=me;
  if lvl > sh.best_level then update public.home_showcase set best_level=lvl where player_id=me; end if;
  if lvl>=3 then
    insert into public.player_achievements(player_id,key) select me,'home_stylish' where not exists(select 1 from public.player_achievements where player_id=me and key='home_stylish');
  end if;
  mins := case when sh.relax_at is null then 0 else greatest(0, ceil(extract(epoch from (sh.relax_at + interval '30 minutes' - now()))/60))::int end;
  return json_build_object('comfort',s,'is_public',sh.is_public,'title',sh.title,'likes',sh.likes,'relax_in',mins,
    'has_home',exists(select 1 from public.player_homes where player_id=me));
end $$;

create or replace function public.home_relax() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); s json; lvl int; sh public.home_showcase; k numeric;
begin
  perform public._rp_free(me);
  if not exists(select 1 from public.player_homes where player_id=me) then raise exception 'You need a home first.'; end if;
  s := public._home_score(me); lvl := (s->>'level')::int;
  insert into public.home_showcase(player_id) values(me) on conflict do nothing;
  select * into sh from public.home_showcase where player_id=me;
  if sh.relax_at is not null and now()-sh.relax_at < interval '30 minutes' then raise exception 'You are still relaxed. Try again later.'; end if;
  k := lvl*6;  -- level 1: +6 ... level 5: +30
  update public.lagos_hustle_state set energy=least(100,energy+k), fun=least(100,fun+k+4), health=least(100,health+k/2), hygiene=least(100,hygiene+k/2), updated_at=now() where player_id=me;
  update public.home_showcase set relax_at=now(), updated_at=now() where player_id=me;
  return json_build_object('message','You relaxed at home ('||(s->>'level_name')||' comfort): energy and fun restored.','level',lvl);
end $$;

create or replace function public.home_set_showcase(_public boolean, _title text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); t text := left(trim(coalesce(_title,'')),40);
begin
  perform public._rp_free(me);
  insert into public.home_showcase(player_id,is_public,title) values(me,_public,t)
  on conflict(player_id) do update set is_public=excluded.is_public,title=excluded.title,updated_at=now();
  return json_build_object('message', case when _public then 'Your home is on the showcase.' else 'Your home is private.' end);
end $$;

create or replace function public.home_top() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); today date := (now() at time zone 'Africa/Lagos')::date;
begin
  perform public._rp_free(me);
  return (select coalesce(json_agg(r order by (r->>'rank_score')::numeric desc),'[]'::json) from (
    select json_build_object('owner',p.id,'name',coalesce(p.display_name,p.username),'title',h.title,'likes',h.likes,
      'score',(public._home_score(p.id)->>'score')::int,'level_name',public._home_score(p.id)->>'level_name',
      'rank_score',(public._home_score(p.id)->>'score')::numeric + h.likes*3,
      'mine',p.id=me,'liked_today',exists(select 1 from public.home_likes l where l.owner_id=p.id and l.liker_id=me and l.day=today)) r
    from public.home_showcase h join public.players p on p.id=h.player_id
    where h.is_public order by h.likes desc, h.updated_at desc limit 50) q);
end $$;

create or replace function public.home_like(_owner uuid) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); today date := (now() at time zone 'Africa/Lagos')::date; n int;
begin
  perform public._rp_free(me);
  if _owner=me then raise exception 'You cannot like your own home.'; end if;
  if not exists(select 1 from public.home_showcase where player_id=_owner and is_public) then raise exception 'That home is not on the showcase.'; end if;
  insert into public.home_likes(owner_id,liker_id,day) values(_owner,me,today) on conflict do nothing;
  get diagnostics n = row_count;
  if n=0 then raise exception 'You already liked this home today.'; end if;
  update public.home_showcase set likes=likes+1 where player_id=_owner;
  -- owner earns a small tip for the first 10 likes each day
  if (select count(*) from public.home_likes where owner_id=_owner and day=today)<=10 then perform public._rp_credit(_owner,500); end if;
  return json_build_object('message','You liked this home.');
end $$;

do $$ declare f text; begin
  foreach f in array array['home_comfort()','home_relax()','home_set_showcase(boolean,text)','home_top()','home_like(uuid)'] loop
    execute 'revoke all on function public.'||f||' from public, anon';
    execute 'grant execute on function public.'||f||' to authenticated';
  end loop;
  foreach f in array array['_home_zone(text,text)','_home_score(uuid)'] loop
    execute 'revoke all on function public.'||f||' from public, anon, authenticated';
  end loop;
end $$;
