-- Home furniture arrangement + removed walls follow the player across browsers/devices.
create table if not exists public.home_layout (
  player_id uuid primary key references public.players(id) on delete cascade,
  placements jsonb not null default '{}'::jsonb,
  walls jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now());
alter table public.home_layout enable row level security;
revoke all on public.home_layout from anon, authenticated;

create or replace function public.home_layout_get() returns json
language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._unit_me(); r public.home_layout;
begin
  if me is null then return null; end if;
  select * into r from public.home_layout where player_id=me;
  if not found then return null; end if;
  return json_build_object('placements',r.placements,'walls',r.walls);
end $$;

create or replace function public.home_layout_save(_placements jsonb,_walls jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._unit_me();
begin
  if me is null then raise exception 'Sign in first.'; end if;
  if jsonb_typeof(_placements)<>'object' or jsonb_typeof(_walls)<>'array' then raise exception 'Bad layout.'; end if;
  if length(_placements::text)>400000 then raise exception 'Layout too large.'; end if;
  insert into public.home_layout(player_id,placements,walls) values(me,_placements,_walls)
  on conflict(player_id) do update set placements=excluded.placements,walls=excluded.walls,updated_at=now();
end $$;
revoke all on function public.home_layout_get(),public.home_layout_save(jsonb,jsonb) from public,anon;
grant execute on function public.home_layout_get(),public.home_layout_save(jsonb,jsonb) to authenticated;
