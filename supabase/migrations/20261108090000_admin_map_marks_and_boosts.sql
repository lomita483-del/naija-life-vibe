-- Admin tools: players mark map spots (admin gets a countdown teleport popup) and admin movement boosts.
create table if not exists public.map_marks (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  player_name text not null,
  label text not null default 'a spot',
  map_x double precision not null,
  map_y double precision not null,
  city_id text not null default 'michael_city',
  created_at timestamptz not null default now()
);
create index if not exists map_marks_created on public.map_marks(created_at desc);
create table if not exists public.player_boosts (
  player_id uuid primary key references public.players(id) on delete cascade,
  fly boolean not null default false,
  levitate boolean not null default false,
  speed numeric not null default 1 check (speed between 1 and 6),
  updated_at timestamptz not null default now()
);
alter table public.map_marks enable row level security;
alter table public.player_boosts enable row level security;
revoke all on public.map_marks, public.player_boosts from anon, authenticated;

create or replace function public._is_game_admin() returns boolean
language sql security definer stable set search_path='' as $$
  select exists(select 1 from public.players where user_id=(select auth.uid()) and is_admin) $$;
revoke all on function public._is_game_admin() from public, anon, authenticated;

create or replace function public.map_mark_spot(_label text,_x double precision,_y double precision,_city text default 'michael_city')
returns void language plpgsql security definer set search_path='' as $$
declare p record;
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  select id,coalesce(display_name,username) nm into p from public.players where user_id=(select auth.uid());
  if not found then return; end if;
  delete from public.map_marks where created_at<now()-interval '1 hour';
  insert into public.map_marks(player_id,player_name,label,map_x,map_y,city_id)
  values(p.id,p.nm,left(coalesce(_label,'a spot'),60),_x,_y,left(coalesce(_city,'michael_city'),40));
end $$;

create or replace function public.admin_recent_marks(_since timestamptz)
returns json language plpgsql security definer set search_path='' stable as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  return coalesce((select json_agg(json_build_object('id',m.id,'player_id',m.player_id,'player_name',m.player_name,'label',m.label,
    'map_x',m.map_x,'map_y',m.map_y,'city_id',m.city_id,'created_at',m.created_at) order by m.created_at)
    from public.map_marks m where m.created_at>_since and m.player_id<>(select id from public.players where user_id=(select auth.uid()))),'[]'::json);
end $$;

create or replace function public.admin_set_boost(_target uuid,_fly boolean,_levitate boolean,_speed numeric)
returns void language plpgsql security definer set search_path='' as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  insert into public.player_boosts(player_id,fly,levitate,speed,updated_at) values(_target,_fly,_levitate,least(6,greatest(1,_speed)),now())
  on conflict(player_id) do update set fly=excluded.fly,levitate=excluded.levitate,speed=excluded.speed,updated_at=now();
end $$;

create or replace function public.my_boost() returns json language plpgsql security definer set search_path='' stable as $$
declare b record;
begin
  select pb.* into b from public.player_boosts pb join public.players p on p.id=pb.player_id where p.user_id=(select auth.uid());
  if not found then return json_build_object('fly',false,'levitate',false,'speed',1); end if;
  return json_build_object('fly',b.fly,'levitate',b.levitate,'speed',b.speed);
end $$;

create or replace function public.admin_find_players(_q text)
returns json language plpgsql security definer set search_path='' stable as $$
begin
  if not public._is_game_admin() then raise exception 'Admins only.'; end if;
  return coalesce((select json_agg(x) from (select id,coalesce(display_name,username) as name,username from public.players
    where username ilike '%'||_q||'%' or display_name ilike '%'||_q||'%' order by username limit 20) x),'[]'::json);
end $$;

revoke all on function public.map_mark_spot(text,double precision,double precision,text),public.admin_recent_marks(timestamptz),
  public.admin_set_boost(uuid,boolean,boolean,numeric),public.my_boost(),public.admin_find_players(text) from public,anon;
grant execute on function public.map_mark_spot(text,double precision,double precision,text),public.admin_recent_marks(timestamptz),
  public.admin_set_boost(uuid,boolean,boolean,numeric),public.my_boost(),public.admin_find_players(text) to authenticated;
