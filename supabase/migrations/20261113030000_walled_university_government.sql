-- University and Government House now sit inside walled, gated compounds on their own reclaimed land.
update public.locations set map_x=-39.0,map_y=89.3,updated_at=now() where slug='michael-university' and city_id='michael_city';
update public.locations set map_x=20.8,map_y=127.6,updated_at=now() where slug='michael-government' and city_id='michael_city';
insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select v.slug,v.name,v.description,'car',v.x,v.y,v.so,true,0,23,'{"buildingType":"carpark"}'::jsonb,'michael_city',v.region
from (values
  ('michael-uni-visitors-n','University Visitor Parking (North)','Visitor parking just inside the University gate.',-23.8,82.6,1015,'University District'),
  ('michael-uni-visitors-s','University Visitor Parking (South)','Visitor parking just inside the University gate.',-23.8,96.0,1016,'University District'),
  ('michael-gov-visitors-w','Government Visitor Parking (West)','Visitor parking just inside the Government House gate.',12.0,117.4,1017,'Civic District'),
  ('michael-gov-visitors-e','Government Visitor Parking (East)','Visitor parking just inside the Government House gate.',29.6,117.4,1018,'Civic District')
) as v(slug,name,description,x,y,so,region)
where not exists (select 1 from public.locations l where l.slug=v.slug);
