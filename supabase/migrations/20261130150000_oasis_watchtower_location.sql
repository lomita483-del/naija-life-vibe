-- OASIS WATCHTOWER: the enterable island tower (security lobby + glass observation deck)
insert into public.locations (slug, name, description, icon, map_x, map_y, sort_order, enabled, opening_hour, closing_hour, activity_config, city_id, region)
select 'michael-island-tower', 'OASIS WATCHTOWER', 'The island watchtower: a security lobby, control room and a lift up to a 54 m glass observation deck with telescopes, radar and a bar.',
       icon, 304, 90, sort_order, enabled, opening_hour, closing_hour, activity_config, city_id, region
from public.locations where slug = 'michael-island'
  and not exists (select 1 from public.locations where slug = 'michael-island-tower');
