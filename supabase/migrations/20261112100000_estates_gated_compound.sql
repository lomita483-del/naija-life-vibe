-- The Estates now sit in a fenced compound on isolated land west of the city; the pin is at the gate.
update public.locations set map_x=-17,map_y=51,updated_at=now() where slug='michael-estates' and city_id='michael_city';
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select v.slug,v.name,v.description,'car',v.x,v.y,v.so,true,0,23,'{"buildingType":"carpark"}'::jsonb,'michael_city','Residential District'
from (values
  ('michael-estate-visitors-n','Estate Visitor Parking (North)','Visitor parking just inside the Estates gate.',-23,45,1013),
  ('michael-estate-visitors-s','Estate Visitor Parking (South)','Visitor parking just inside the Estates gate.',-23,56,1014)
) as v(slug,name,description,x,y,so)
where not exists (select 1 from public.locations l where l.slug=v.slug);
