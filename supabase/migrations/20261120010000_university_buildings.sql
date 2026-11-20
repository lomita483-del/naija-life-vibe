-- University buildings: every campus building is its own enterable location; campus functions work from any of them; each has activities.
create or replace function public._uni_player(_at_campus boolean default true)
returns table(pid uuid, uid uuid, bal bigint)
language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null then raise exception 'Sign in first.'; end if;
  return query
  select p.id,p.user_id,p.balance
  from public.players p
  left join public.locations l on l.id=p.location_id
  where p.user_id=(select auth.uid()) and not p.is_banned and not p.is_frozen
    and (p.jail_until is null or p.jail_until<=now())
    and (not _at_campus or l.slug='michael-university' or l.slug like 'michael-uni-%')
  for update of p;
  if not found then
    raise exception '%', case when _at_campus then 'You must be at the University Campus in Michael City.' else 'Player not found.' end;
  end if;
end $$;

insert into public.locations (slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
select v.* from (values
('michael-uni-library','University Library','Reading halls, research floor, computer lab and study carrels.','library',-39.0,89.3,1100,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-student-centre','Student Centre','SUG office, lounge, cafeteria, food court, store and information centre.','cafe',-39.0,89.3,1101,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-auditorium','University Auditorium','Convocation hall for matriculation, convocation and big events.','hall',-39.0,89.3,1102,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-lecture-a','Lecture Theatre A','Tiered lecture theatre seating 800.','school',-39.0,89.3,1103,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-lecture-b','Lecture Theatre B','Tiered lecture theatre seating 800.','school',-39.0,89.3,1104,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-research','Research & Innovation Centre','Research labs, practical sessions and the innovation incubator.','lab',-39.0,89.3,1105,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-engineering','Faculty of Engineering','Civil, Mechanical, Electrical and Computer Engineering.','school',-39.0,89.3,1106,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-sciences','Faculty of Sciences','Physics, Chemistry, Biology and Mathematics.','school',-39.0,89.3,1107,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-arts','Faculty of Arts & Humanities','Languages, History and Philosophy.','school',-39.0,89.3,1108,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-social','Faculty of Social Sciences','Economics, Politics, Sociology and Psychology.','school',-39.0,89.3,1109,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-law','Faculty of Law','Lecture halls and the moot court.','school',-39.0,89.3,1110,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-management','Faculty of Management Sciences','Business, Accounting, Banking and Marketing.','school',-39.0,89.3,1111,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-medicine','Faculty of Medicine & Health Sciences','Anatomy, Nursing and the simulation ward.','school',-39.0,89.3,1112,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-sports-hall','Indoor Sports Hall','Indoor courts and event hall.','gym',-39.0,89.3,1113,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-gym','University Gymnasium','Fitness floor, weights and wellness rooms.','gym',-39.0,89.3,1114,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-sports-pavilion','Sports Pavilion','Sports administration, changing rooms and the pitch-side stand.','stadium',-39.0,89.3,1115,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-male-hostel','Male Hostel','Student accommodation: rooms, common room and laundry.','hotel',-39.0,89.3,1116,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-female-hostel','Female Hostel','Student accommodation: rooms, common room and laundry.','hotel',-39.0,89.3,1117,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-hostel-reception','Hostel Reception','Hostel reception, security desk, common rooms, laundry and recreation.','hotel',-39.0,89.3,1118,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District'),
('michael-uni-maintenance','Maintenance Depot','Campus maintenance, utilities and estates office.','office',-39.0,89.3,1119,true,6,22,'{"buildingType":"university_part"}'::jsonb,'michael_city','University District')
) as v(slug,name,description,icon,map_x,map_y,sort_order,enabled,opening_hour,closing_hour,activity_config,city_id,region)
where not exists (select 1 from public.locations l where l.slug=v.slug);

insert into public.venue_services (slug,sid,name,icon,descr,cost,reward_min,reward_max,cooldown_s,hunger,energy,health,fun,social,hygiene,skill,skill_xp,min_level,game,sort) values
('michael-uni-library','research','Library research','🔬','Dig through journals for your project.',0,0,0,600,-3,-12,0,0,0,0,'study',8,0,true,1),
('michael-uni-library','assignment','Write an assignment','📝','Draft and submit a course assignment.',0,0,0,600,-4,-12,0,0,0,0,'study',7,0,false,2),
('michael-uni-library','assistant','Library assistant shift','📚','Shelve books and run the circulation desk.',0,5500,9000,480,-5,-16,0,0,3,0,'service',5,0,true,3),
('michael-uni-student-centre','bukka','Cafeteria meal','🍲','A proper plate at the campus cafeteria.',1800,0,0,60,35,4,2,4,2,0,null,0,0,false,4),
('michael-uni-student-centre','sug_meeting','Attend a SUG meeting','🗳️','Student Union Government weekly meeting.',0,0,0,900,-2,-6,0,0,8,0,'leadership',6,0,false,5),
('michael-uni-student-centre','sug_vote','Vote in the SUG election','🗳️','Cast your vote for the next Student Union executive.',0,0,0,3600,0,-2,0,2,4,0,'leadership',4,0,false,6),
('michael-uni-student-centre','campaign','Campaign for a candidate','📣','Hand out flyers and rally voters.',0,0,0,900,-4,-14,0,2,10,0,'leadership',8,0,true,7),
('michael-uni-student-centre','society','Join a society event','🎉','Drama, debate or cultural night.',1000,0,0,900,0,-8,0,22,12,0,null,0,0,false,8),
('michael-uni-student-centre','cafe_shift','Cafeteria shift','🍳','Serve lunch to hungry students.',0,4500,8000,480,-6,-18,0,0,3,-6,'cooking',6,0,true,9),
('michael-uni-auditorium','public_lecture','Attend a public lecture','🎙️','A visiting professor speaks.',0,0,0,900,-2,-8,0,3,4,0,'study',8,0,false,10),
('michael-uni-auditorium','debate','Student debate night','🗣️','Argue the motion before the house.',0,0,0,1200,-3,-10,0,10,8,0,'leadership',7,0,true,11),
('michael-uni-auditorium','graduation_usher','Convocation usher','🎓','Usher guests at convocation.',0,6000,10000,900,-4,-14,0,0,5,0,'service',5,0,false,12),
('michael-uni-lecture-a','lecture','Sit a lecture','📚','Take notes through a full lecture.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,13),
('michael-uni-lecture-a','ta','Teaching assistant shift','🧑‍🏫','Help the lecturer with registers and handouts. Needs Study level 2.',0,8000,13000,900,-5,-18,0,0,3,0,'study',6,2,true,14),
('michael-uni-lecture-b','lecture','Sit a lecture','📚','Take notes through a full lecture.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,15),
('michael-uni-lecture-b','ta','Teaching assistant shift','🧑‍🏫','Help the lecturer with registers and handouts. Needs Study level 2.',0,8000,13000,900,-5,-18,0,0,3,0,'study',6,2,true,16),
('michael-uni-research','practical','Lab practical session','🧪','Run a practical and write up the report.',0,0,0,600,-4,-14,0,0,0,0,'research',8,0,true,17),
('michael-uni-research','ra','Research assistant job','🔭','Support a research project. Needs Research level 2.',0,9000,15000,900,-6,-22,0,0,2,-4,'research',8,2,true,18),
('michael-uni-research','incubator','Pitch at the incubator','💡','Present a start-up idea to mentors.',0,0,0,1200,-2,-10,0,6,6,0,'trading',6,0,true,19),
('michael-uni-engineering','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,20),
('michael-uni-engineering','practical','Workshop practical','⚙️','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'mechanic',8,0,true,21),
('michael-uni-engineering','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,22),
('michael-uni-sciences','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,23),
('michael-uni-sciences','practical','Lab practical','🧪','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'research',8,0,true,24),
('michael-uni-sciences','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,25),
('michael-uni-arts','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,26),
('michael-uni-arts','practical','Drama rehearsal','🎭','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'service',8,0,true,27),
('michael-uni-arts','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,28),
('michael-uni-social','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,29),
('michael-uni-social','practical','Seminar debate','🗣️','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'service',8,0,true,30),
('michael-uni-social','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,31),
('michael-uni-law','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,32),
('michael-uni-law','practical','Moot court session','⚖️','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'service',8,0,true,33),
('michael-uni-law','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,34),
('michael-uni-management','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,35),
('michael-uni-management','practical','Trading simulation','📈','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'trading',8,0,true,36),
('michael-uni-management','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,37),
('michael-uni-medicine','tutorial','Attend a tutorial','📖','Small-group tutorial with a lecturer.',0,0,0,600,-3,-10,0,0,2,0,'study',6,0,false,38),
('michael-uni-medicine','practical','Clinical simulation','🩺','Hands-on session for your course.',0,0,0,900,-4,-14,0,2,2,0,'medical',8,0,true,39),
('michael-uni-medicine','dept_shift','Department assistant shift','🗂️','Help the departmental office.',0,5000,8500,480,-4,-14,0,0,3,0,'service',5,0,false,40),
('michael-uni-gym','weights','Lift weights','🏋️','Student rate. Time your reps.',1500,0,0,240,-6,-15,2,6,0,-6,'strength',6,0,true,41),
('michael-uni-gym','treadmill','Treadmill run','🏃','Steady cardio. Builds stamina.',1000,0,0,240,-5,-12,3,5,0,-6,'stamina',6,0,false,42),
('michael-uni-gym','boxing','Boxing bag','🥊','Hit the bag on the beat.',2000,0,0,300,-7,-18,2,10,2,-8,'strength',8,0,true,43),
('michael-uni-sports-hall','match','Join a pick-up match','🏀','Basketball or volleyball with students.',0,0,0,600,-6,-18,2,15,8,-8,'stamina',8,0,true,44),
('michael-uni-sports-hall','intramural','Inter-faculty competition','🏆','Enter the faculty tournament; a strong score pays prize money.',1500,3000,15000,1800,-8,-22,0,12,8,-10,'stamina',10,0,true,45),
('michael-uni-sports-pavilion','pitch','Football on the pitch','⚽','Kick about on the campus pitch.',0,0,0,600,-6,-18,2,15,8,-8,'stamina',8,0,true,46),
('michael-uni-sports-pavilion','ground','Groundskeeper shift','🌱','Mark lines and cut the grass.',0,5000,8000,600,-6,-18,0,0,0,-8,'strength',4,0,false,47),
('michael-uni-sports-pavilion','admin_sports','Sports office clerk','📋','Handle fixtures and kit.',0,5000,8000,480,-3,-12,0,0,3,0,'service',4,0,false,48),
('michael-uni-male-hostel','rest','Rest in your room','🛏️','Sleep it off to recover energy.',0,0,0,600,-3,25,3,0,0,10,null,0,0,false,49),
('michael-uni-male-hostel','social_night','Hostel social night','🎶','Music, snacks and gist with neighbours.',500,0,0,1200,0,-4,0,15,12,0,null,0,0,false,50),
('michael-uni-male-hostel','laundry','Do laundry','🧺','Fresh clothes.',300,0,0,300,0,-2,0,0,0,30,null,0,0,false,51),
('michael-uni-female-hostel','rest','Rest in your room','🛏️','Sleep it off to recover energy.',0,0,0,600,-3,25,3,0,0,10,null,0,0,false,52),
('michael-uni-female-hostel','social_night','Hostel social night','🎶','Music, snacks and gist with neighbours.',500,0,0,1200,0,-4,0,15,12,0,null,0,0,false,53),
('michael-uni-female-hostel','laundry','Do laundry','🧺','Fresh clothes.',300,0,0,300,0,-2,0,0,0,30,null,0,0,false,54),
('michael-uni-hostel-reception','desk','Hostel desk shift','🛎️','Run reception and the visitor register.',0,4500,7500,480,-4,-14,0,0,3,0,'service',5,0,false,55),
('michael-uni-hostel-reception','security','Hostel security shift','💂','Watch the security desk.',0,6000,10000,600,-4,-16,0,0,0,-4,'service',5,0,false,56),
('michael-uni-hostel-reception','rec','Recreation room games','🎮','Table football and board games.',0,0,0,600,0,-4,0,18,10,0,null,0,0,false,57),
('michael-uni-maintenance','works','Campus works shift','🔧','Fix lights, taps and doors around campus.',0,6000,10000,600,-6,-20,0,0,0,-10,'mechanic',6,0,true,58)
on conflict (slug,sid) do update set name=excluded.name,icon=excluded.icon,descr=excluded.descr,cost=excluded.cost,reward_min=excluded.reward_min,reward_max=excluded.reward_max,cooldown_s=excluded.cooldown_s,hunger=excluded.hunger,energy=excluded.energy,health=excluded.health,fun=excluded.fun,social=excluded.social,hygiene=excluded.hygiene,skill=excluded.skill,skill_xp=excluded.skill_xp,min_level=excluded.min_level,game=excluded.game,sort=excluded.sort;
