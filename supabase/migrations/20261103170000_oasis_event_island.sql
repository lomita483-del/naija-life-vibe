-- Add the standalone event venue as an Oasis destination, matching the map coordinates used by the 3D island scene.
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,region,city_id)
values (
  'oasis-event-island',
  'Oasis Event Island',
  'A waterfront destination featuring a glowing open-air amphitheatre, red grandstand seating, a palm-lined promenade, food stalls and the afterparty plaza.',
  'music-2',
  87,
  9,
  90,
  'Event Island',
  'oasis'
)
on conflict (slug) do update set
  name=excluded.name,
  description=excluded.description,
  icon=excluded.icon,
  map_x=excluded.map_x,
  map_y=excluded.map_y,
  sort_order=excluded.sort_order,
  region=excluded.region,
  city_id=excluded.city_id,
  enabled=true;
