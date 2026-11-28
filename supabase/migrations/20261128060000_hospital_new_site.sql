-- Hospital moved off the roundabout onto the squared block on the north-east lawn (world 140,-175).
update public.locations set map_x=80.4, map_y=16.5, updated_at=now() where slug='michael-hospital';
-- Roundabout ring pieces were rebuilt as one clean ring: drop old admin pin overrides on them (roads 102 and 105).
update public.city_furn_overrides set rot=0 where building='__mc_pins__' and key in ('n102','n105');
