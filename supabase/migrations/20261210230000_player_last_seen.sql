-- Remembers where each player was when they left, so they spawn back at that exact spot (outside, inside a building, or at home).
create table if not exists public.player_last_seen (
  user_id uuid primary key references auth.users(id) on delete cascade,
  city text not null default 'michael_city',
  x real not null,
  z real not null,
  interior text,
  in_home boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.player_last_seen enable row level security;

create or replace function public.last_seen_save(_city text, _x real, _z real, _interior text, _in_home boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  if _x is null or _z is null or abs(_x) > 5000 or abs(_z) > 5000 then return; end if;
  insert into public.player_last_seen(user_id, city, x, z, interior, in_home, updated_at)
  values (auth.uid(), coalesce(left(_city, 40), 'michael_city'), _x, _z, nullif(left(coalesce(_interior, ''), 120), ''), coalesce(_in_home, false), now())
  on conflict (user_id) do update set city = excluded.city, x = excluded.x, z = excluded.z, interior = excluded.interior, in_home = excluded.in_home, updated_at = now();
end $$;

create or replace function public.last_seen_get()
returns jsonb language sql stable security definer set search_path = '' as $$
  select to_jsonb(s) - 'user_id' from public.player_last_seen s where s.user_id = auth.uid();
$$;

revoke all on function public.last_seen_save(text, real, real, text, boolean) from public, anon;
revoke all on function public.last_seen_get() from public, anon;
grant execute on function public.last_seen_save(text, real, real, text, boolean) to authenticated;
grant execute on function public.last_seen_get() to authenticated;
