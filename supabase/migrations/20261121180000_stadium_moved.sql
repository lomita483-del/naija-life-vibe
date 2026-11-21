-- Michael City Stadium now stands on the lawn west of the old ring road: centre (54, -136).
update public.locations set map_x = 50 + 54 / 4.608, map_y = 50 + (-136 + 28) / 5.2224, updated_at = now() where slug = 'michael-stadium';
