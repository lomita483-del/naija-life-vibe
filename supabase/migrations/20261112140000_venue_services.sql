-- Building services: every key building in Michael City offers things to do (eat, work out, work a shift, relax, explore).
-- Server-driven catalog; the player must be at the building; costs/rewards/cooldowns are enforced here.
create table if not exists public.venue_services (
  slug text not null, sid text not null, name text not null, icon text not null default '⭐', descr text not null default '',
  cost bigint not null default 0, reward_min bigint not null default 0, reward_max bigint not null default 0, cooldown_s int not null default 120,
  hunger int not null default 0, energy int not null default 0, health int not null default 0, fun int not null default 0, social int not null default 0, hygiene int not null default 0,
  skill text, skill_xp int not null default 0, min_level int not null default 0, game boolean not null default false, sort int not null default 0,
  primary key (slug,sid)
);
create table if not exists public.player_skills (player_id uuid not null references public.players(id) on delete cascade, skill text not null, xp int not null default 0, primary key (player_id,skill));
alter table public.venue_services enable row level security;
alter table public.player_skills enable row level security;

insert into public.venue_services (slug,sid,name,icon,descr,cost,reward_min,reward_max,cooldown_s,hunger,energy,health,fun,social,hygiene,skill,skill_xp,min_level,game,sort) values
-- Gym
('michael-gym','weights','Lift weights','🏋️','Time your reps for a stronger session.',3000,0,0,240,-6,-15,2,6,0,-6,'strength',6,0,true,1),
('michael-gym','treadmill','Treadmill run','🏃','Steady cardio. Builds stamina.',2000,0,0,240,-5,-12,3,5,0,-6,'stamina',6,0,false,2),
('michael-gym','boxing','Boxing bag','🥊','Hit the bag on the beat.',4000,0,0,300,-7,-18,2,10,2,-8,'strength',8,0,true,3),
('michael-gym','sauna','Sauna & shower','🧖','Relax, clean up, recover.',5000,0,0,600,0,6,2,6,0,40,null,0,0,false,4),
-- Food
('michael-food-stalls','jollof','Jollof rice & chicken','🍛','A proper plate.',2500,0,0,60,35,4,2,4,0,0,null,0,0,false,1),
('michael-food-stalls','suya','Suya & onions','🍢','Spicy, smoky, quick.',1800,0,0,45,22,2,0,5,2,0,null,0,0,false,2),
('michael-food-stalls','zobo','Zobo drink','🥤','Cold and sweet.',500,0,0,30,5,4,0,2,0,0,null,0,0,false,3),
('michael-food-stalls','cook','Cooking shift','👩‍🍳','Help at the stall. Hit the timing for a bigger tip.',0,6000,13000,420,-8,-20,0,0,3,-10,'cooking',8,0,true,4),
('michael-groceries-stores','snack','Snack pack','🍪','Quick bite.',600,0,0,30,10,0,0,2,0,0,null,0,0,false,1),
('michael-groceries-stores','groceries','Cook a meal at home','🥘','Buy groceries for a full meal.',4000,0,0,120,45,5,3,0,0,0,'cooking',3,0,false,2),
('michael-groceries-stores','packer','Shelf-stacking shift','📦','Stock the shelves.',0,5000,9000,420,-6,-18,0,0,2,-6,'strength',4,0,true,3),
('michael-convenience-store','energy','Energy drink','⚡','Instant boost.',1000,0,0,60,0,15,0,2,0,0,null,0,0,false,1),
('michael-convenience-store','water','Bottled water','💧','Stay fresh.',200,0,0,30,0,3,1,0,0,0,null,0,0,false,2),
('michael-convenience-store','cashier','Cashier shift','🧾','Serve customers fast.',0,5500,9500,420,-5,-16,0,0,3,-4,'service',6,0,true,3),
-- Gas station & mechanic
('michael-gas-station','attendant','Pump attendant shift','⛽','Fill tanks quickly and accurately.',0,6000,10000,420,-6,-16,0,0,2,-10,'mechanic',4,0,true,1),
('michael-gas-station','mechanic','Mechanic helper','🔧','Assist the mechanic. Needs a little experience.',0,9000,15000,600,-8,-24,0,0,0,-14,'mechanic',8,1,true,2),
('michael-gas-station','snack','Gas station snack','🥜','Road food.',800,0,0,30,8,0,0,1,0,0,null,0,0,false,3),
-- Hospital / pharmacy
('michael-hospital','nurse','Night-shift nurse aide','🩺','Help on the ward. Timing matters.',0,12000,22000,900,-8,-28,0,0,2,-6,'medical',10,0,true,1),
('michael-pharmacy','vitamins','Vitamins','💊','A small lift.',2500,0,0,180,0,10,5,0,0,0,null,0,0,false,1),
('michael-pharmacy','painkiller','Pain relief','🩹','Feel better.',1500,0,0,120,0,0,10,0,0,0,null,0,0,false,2),
-- Cinema, bar, lounge, nightlife, stadium
('michael-movie-theater','movie','Watch a movie','🎬','Sit back with popcorn.',4500,0,0,600,5,-5,0,30,8,0,null,0,0,false,1),
('michael-movie-theater','vip','VIP screening','🍿','Reclining seats and snacks.',9000,0,0,900,12,2,0,40,12,0,null,0,0,false,2),
('michael-movie-theater','usher','Usher shift','🎟️','Show people to their seats.',0,5000,8500,420,-4,-12,0,0,3,0,'service',4,0,true,3),
('michael-bar','softdrink','Soft drink','🥤','Cold one.',800,0,0,30,3,2,0,3,1,0,null,0,0,false,1),
('michael-bar','bartend','Bartending shift','🍸','Pour fast without spilling.',0,8000,14000,480,-4,-18,0,0,4,-4,'service',6,0,true,2),
('michael-lounge','shisha','Shisha & chill','💨','Unwind with friends.',5000,0,0,300,0,-3,-1,15,10,-5,null,0,0,false,1),
('michael-nightlife-venue','dance','Dance floor entry','💃','Enter and dance all night.',3000,0,0,300,-3,-12,0,25,15,-6,null,0,0,false,1),
('michael-stadium','ticket','Match-day ticket','🏟️','Cheer the home team.',3000,0,0,300,2,-6,0,20,10,0,null,0,0,false,1),
('michael-stadium','steward','Steward shift','🦺','Guide the crowds.',0,7000,12000,600,-5,-20,0,0,3,-8,'service',5,0,true,2),
-- Beach, parks, islands
('michael-beach','swim','Go for a swim','🏊','Free and refreshing.',0,0,0,300,-3,-10,2,15,0,20,'stamina',4,0,false,1),
('michael-beach','fishing','Fishing','🎣','Bait costs ₦1,000. Time the catch for bigger fish.',1000,0,9000,240,-3,-6,0,8,0,0,'fishing',5,0,true,2),
('michael-beach','jetski','Jet ski rental','🚤','Ride the waves.',8000,0,0,600,-4,-15,0,30,3,-4,null,0,0,false,3),
('michael-social-grounds','jog','Park jog','🌳','Easy loop around the grounds.',0,0,0,240,-4,-10,3,8,2,-4,'stamina',4,0,false,1),
('michael-social-grounds','picnic','Picnic','🧺','Snacks on the grass.',2000,0,0,300,18,3,0,12,6,0,null,0,0,false,2),
('michael-mountain-carpark','hike','Hike to the summit','🏔️','Park here and climb the mountain on foot. Finish the climb for a big boost.',0,0,0,900,-10,-25,3,25,0,-10,'stamina',10,0,false,1),
('michael-mountain-carpark','photo','Summit photo spot','📸','Capture the view from the lookout.',0,0,0,600,0,-5,0,15,0,0,null,0,0,false,2),
('michael-volcano-carpark','crater','Crater-rim trek','🌋','Park here and walk up to the crater rim.',0,0,0,900,-10,-25,3,28,0,-12,'stamina',10,0,false,1),
('michael-volcano-carpark','ranger','Volcano ranger patrol','🧭','Patrol the trails. Good pay for a long walk.',0,10000,18000,1200,-8,-25,0,0,0,-10,'stamina',8,0,true,2),
-- Jobs and civic
('michael-job-board','delivery','Delivery run','📦','Pick up and drop parcels across town.',0,7000,12000,420,-6,-20,0,0,0,-6,'driving',6,0,true,1),
('michael-job-board','taxi','Taxi shift','🚕','Needs a licence (take the driving test).',0,12000,20000,600,-6,-24,0,0,3,-8,'driving',8,2,true,2),
('michael-job-board','security','Security guard shift','💂','Watch the gate.',0,9000,14000,600,-6,-25,0,0,0,-8,'service',5,0,false,3),
('michael-employment-center','training','Skills training','🎓','Free short course.',0,0,0,900,-3,-10,0,0,3,0,'service',10,0,false,1),
('michael-license-center','drivingtest','Driving test','🚦','Pass the test to unlock taxi work.',5000,0,0,3600,-2,-8,0,3,0,0,'driving',40,0,true,1),
('michael-university','library','Study in the library','📚','Quiet study session.',0,0,0,600,-3,-10,0,0,0,0,'study',6,0,false,1),
('michael-federal-court','jury','Jury duty','⚖️','Serve on a jury.',0,10000,15000,1800,-4,-15,0,0,2,0,'service',4,0,false,1),
('michael-city-hall','volunteer','Volunteer at City Hall','🏛️','Help citizens with forms.',0,4000,7000,600,-3,-12,0,0,4,0,'service',4,0,false,1),
('michael-seaport','docker','Dockworker shift','⚓','Load crates. Timing keeps the crane steady.',0,12000,20000,900,-8,-30,0,0,0,-12,'strength',8,0,true,1),
('michael-airport','baggage','Baggage handler shift','🧳','Sort bags onto the belt.',0,10000,16000,900,-6,-24,0,0,0,-8,'strength',6,0,true,1),
('michael-airport','lounge','Airport lounge pass','🛋️','Rest before the next flight.',15000,0,0,900,10,22,2,12,3,5,null,0,0,false,2),
('michael-market-square','stall','Sell at a market stall','🛒','Haggle well and tips add up.',0,5000,15000,480,-5,-20,0,0,4,-6,'trading',6,0,true,1),
('michael-market-square','fruit','Fresh fruit','🍉','Quick healthy snack.',1500,0,0,45,12,3,2,2,0,0,null,0,0,false,2),
('michael-boutique','clerk','Boutique clerk shift','👗','Help shoppers.',0,7000,12000,480,-4,-14,0,0,3,0,'service',5,0,true,1),
('michael-retail-shops','clerk','Retail clerk shift','🛍️','Work the floor.',0,6500,11000,480,-4,-14,0,0,3,0,'service',5,0,true,1),
('michael-car-dealership','sales','Sales assistant shift','🚗','Greet buyers and show cars.',0,9000,15000,600,-4,-16,0,0,4,0,'trading',6,0,true,1),
('michael-auction-house','runner','Auction runner','🔨','Carry lots and keep the pace.',0,7000,12000,600,-4,-16,0,0,3,0,'service',5,0,true,1)
on conflict (slug,sid) do update set name=excluded.name,icon=excluded.icon,descr=excluded.descr,cost=excluded.cost,reward_min=excluded.reward_min,reward_max=excluded.reward_max,cooldown_s=excluded.cooldown_s,hunger=excluded.hunger,energy=excluded.energy,health=excluded.health,fun=excluded.fun,social=excluded.social,hygiene=excluded.hygiene,skill=excluded.skill,skill_xp=excluded.skill_xp,min_level=excluded.min_level,game=excluded.game,sort=excluded.sort;

