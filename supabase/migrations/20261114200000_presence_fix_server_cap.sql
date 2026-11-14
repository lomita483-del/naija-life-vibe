-- 1) Presence: new players could never be written (session_id NOT NULL, never supplied). Unify both writers.
alter table public.player_presence alter column session_id set default 'web';
update public.player_presence pr set user_id=p.user_id from public.players p where p.id=pr.player_id and pr.user_id is null;

create or replace function public.lagos_presence(_location text, _online boolean default true) returns json
language plpgsql security definer set search_path to 'public' as $f$
declare pid uuid; uid uuid:=auth.uid();
begin
  select id into pid from public.players where user_id=uid;
  if pid is null then raise exception 'Player not found'; end if;
  insert into public.player_presence(player_id,user_id,location_id,online,last_seen_at,updated_at,session_id)
  values(pid,uid,nullif(_location,'')::uuid,_online,now(),now(),'web')
  on conflict(player_id) do update set user_id=excluded.user_id,location_id=excluded.location_id,online=excluded.online,last_seen_at=now(),updated_at=now();
  return json_build_object('online',_online,'location',_location);
end $f$;

create or replace function public.touch_presence(_session_id text) returns boolean
language plpgsql security definer set search_path to '' as $f$
declare p uuid; uid uuid:=(select auth.uid());
begin
  select id into p from public.players where user_id=uid;
  if p is null then return false; end if;
  insert into public.player_presence(player_id,user_id,session_id,location_id,online,last_seen_at,updated_at)
  select p,uid,_session_id,location_id,true,now(),now() from public.players where id=p
  on conflict(player_id) do update set user_id=excluded.user_id,session_id=excluded.session_id,location_id=excluded.location_id,online=true,last_seen_at=now(),updated_at=now();
  return true;
end $f$;

-- 2) Server capacity: 500 players inside at once, everyone else waits in a numbered line.
create table if not exists public.server_limits(id int primary key default 1 check (id=1), capacity int not null default 500);
insert into public.server_limits(id,capacity) values(1,500) on conflict do nothing;
create table if not exists public.server_slots(user_id uuid primary key, joined_at timestamptz not null default now(), last_seen_at timestamptz not null default now());
create table if not exists public.server_queue(user_id uuid primary key, joined_at timestamptz not null default now(), last_seen_at timestamptz not null default now());
alter table public.server_limits enable row level security;
alter table public.server_slots enable row level security;
alter table public.server_queue enable row level security;

create or replace function public.server_join() returns json language plpgsql security definer set search_path='' as $f$
declare uid uuid:=auth.uid(); cap int; inside int; pos int; head uuid; adm boolean;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  perform pg_advisory_xact_lock(727002);
  select capacity into cap from public.server_limits where id=1; cap:=coalesce(cap,500);
  delete from public.server_slots where last_seen_at<now()-interval '75 seconds';
  delete from public.server_queue where last_seen_at<now()-interval '45 seconds';
  if exists(select 1 from public.server_slots where user_id=uid) then
    update public.server_slots set last_seen_at=now() where user_id=uid;
    delete from public.server_queue where user_id=uid;
    select count(*) into inside from public.server_slots;
    return json_build_object('status','in','position',0,'inside',inside,'capacity',cap,'waiting',(select count(*) from public.server_queue));
  end if;
  select exists(select 1 from public.players p where p.user_id=uid and public._is_admin_pid(p.id)) into adm;
  select count(*) into inside from public.server_slots;
  select user_id into head from public.server_queue order by joined_at limit 1;
  if adm or (inside<cap and (head is null or head=uid)) then
    insert into public.server_slots(user_id) values(uid) on conflict(user_id) do update set last_seen_at=now();
    delete from public.server_queue where user_id=uid;
    return json_build_object('status','in','position',0,'inside',inside+1,'capacity',cap,'waiting',(select count(*) from public.server_queue));
  end if;
  insert into public.server_queue(user_id) values(uid) on conflict(user_id) do update set last_seen_at=now();
  select count(*) into pos from public.server_queue where joined_at<=(select joined_at from public.server_queue where user_id=uid);
  return json_build_object('status','queued','position',pos,'inside',inside,'capacity',cap,'waiting',(select count(*) from public.server_queue));
end $f$;

create or replace function public.server_leave() returns void language plpgsql security definer set search_path='' as $f$
begin
  delete from public.server_slots where user_id=auth.uid();
  delete from public.server_queue where user_id=auth.uid();
end $f$;

revoke all on function public.server_join(), public.server_leave() from public, anon;
grant execute on function public.server_join(), public.server_leave() to authenticated;

-- 3) Longer, slower bottle service so the parade can dance a lap of the club first.
do $m$
declare d text; n text;
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname='_club_hype';
  n:=replace(d,'when ''bottle'' then 10+_tier*3','when ''bottle'' then 18+_tier*5');
  if n=d then raise exception 'club hype patch failed'; end if;
  execute n;
end $m$;
