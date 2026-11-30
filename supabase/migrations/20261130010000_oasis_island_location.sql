-- Map coordinates may now reach the island, which lies east of the old map edge.
alter table public.locations drop constraint if exists locations_map_x_check;
alter table public.locations add constraint locations_map_x_check check (map_x >= -90 and map_x <= 330);

-- The old "Island (Bridge Access)" placeholder becomes OASIS ISLAND: the private luxury estate east of the city, reached by a long bridge.
update public.locations set
  name = 'OASIS ISLAND',
  description = 'Private luxury island estate: penthouse mansion on the hill, watchtower, pool, helipad, yacht pier and private beach. Reached by the Oasis Island Bridge.',
  map_x = 302, map_y = 93
where slug = 'michael-island';
