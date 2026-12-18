-- Persist the character level displayed by the top-left HUD.
-- The level is display/progression metadata; existing players start at level 1.
alter table public.players
  add column if not exists level integer not null default 1;

alter table public.players
  drop constraint if exists players_level_range_check;

alter table public.players
  add constraint players_level_range_check
  check (level between 1 and 99);
