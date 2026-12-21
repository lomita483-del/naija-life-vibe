-- MICHAEL CITY CIVIC CENTRE & PREMIUM LOUNGE COMPLEX: the Lounge Bar landmark beside City Hall, its venue services and a counter shift at City Hall.
-- Additive only (insert ... on conflict do update); nothing is deleted.
insert into public.locations(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region) values
 ('michael-lounge-bar','Lounge Bar','Premium two-storey lounge beside City Hall: main bar, first-floor lounge with glass balcony and a private VIP lounge.','lounge',73.18,75.77,1037,true,12,4,'{"buildingType":"lounge_bar"}'::jsonb,'michael_city','Civic District')
on conflict (slug) do update set name=excluded.name,description=excluded.description,icon=excluded.icon,map_x=excluded.map_x,map_y=excluded.map_y,activity_config=excluded.activity_config,region=excluded.region;

insert into public.venue_services (slug,sid,name,icon,descr,cost,reward_min,reward_max,cooldown_s,hunger,energy,health,fun,social,hygiene,skill,skill_xp,min_level,game,sort) values
 ('michael-lounge-bar','softdrink','Soft drink','🥤','Chilled and fizzy.',1000,0,0,30,3,2,0,3,1,0,null,0,0,false,1),
 ('michael-lounge-bar','mocktail','Mocktail','🍹','Fruit, mint and ice.',3000,0,0,60,2,3,0,8,3,0,null,0,0,false,2),
 ('michael-lounge-bar','cocktail','Signature cocktail','🍸','The house special.',7000,0,0,120,0,-2,-1,14,8,0,null,0,0,false,3),
 ('michael-lounge-bar','bottle','Bottle service','🍾','A bottle for the table.',45000,0,0,600,0,-3,-2,24,20,0,null,0,0,false,4),
 ('michael-lounge-bar','dance','Dance floor','💃','Hit the dance floor.',0,0,0,300,0,-8,0,18,10,-3,null,0,0,false,5),
 ('michael-lounge-bar','bartend','Bartending shift','🍸','Pour fast without spilling.',0,9000,15000,480,-4,-18,0,0,4,-4,'service',6,0,true,6)
on conflict (slug,sid) do update set name=excluded.name,descr=excluded.descr,cost=excluded.cost,reward_min=excluded.reward_min,reward_max=excluded.reward_max;

insert into public.venue_services (slug,sid,name,icon,descr,cost,reward_min,reward_max,cooldown_s,hunger,energy,health,fun,social,hygiene,skill,skill_xp,min_level,game,sort) values
 ('michael-city-hall','counter','Counter shift','🗂️','Serve citizens at the service counters.',0,8000,14000,900,-3,-14,0,0,4,0,'service',5,0,true,2)
on conflict (slug,sid) do update set name=excluded.name,descr=excluded.descr,reward_min=excluded.reward_min,reward_max=excluded.reward_max;