create or replace function public._skill_lvl(_xp int) returns int language sql immutable set search_path='' as $$ select least(10,floor(sqrt(greatest(_xp,0)/10.0))::int) $$;

create or replace function public.venue_catalog(_slug text) returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
    'items',coalesce((select json_agg(json_build_object('sid',s.sid,'name',s.name,'icon',s.icon,'descr',s.descr,'cost',s.cost,'reward_min',s.reward_min,'reward_max',s.reward_max,
        'hunger',s.hunger,'energy',s.energy,'health',s.health,'fun',s.fun,'social',s.social,'hygiene',s.hygiene,'skill',s.skill,'min_level',s.min_level,'game',s.game,
        'wait',greatest(0,ceil(extract(epoch from coalesce((select c.until from public.rp_cooldown c where c.player_id=me and c.key='venue:'||s.slug||':'||s.sid),now())-now()))::int)) order by s.sort)
      from public.venue_services s where s.slug=_slug),'[]'::json),
    'skills',coalesce((select json_object_agg(skill,json_build_object('xp',xp,'level',public._skill_lvl(xp))) from public.player_skills where player_id=me),'{}'::json));
end $$;

create or replace function public.venue_do(_slug text,_sid text,_score int default 50) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.venue_services%rowtype; sc int:=greatest(0,least(100,coalesce(_score,50))); lvl int:=0; xp int:=0;
  pay bigint:=0; p public.players%rowtype; uid uuid:=(select auth.uid()); gain int;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,_slug,'building');
  select * into s from public.venue_services where slug=_slug and sid=_sid;
  if not found then raise exception 'That service is not available here.'; end if;
  if not s.game then sc:=60; end if;
  select * into p from public.players where id=me for update;
  if s.skill is not null then select coalesce(max(ps.xp),0) into xp from public.player_skills ps where ps.player_id=me and ps.skill=s.skill; lvl:=public._skill_lvl(xp); end if;
  if lvl<s.min_level then raise exception 'You need % level % first.',initcap(s.skill),s.min_level; end if;
  if s.energy<0 and p.energy < -s.energy then raise exception 'You are too tired. Eat or rest first.'; end if;
  perform public._rp_cd(me,'venue:'||_slug||':'||_sid,s.cooldown_s);
  if s.cost>0 then perform public._uni_pay(me,uid,s.cost,'venue_'||s.sid,json_build_object('venue',_slug)::jsonb); end if;
  if s.reward_max>0 then
    pay:=round((s.reward_min+(s.reward_max-s.reward_min)*sc/100.0)*(1+0.05*lvl));
    if s.sid='fishing' and sc<30 then pay:=0; end if;
    if pay>0 then perform public._credit(me,uid,pay,'venue_'||s.sid,json_build_object('venue',_slug,'score',sc)::jsonb); end if;
  end if;
  update public.players set hunger=greatest(0,least(100,hunger+s.hunger)), energy=greatest(0,least(100,energy+s.energy)), health=greatest(0,least(100,health+s.health)) where id=me;
  update public.lagos_hustle_state set fun=greatest(0,least(100,fun+s.fun)), social=greatest(0,least(100,social+s.social)), hygiene=greatest(0,least(100,hygiene+s.hygiene)) where player_id=me;
  if s.skill is not null and s.skill_xp>0 then
    gain:=round(s.skill_xp*(0.5+sc/100.0));
    insert into public.player_skills(player_id,skill,xp) values(me,s.skill,gain) on conflict(player_id,skill) do update set xp=public.player_skills.xp+gain;
  end if;
  return json_build_object('ok',true,'name',s.name,'paid',s.cost,'earned',pay,'score',sc,'skill',s.skill,'gain',coalesce(gain,0),'level_before',lvl,
    'level_after',case when s.skill is null then 0 else public._skill_lvl(xp+coalesce(gain,0)) end);
end $$;

revoke all on function public.venue_catalog(text), public.venue_do(text,text,int) from public, anon;
grant execute on function public.venue_catalog(text), public.venue_do(text,text,int) to authenticated;
