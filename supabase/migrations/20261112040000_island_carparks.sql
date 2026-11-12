-- Islands lie outside the old 0..100 map range.
alter table public.locations drop constraint if exists locations_map_x_check;
alter table public.locations drop constraint if exists locations_map_y_check;
alter table public.locations add constraint locations_map_x_check check (map_x between -90 and 190);
alter table public.locations add constraint locations_map_y_check check (map_y between -90 and 190);
-- Car parks (central, Summit Island, Ember Island) and the gym's new home on Summit Island.
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select v.slug,v.name,v.description,'car',v.x,v.y,v.so,true,0,23,'{"buildingType":"carpark"}'::jsonb,'michael_city',v.region
from (values
  ('michael-central-carpark','Central Car Park','Public car park north-east of the roundabout.',58,34,1010,'Entertainment District'),
  ('michael-mountain-carpark','Summit Island Car Park','Park here, then hike or cycle up the mountain.',123,38,1011,'Beachfront District'),
  ('michael-volcano-carpark','Ember Island Car Park','Park here, then explore the volcano on foot.',114,109,1012,'Beachfront District')
) as v(slug,name,description,x,y,so,region)
where not exists (select 1 from public.locations l where l.slug=v.slug);
update public.locations set map_x=125,map_y=30,region='Beachfront District',updated_at=now() where slug='michael-gym' and city_id='michael_city';
