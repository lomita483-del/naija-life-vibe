-- MICHAEL CITY VILLAGE: enterable buildings. The village lies north of the city (map_y below -90), so the map range is widened.
alter table public.locations drop constraint if exists locations_map_y_check;
alter table public.locations add constraint locations_map_y_check check (map_y between -200 and 190);
insert into public.locations
  (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
values
  ('village-general-store','Village General Store','The village general store: rice, beans, garri, oil, soap and cold drinks.','shop',75.61,-91.31,1100,true,6,22,'{"buildingType":"grocery"}'::jsonb,'michael_city','Michael City Village'),
  ('village-provisions','Village Provisions','Provisions shop for bread, sachet water, airtime and small things.','shop',79.73,-91.31,1101,true,6,22,'{"buildingType":"convenience"}'::jsonb,'michael_city','Michael City Village'),
  ('village-building-materials','Village Building Materials','Cement, zinc, nails and paint for the next building project.','shop',83.85,-91.31,1102,true,6,22,'{"buildingType":"retail"}'::jsonb,'michael_city','Michael City Village'),
  ('village-bukka','Village Bukka','The village bukka: pounded yam, soup, rice and stew served hot.','food',87.98,-91.31,1103,true,6,22,'{"buildingType":"food"}'::jsonb,'michael_city','Michael City Village'),
  ('village-barber','Village Barber','Barbing salon. Clippers buzzing and gist all day.','boutique',92.10,-91.31,1104,true,6,22,'{"buildingType":"boutique"}'::jsonb,'michael_city','Michael City Village'),
  ('village-tailor','Village Tailor','Tailor. Ankara and lace sewn to measure.','boutique',96.22,-91.31,1105,true,6,22,'{"buildingType":"boutique"}'::jsonb,'michael_city','Michael City Village'),
  ('village-phones','Village Phones & Electronics','Phones, chargers, radios and generators.','shop',100.35,-91.31,1106,true,6,22,'{"buildingType":"retail"}'::jsonb,'michael_city','Michael City Village'),
  ('village-drinking-spot','Village Drinking Spot','The drinking spot. Cold beer and loud music after work.','bar',104.47,-91.31,1107,true,12,23,'{"buildingType":"bar"}'::jsonb,'michael_city','Michael City Village'),
  ('village-mechanic-workshop','Village Mechanic Workshop','Mechanic & auto service with three bays, an engine hoist and a pit.','fuel',17.45,-76.76,1108,true,6,22,'{"buildingType":"gas"}'::jsonb,'michael_city','Michael City Village'),
  ('village-spare-parts','Village Spare Parts','Tyres, brake pads, batteries and used engines.','shop',25.48,-77.14,1109,true,6,22,'{"buildingType":"retail"}'::jsonb,'michael_city','Michael City Village'),
  ('village-welding-works','Village Welding Works','Gates, burglar-proof and trailer frames, sparks flying.','shop',29.38,-77.53,1110,true,6,22,'{"buildingType":"retail"}'::jsonb,'michael_city','Michael City Village'),
  ('village-market','Village Market','Open market: yams, tomatoes, fabric, pots and pepper. Bargain hard.','market',23.31,-91.79,1111,true,6,22,'{"buildingType":"market"}'::jsonb,'michael_city','Michael City Village'),
  ('village-community-hall','Village Community Hall','The meeting pavilion where elders settle matters and the village gathers.','office',56.66,-91.70,1112,true,6,22,'{"buildingType":"office"}'::jsonb,'michael_city','Michael City Village'),
  ('village-border-post','Michael City Village Border Post','Border checkpoint in the middle of the bridge. Officers check papers.','police',67.08,-30.04,1113,true,6,22,'{"buildingType":"police"}'::jsonb,'michael_city','Michael City Village'),
  ('village-refinery-office','Village Refinery Office','Administration block of the refinery: permits, shifts and safety briefings.','office',97.20,-151.82,1114,true,6,22,'{"buildingType":"office"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-1','Village House 1','A family home in the village.','house',5.51,-92.24,1115,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-2','Village House 2','A family home in the village.','house',35.56,-106.82,1116,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-3','Village House 3','A family home in the village.','house',98.69,-106.44,1117,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-4','Village House 4','A family home in the village.','house',106.49,-105.42,1118,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-5','Village House 5','A family home in the village.','house',117.91,-92.06,1119,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-6','Village House 6','A family home in the village.','house',55.58,-76.77,1120,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-7','Village House 7','A family home in the village.','house',29.45,-114.94,1121,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-8','Village House 8','A family home in the village.','house',53.42,-115.97,1122,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-9','Village House 9','A family home in the village.','house',130.69,-115.59,1123,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-10','Village House 10','A family home in the village.','house',49.37,-131.06,1124,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-11','Village House 11','A family home in the village.','house',56.83,-131.40,1125,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village'),
  ('village-house-12','Village House 12','A family home in the village.','house',72.79,-149.83,1126,true,6,22,'{"buildingType":"house"}'::jsonb,'michael_city','Michael City Village')
on conflict (slug) do update set name=excluded.name,description=excluded.description,icon=excluded.icon,
  map_x=excluded.map_x,map_y=excluded.map_y,enabled=true,activity_config=excluded.activity_config,
  city_id=excluded.city_id,region=excluded.region,updated_at=now();
