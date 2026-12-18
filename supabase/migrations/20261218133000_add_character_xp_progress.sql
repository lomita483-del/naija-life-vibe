-- Persist the XP percentage displayed alongside the character's saved level.
-- Existing players retain their current level and receive a zeroed progress value.
alter table public.players
  add column if not exists xp_percent integer not null default 0;

alter table public.players
  drop constraint if exists players_xp_percent_range_check;

alter table public.players
  add constraint players_xp_percent_range_check
  check (xp_percent between 0 and 100);
