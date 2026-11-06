-- University lifecycle: registration -> matriculation -> 3-day lecture cycle -> CBT exam -> CGPA -> degree.
-- All rules (fees, attendance windows, exam answers, grading) are enforced here, not in the browser.

create table if not exists public.university_majors (
  code text primary key,
  name text not null,
  degree text not null,
  tuition bigint not null,
  perk text not null,
  passage text not null,
  questions jsonb not null
);
create table if not exists public.university_students (
  player_id uuid primary key references public.players(id) on delete cascade,
  major text references public.university_majors(code),
  status text not null default 'unregistered' check (status in ('unregistered','registered','active','graduated')),
  semester int not null default 1,
  tuition_paid boolean not null default false,
  matric_number text unique,
  cycle_start date,
  attended int[] not null default '{}',
  studied boolean not null default false,
  exam_taken boolean not null default false,
  cgpa numeric(3,2),
  degree_class text,
  graduated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.university_results (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  semester int not null,
  correct int not null,
  percent numeric(5,1) not null,
  grade text not null,
  points numeric(2,1) not null,
  passed boolean not null,
  studied boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists university_results_player_idx on public.university_results(player_id, created_at);
alter table public.university_majors enable row level security;
alter table public.university_students enable row level security;
alter table public.university_results enable row level security;
revoke all on public.university_majors, public.university_students, public.university_results from anon, authenticated;

insert into public.university_majors(code,name,degree,tuition,perk,passage,questions) values
('MECH','Mechanical Engineering','B.Eng.',90000,'Vehicle tuning, custom engine fabrication and high-payout mechanical repair jobs.',
 'Thermodynamics governs how engines turn heat into motion. The first law states that energy is conserved: the heat added to a gas equals the change in its internal energy plus the work it does. In a four-stroke petrol engine, intake draws in an air-fuel mixture, compression raises its pressure and temperature, a spark begins combustion during the power stroke, and the exhaust stroke expels the burnt gases. The second law says no engine can convert all heat into work; some must be rejected to a colder sink, so thermal efficiency is always below 100%. The Otto cycle idealises a petrol engine, and its efficiency rises with the compression ratio, which is why tuners machine cylinder heads. A higher ratio also raises the risk of knock, uncontrolled combustion that can damage pistons. Cooling systems and lubricants remove waste heat and reduce friction so the engine stays within safe temperatures.',
 '[{"q":"Which stroke ignites the air-fuel mixture in a four-stroke engine?","o":["Intake","Compression","Power","Exhaust"],"a":2},
   {"q":"According to the passage, what does the second law of thermodynamics imply?","o":["Energy can be created","No engine converts all heat into work","Efficiency can reach 100%","Friction is useless"],"a":1},
   {"q":"Which cycle idealises a petrol engine?","o":["Otto","Diesel","Rankine","Brayton"],"a":0},
   {"q":"Raising the compression ratio does what?","o":["Lowers efficiency","Raises efficiency but increases knock risk","Removes the need for cooling","Stops combustion"],"a":1},
   {"q":"What is knock?","o":["A noisy exhaust","Uncontrolled combustion that can damage pistons","A cooling fault","A fuel leak"],"a":1},
   {"q":"What is the job of cooling systems and lubricants?","o":["Increase compression","Remove waste heat and reduce friction","Ignite the mixture","Expel exhaust gas"],"a":1}]'::jsonb),
('MED','Medicine & Surgery','MBBS',150000,'Paramedic roles, crafting high-tier medical kits and hospital management features.',
 'The human circulatory system moves blood through a closed network of vessels driven by the heart. The heart has four chambers: the right atrium receives deoxygenated blood from the body and passes it to the right ventricle, which pumps it to the lungs through the pulmonary artery. Oxygenated blood returns to the left atrium, moves to the left ventricle, and is pumped through the aorta to the body. Valves keep blood flowing one way. Arteries carry blood away from the heart under high pressure and have thick muscular walls, while veins return blood at low pressure and rely on valves. Capillaries are microscopic vessels where oxygen, nutrients and waste are exchanged with tissues. Blood pressure is written as systolic over diastolic, the pressure during contraction and relaxation. A clinician diagnoses by combining history, examination and tests, beginning with airway, breathing and circulation in an emergency.',
 '[{"q":"Which chamber pumps blood to the lungs?","o":["Left atrium","Left ventricle","Right ventricle","Right atrium"],"a":2},
   {"q":"Which vessel carries oxygenated blood from the heart to the body?","o":["Pulmonary artery","Aorta","Vena cava","Capillary"],"a":1},
   {"q":"Why do veins have valves?","o":["To pump blood","To keep low-pressure blood flowing one way","To exchange oxygen","To raise pressure"],"a":1},
   {"q":"Where are oxygen, nutrients and waste exchanged with tissues?","o":["Arteries","Veins","Capillaries","Valves"],"a":2},
   {"q":"Blood pressure is written as:","o":["Diastolic over systolic","Systolic over diastolic","Pulse over rate","Heart over lung"],"a":1},
   {"q":"What is checked first in an emergency?","o":["Airway, breathing and circulation","Family history","Diet","Blood type"],"a":0}]'::jsonb),
('LAW','Jurisprudence & Law','LL.B.',100000,'Courtroom defence representation, inmate bail privileges and legal contracts.',
 'A constitution is the supreme law of a country and sets out how power is shared among the legislature, the executive and the judiciary. This separation of powers prevents any one arm from becoming too strong, while checks and balances let each arm review the others. Fundamental rights, such as the right to life, fair hearing and personal liberty, protect individuals from the state. In a criminal trial the prosecution carries the burden of proof and must prove guilt beyond reasonable doubt; the accused is presumed innocent until proven guilty. In a civil case the standard is lower: the balance of probabilities. A court follows precedent, the principle that earlier decisions of higher courts guide later cases, which is called stare decisis. Bail allows an accused person to remain free pending trial, on conditions designed to ensure they return to court. A contract is a legally binding agreement requiring offer, acceptance, consideration and intention to create legal relations.',
 '[{"q":"What does separation of powers prevent?","o":["Elections","Any one arm of government becoming too strong","Court trials","Taxation"],"a":1},
   {"q":"In a criminal trial who carries the burden of proof?","o":["The accused","The judge","The prosecution","The jury foreman"],"a":2},
   {"q":"What is the civil standard of proof?","o":["Beyond reasonable doubt","Balance of probabilities","Absolute certainty","Presumption of guilt"],"a":1},
   {"q":"What does stare decisis mean in practice?","o":["Courts ignore old cases","Earlier higher-court decisions guide later cases","Judges are elected","Contracts are void"],"a":1},
   {"q":"What is the purpose of bail?","o":["To punish the accused","To let the accused stay free pending trial on conditions","To end the case","To pay damages"],"a":1},
   {"q":"Which is NOT an element of a valid contract in the passage?","o":["Offer","Acceptance","Consideration","Criminal record"],"a":3}]'::jsonb),
('CSC','Computer Science','B.Sc.',95000,'Advanced system hacking, ATM maintenance jobs and software development payouts.',
 'Software architecture is the high-level structure of a system and the rules for how its parts interact. A common pattern separates a client, which runs in the user''s browser or phone, from a server, which holds data and business rules. They communicate over a network using protocols such as HTTP, where a request names a resource and the server returns a response with a status code; 200 means success and 404 means not found. Data is stored in databases, and a relational database organises records in tables linked by keys. Security depends on authentication, which proves who a user is, and authorisation, which decides what they may do. Passwords should be stored as salted hashes, never as plain text. Networks route data in small packets using IP addresses, and the Domain Name System translates names such as example.com into those addresses. Good engineers test code, use version control and keep functions small so that bugs are easier to find.',
 '[{"q":"What does HTTP status code 404 mean?","o":["Success","Server crashed","Not found","Unauthorised"],"a":2},
   {"q":"What does authorisation decide?","o":["Who the user is","What the user may do","Which server to use","How fast data travels"],"a":1},
   {"q":"How should passwords be stored?","o":["Plain text","As salted hashes","In the URL","In cookies only"],"a":1},
   {"q":"What does DNS do?","o":["Encrypts packets","Translates names into IP addresses","Stores passwords","Compiles code"],"a":1},
   {"q":"A relational database organises records in:","o":["Tables linked by keys","Folders of images","Packets","Stacks only"],"a":0},
   {"q":"Which practice helps make bugs easier to find?","o":["Very long functions","Skipping tests","Keeping functions small and testing","Hiding errors"],"a":2}]'::jsonb),
('ACC','Accounting & Finance','B.Sc.',80000,'Lower personal business tax rates and higher bank loan limits.',
 'Accounting records, summarises and reports financial transactions. The accounting equation states that assets equal liabilities plus owner''s equity. Double-entry bookkeeping records every transaction twice, as a debit in one account and a credit in another, so the books always balance. The income statement shows revenue less expenses to give profit over a period, while the balance sheet shows assets, liabilities and equity at a single date. An audit is an independent examination of financial statements to confirm they give a true and fair view; auditors test evidence rather than simply trust the records. Taxation is a compulsory contribution to government revenue. Value Added Tax is charged on the supply of goods and services, while company income tax is charged on profits. Working capital, current assets less current liabilities, measures whether a business can meet its short-term obligations. Lenders assess a borrower''s cash flow and credit history before setting a loan limit.',
 '[{"q":"The accounting equation states:","o":["Assets = liabilities + equity","Profit = assets + debt","Revenue = equity","Expenses = liabilities"],"a":0},
   {"q":"Double-entry bookkeeping records each transaction:","o":["Once","Twice, as a debit and a credit","Only as a credit","Only at year end"],"a":1},
   {"q":"Which statement shows assets, liabilities and equity at one date?","o":["Income statement","Balance sheet","Cash receipt","Audit report"],"a":1},
   {"q":"What is the purpose of an audit?","o":["To collect tax","To independently confirm statements give a true and fair view","To set loan limits","To print money"],"a":1},
   {"q":"Value Added Tax is charged on:","o":["Company profits","Supply of goods and services","Salaries only","Loans"],"a":1},
   {"q":"Working capital is:","o":["Fixed assets less equity","Current assets less current liabilities","Revenue less tax","Profit less loans"],"a":1}]'::jsonb)
on conflict (code) do update set name=excluded.name,degree=excluded.degree,tuition=excluded.tuition,perk=excluded.perk,passage=excluded.passage,questions=excluded.questions;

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
    and (not _at_campus or l.slug='michael-university')
  for update of p;
  if not found then
    raise exception '%', case when _at_campus then 'You must be at the University Campus in Michael City.' else 'Player not found.' end;
  end if;
end $$;

create or replace function public._uni_pay(_pid uuid, _uid uuid, _amount bigint, _kind text, _meta jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare v_before bigint;
begin
  select balance into v_before from public.players where id=_pid for update;
  if v_before<_amount then raise exception 'Not enough money. You need %.', _amount; end if;
  update public.players set balance=balance-_amount where id=_pid;
  insert into public.economy_transactions(player_id,user_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
  values(_pid,_uid,-_amount,v_before,v_before-_amount,_kind,_meta,_uid);
end $$;

create or replace function public.university_catalog()
returns json language sql security definer set search_path='' stable as $$
  select coalesce(json_agg(json_build_object('code',code,'name',name,'degree',degree,'tuition',tuition,'perk',perk) order by name),'[]'::json) from public.university_majors;
$$;

create or replace function public._uni_state(_pid uuid)
returns json language plpgsql security definer set search_path='' as $$
declare
  s public.university_students; m public.university_majors;
  v_today date:=(now() at time zone 'Africa/Lagos')::date;
  v_hour numeric:=extract(hour from (now() at time zone 'Africa/Lagos'))+extract(minute from (now() at time zone 'Africa/Lagos'))/60;
  v_day int; v_phase text; v_results json; v_cgpa numeric;
begin
  select * into s from public.university_students where player_id=_pid;
  if not found then
    return json_build_object('status','unregistered','total_semesters',4,'results','[]'::json);
  end if;
  select * into m from public.university_majors where code=s.major;
  if s.cycle_start is not null then v_day:=(v_today-s.cycle_start)+1; end if;
  v_phase:=case
    when s.status='graduated' then 'graduated'
    when s.status<>'active' then s.status
    when not s.tuition_paid then 'pay_tuition'
    when s.exam_taken then 'result_in'
    when v_day is null then 'pay_tuition'
    when v_day>3 then 'lapsed'
    else 'term' end;
  select coalesce(json_agg(r order by created_at),'[]'::json) into v_results from (
    select semester,correct,percent,grade,points,passed,created_at from public.university_results where player_id=_pid) r;
  select round(avg(points),2) into v_cgpa from (
    select distinct on (semester) points from public.university_results where player_id=_pid and passed order by semester, created_at desc) q;
  return json_build_object(
    'status',s.status,'phase',v_phase,'major',s.major,'major_name',m.name,'degree',m.degree,'tuition',m.tuition,'perk',m.perk,
    'semester',s.semester,'total_semesters',4,'tuition_paid',s.tuition_paid,'matric_number',s.matric_number,
    'day',v_day,'lagos_hour',round(v_hour,2),'attended',s.attended,'studied',s.studied,'exam_taken',s.exam_taken,
    'can_lecture',(v_phase='term' and v_hour<12 and v_day between 1 and 3 and not (v_day=any(s.attended))),
    'can_study',(v_phase='term' and v_day>=2 and not s.studied),
    'can_exam',(v_phase='term' and v_day=3 and v_hour>=12 and 3=any(s.attended) and not s.exam_taken),
    'cgpa',coalesce(s.cgpa,v_cgpa),'degree_class',s.degree_class,'results',v_results);
end $$;

create or replace function public.university_status()
returns json language plpgsql security definer set search_path='' as $$
declare r record;
begin
  select * into r from public._uni_player(false);
  return public._uni_state(r.pid);
end $$;

create or replace function public.university_register(_major text)
returns json language plpgsql security definer set search_path='' as $$
declare r record; m public.university_majors; s public.university_students;
begin
  select * into r from public._uni_player(true);
  select * into m from public.university_majors where code=_major;
  if not found then raise exception 'Choose a valid major.'; end if;
  select * into s from public.university_students where player_id=r.pid;
  if found and s.status<>'unregistered' then raise exception 'You are already enrolled. Your major cannot be changed.'; end if;
  perform public._uni_pay(r.pid,r.uid,m.tuition,'university_tuition',json_build_object('major',m.code,'semester',1)::jsonb);
  insert into public.university_students(player_id,major,status,tuition_paid) values(r.pid,m.code,'registered',true)
  on conflict (player_id) do update set major=excluded.major,status='registered',tuition_paid=true,updated_at=now();
  return public._uni_state(r.pid);
end $$;

create or replace function public.university_matriculate()
returns json language plpgsql security definer set search_path='' as $$
declare r record; s public.university_students; v_matric text; v_year text:=to_char(now() at time zone 'Africa/Lagos','YYYY'); v_try int:=0;
begin
  select * into r from public._uni_player(true);
  select * into s from public.university_students where player_id=r.pid for update;
  if not found or s.status<>'registered' then raise exception 'Register and pay tuition first (or you have already matriculated).'; end if;
  loop
    v_matric:='UNI/'||v_year||'/'||lpad((1000+floor(random()*9000))::int::text,4,'0');
    begin
      update public.university_students set status='active',matric_number=v_matric,cycle_start=(now() at time zone 'Africa/Lagos')::date,attended='{}',studied=false,exam_taken=false,updated_at=now() where player_id=r.pid;
      exit;
    exception when unique_violation then
      v_try:=v_try+1; if v_try>20 then raise exception 'Could not issue a matric number, try again.'; end if;
    end;
  end loop;
  return public._uni_state(r.pid);
end $$;

create or replace function public.university_pay_tuition()
returns json language plpgsql security definer set search_path='' as $$
declare r record; s public.university_students; m public.university_majors;
begin
  select * into r from public._uni_player(true);
  select * into s from public.university_students where player_id=r.pid for update;
  if not found or s.status<>'active' then raise exception 'Only active students pay term tuition.'; end if;
  if s.tuition_paid then raise exception 'Tuition for this semester is already paid.'; end if;
  select * into m from public.university_majors where code=s.major;
  perform public._uni_pay(r.pid,r.uid,m.tuition,'university_tuition',json_build_object('major',m.code,'semester',s.semester)::jsonb);
  update public.university_students set tuition_paid=true,cycle_start=(now() at time zone 'Africa/Lagos')::date,attended='{}',studied=false,exam_taken=false,updated_at=now() where player_id=r.pid;
  return public._uni_state(r.pid);
end $$;

create or replace function public.university_attend_lecture()
returns json language plpgsql security definer set search_path='' as $$
declare r record; st json; s public.university_students; v_day int;
begin
  select * into r from public._uni_player(true);
  st:=public._uni_state(r.pid);
  if not coalesce((st->>'can_lecture')::boolean,false) then raise exception 'No lecture available right now. Lectures run in the morning (before 12:00 Lagos time), once on each of Days 1, 2 and 3.'; end if;
  v_day:=(st->>'day')::int;
  update public.university_students set attended=array_append(attended,v_day),updated_at=now() where player_id=r.pid;
  return public._uni_state(r.pid);
end $$;

create or replace function public.university_study()
returns json language plpgsql security definer set search_path='' as $$
declare r record; st json;
begin
  select * into r from public._uni_player(true);
  st:=public._uni_state(r.pid);
  if not coalesce((st->>'can_study')::boolean,false) then raise exception 'Library study opens from Day 2 of the semester and can be done once.'; end if;
  update public.university_students set studied=true,updated_at=now() where player_id=r.pid;
  return public._uni_state(r.pid);
end $$;

-- The reading passage and questions WITHOUT the answers.
create or replace function public.university_exam_start()
returns json language plpgsql security definer set search_path='' as $$
declare r record; st json; m public.university_majors; s public.university_students;
begin
  select * into r from public._uni_player(true);
  st:=public._uni_state(r.pid);
  if not coalesce((st->>'can_exam')::boolean,false) then raise exception 'The CBT exam opens on Day 3 afternoon (from 12:00 Lagos time) after you attended the Day 3 lecture.'; end if;
  select * into s from public.university_students where player_id=r.pid;
  select * into m from public.university_majors where code=s.major;
  return json_build_object('major',m.name,'passage',m.passage,
    'questions',(select json_agg(json_build_object('q',q->>'q','options',q->'o') order by ord) from jsonb_array_elements(m.questions) with ordinality t(q,ord)));
end $$;

create or replace function public.university_exam_submit(_answers int[])
returns json language plpgsql security definer set search_path='' as $$
declare
  r record; st json; s public.university_students; m public.university_majors;
  v_correct int:=0; v_pct numeric; v_grade text; v_pts numeric; v_pass boolean; v_mult numeric; i int; v_cgpa numeric; v_class text; v_final boolean;
begin
  select * into r from public._uni_player(true);
  st:=public._uni_state(r.pid);
  if not coalesce((st->>'can_exam')::boolean,false) then raise exception 'The exam is not open for you.'; end if;
  if _answers is null or array_length(_answers,1)<>6 then raise exception 'Answer all 6 questions.'; end if;
  select * into s from public.university_students where player_id=r.pid for update;
  select * into m from public.university_majors where code=s.major;
  for i in 1..6 loop
    if _answers[i]=((m.questions->(i-1))->>'a')::int then v_correct:=v_correct+1; end if;
  end loop;
  v_mult:=case when s.studied then 1.25 else 1 end;
  v_pct:=least(100,round(v_correct::numeric/6*100*v_mult,1));
  v_grade:=case when v_pct>=83 then 'A' when v_pct>=66 then 'B' when v_pct>=50 then 'C' when v_pct>=33 then 'D' else 'F' end;
  v_pts:=case v_grade when 'A' then 5 when 'B' then 4 when 'C' then 3 when 'D' then 2 else 0 end;
  v_pass:=v_pts>=3;
  insert into public.university_results(player_id,semester,correct,percent,grade,points,passed,studied)
  values(r.pid,s.semester,v_correct,v_pct,v_grade,v_pts,v_pass,s.studied);
  select round(avg(points),2) into v_cgpa from (
    select distinct on (semester) points from public.university_results where player_id=r.pid and passed order by semester, created_at desc) q;
  v_final:=v_pass and s.semester>=4;
  if v_pass then
    v_class:=case when v_cgpa>=4.5 then 'First Class Honours' when v_cgpa>=3.5 then 'Second Class Upper' when v_cgpa>=2.4 then 'Second Class Lower' else 'Third Class' end;
    if v_final then
      update public.university_students set status='graduated',cgpa=v_cgpa,degree_class=v_class,graduated_at=now(),exam_taken=true,updated_at=now() where player_id=r.pid;
    else
      update public.university_students set semester=semester+1,tuition_paid=false,cycle_start=null,attended='{}',studied=false,exam_taken=false,cgpa=v_cgpa,updated_at=now() where player_id=r.pid;
    end if;
  else
    update public.university_students set exam_taken=true,updated_at=now() where player_id=r.pid;
  end if;
  return json_build_object('correct',v_correct,'percent',v_pct,'grade',v_grade,'points',v_pts,'passed',v_pass,'graduated',v_final,
    'cgpa',v_cgpa,'degree_class',case when v_pass then v_class end,'state',public._uni_state(r.pid));
end $$;

-- After a fail (or a missed window) the student restarts the semester's 3-day cycle without paying again.
create or replace function public.university_resit()
returns json language plpgsql security definer set search_path='' as $$
declare r record; st json;
begin
  select * into r from public._uni_player(true);
  st:=public._uni_state(r.pid);
  if (st->>'phase') not in ('result_in','lapsed') then raise exception 'There is nothing to re-sit right now.'; end if;
  update public.university_students set cycle_start=(now() at time zone 'Africa/Lagos')::date,attended='{}',studied=false,exam_taken=false,updated_at=now() where player_id=r.pid;
  return public._uni_state(r.pid);
end $$;

-- Campus Bukka: a meal that restores hunger and stamina.
create or replace function public.university_bukka_meal()
returns json language plpgsql security definer set search_path='' as $$
declare r record;
begin
  select * into r from public._uni_player(true);
  perform public._uni_pay(r.pid,r.uid,1500,'campus_bukka',json_build_object('meal','jollof and plantain')::jsonb);
  insert into public.user_stats(user_id) values(r.uid) on conflict (user_id) do nothing;
  update public.user_stats set hunger=least(100,coalesce(hunger,0)+35),energy=least(100,coalesce(energy,0)+15),stamina=least(100,coalesce(stamina,0)+20),updated_at=now() where user_id=r.uid;
  return json_build_object('ok',true,'message','Jollof rice and plantain. You feel full and ready for class.');
end $$;

revoke all on function public._uni_player(boolean),public._uni_pay(uuid,uuid,bigint,text,jsonb),public._uni_state(uuid) from public,anon,authenticated;
revoke all on function public.university_catalog(),public.university_status(),public.university_register(text),public.university_matriculate(),public.university_pay_tuition(),public.university_attend_lecture(),public.university_study(),public.university_exam_start(),public.university_exam_submit(int[]),public.university_resit(),public.university_bukka_meal() from public,anon;
grant execute on function public.university_catalog(),public.university_status(),public.university_register(text),public.university_matriculate(),public.university_pay_tuition(),public.university_attend_lecture(),public.university_study(),public.university_exam_start(),public.university_exam_submit(int[]),public.university_resit(),public.university_bukka_meal() to authenticated;
