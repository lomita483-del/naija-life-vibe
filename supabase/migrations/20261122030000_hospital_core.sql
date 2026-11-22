-- Michael City General Hospital: registration, queue, appointments, consultations, tests,
-- prescriptions, billing, wards/admissions, staff jobs, emergency + ambulance.
-- Health stays in players.health (no second health system). Money goes through the existing
-- wallet/treasury helpers. Tables are RLS-locked; everything is reached through RPCs.

create sequence if not exists public.hosp_patient_seq start 100;
create sequence if not exists public.hosp_inv_seq start 1000;
create sequence if not exists public.hosp_staff_seq start 100;

create table if not exists public.hosp_departments(code text primary key,name text not null,queue boolean not null default true,sort int not null default 0);
insert into public.hosp_departments(code,name,queue,sort) values
 ('general','General Consultation',true,1),('emergency','Emergency Department',true,2),('antenatal','Antenatal & Maternity',true,3),
 ('paediatrics','Paediatrics',true,4),('surgery','Surgery',true,5),('laboratory','Laboratory',false,6),('imaging','Imaging (X-ray, CT, MRI, Scan)',false,7),
 ('pharmacy','Pharmacy',false,8),('wards','Inpatient Wards',false,9)
on conflict (code) do nothing;

create table if not exists public.hosp_patients(player_id uuid primary key references public.players(id) on delete cascade,patient_no text unique not null,blood text,allergies text not null default '',contact text not null default '',registered_by uuid,registered_at timestamptz not null default now());

create table if not exists public.hosp_positions(code text primary key,title text not null,dept text not null,salary bigint not null,shift text not null,req text not null,
  clin boolean not null default false,ward boolean not null default false,medrank int not null default 0,prereq_from text[] not null default '{}',prereq_shifts int not null default 0,single boolean not null default false,sort int not null default 0);
insert into public.hosp_positions(code,title,dept,salary,shift,req,clin,ward,medrank,prereq_from,prereq_shifts,single,sort) values
 ('receptionist','Receptionist','Administration',4500,'Day 08:00-16:00','Good communication. Registers patients, manages the queue and billing desk. No access to clinical records.',false,false,0,'{}',0,false,1),
 ('triage_nurse','Triage Nurse','Emergency',7000,'Rotating 12h','Nursing qualification. Assesses emergency arrivals and sets priority.',true,true,0,'{}',0,false,2),
 ('nurse','Staff Nurse','Wards',6500,'Day / Night rota','Nursing qualification. Looks after admitted patients and records ward notes.',true,true,0,'{}',0,false,3),
 ('midwife','Midwife','Maternity',7500,'Day / Night rota','Midwifery qualification. Antenatal, delivery and baby care.',true,true,1,'{}',0,false,4),
 ('paramedic','Paramedic','Emergency',7000,'Rotating 12h','First-aid and emergency response certificate. Ambulance and stabilisation.',true,true,0,'{}',0,false,5),
 ('pharmacist','Pharmacist','Pharmacy',8000,'Day 08:00-16:00','Pharmacy licence. Dispenses prescriptions only, sees no other clinical data.',false,false,0,'{}',0,false,6),
 ('lab_scientist','Laboratory Scientist','Laboratory',8500,'Day 08:00-16:00','Laboratory science degree. Runs ordered lab tests and enters results.',false,false,0,'{}',0,false,7),
 ('radiographer','Radiographer','Imaging',8500,'Day 08:00-16:00','Radiography licence. Performs X-ray, CT, MRI and ultrasound and enters results.',false,false,0,'{}',0,false,8),
 ('doctor','Medical Doctor','General Medicine',14000,'Day / Night rota','Medical degree. 5 shifts as hospital nurse, midwife or paramedic, or a Doctor rank.',true,true,1,array['nurse','midwife','paramedic','triage_nurse','lab_scientist','radiographer','pharmacist'],5,false,9),
 ('consultant','Consultant Physician','Specialist Medicine',20000,'Clinic days','10 shifts as a Doctor. Leads clinics and complex cases.',true,true,2,array['doctor'],10,false,10),
 ('surgeon','Surgeon','Surgery',24000,'Theatre list','15 shifts as a Doctor. Performs surgery in the theatre.',true,true,2,array['doctor'],15,false,11),
 ('medical_director','Medical Director','Administration',35000,'Office hours','20 shifts as Consultant or Surgeon. Runs the hospital, hires and promotes staff.',true,true,3,array['consultant','surgeon'],20,true,12)
on conflict (code) do nothing;

create table if not exists public.hosp_staff(player_id uuid primary key references public.players(id) on delete cascade,position text not null references public.hosp_positions(code),emp_no text unique not null,
  status text not null default 'active',hired_at timestamptz not null default now(),owed bigint not null default 0,attendance int not null default 0,last_shift timestamptz);
create table if not exists public.hosp_applications(id uuid primary key default gen_random_uuid(),player_id uuid not null references public.players(id) on delete cascade,position text not null references public.hosp_positions(code),
  note text not null default '',status text not null default 'pending',created_at timestamptz not null default now(),decided_by uuid,decided_at timestamptz,decision_note text);
create unique index if not exists hosp_app_pending on public.hosp_applications(player_id) where status='pending';
create table if not exists public.hosp_shifts(id uuid primary key default gen_random_uuid(),player_id uuid not null,at timestamptz not null default now(),paid bigint not null default 0);

create table if not exists public.hosp_queue(id uuid primary key default gen_random_uuid(),player_id uuid not null references public.players(id) on delete cascade,dept text not null references public.hosp_departments(code),
  ticket int not null,priority int not null default 3,status text not null default 'waiting',doctor uuid,complaint text not null default '',created_at timestamptz not null default now(),called_at timestamptz);
create unique index if not exists hosp_queue_active on public.hosp_queue(player_id) where status in ('waiting','called');
create table if not exists public.hosp_appointments(id uuid primary key default gen_random_uuid(),player_id uuid not null references public.players(id) on delete cascade,dept text not null references public.hosp_departments(code),
  slot timestamptz not null,status text not null default 'booked',created_at timestamptz not null default now());
create unique index if not exists hosp_appt_slot on public.hosp_appointments(dept,slot) where status='booked';

create table if not exists public.hosp_visits(id uuid primary key default gen_random_uuid(),patient uuid not null references public.players(id) on delete cascade,doctor uuid not null,service text not null,
  complaint text not null default '',findings text not null default '',diagnosis text not null default '',notes text not null default '',referral text not null default '',hp_before int,hp_after int,created_at timestamptz not null default now());
create table if not exists public.hosp_tests(code text primary key,kind text not null,name text not null,price bigint not null);
insert into public.hosp_tests(code,kind,name,price) values
 ('malaria','lab','Malaria parasite test',2500),('blood_count','lab','Full blood count',3500),('typhoid','lab','Widal (typhoid) test',3000),('urinalysis','lab','Urinalysis',2000),('pregnancy','lab','Pregnancy test',1500),
 ('xray','imaging','X-ray',6000),('ultrasound','imaging','Ultrasound scan',8000),('ct','imaging','CT scan',35000),('mri','imaging','MRI scan',55000)
on conflict (code) do nothing;
create table if not exists public.hosp_orders(id uuid primary key default gen_random_uuid(),visit uuid not null references public.hosp_visits(id) on delete cascade,patient uuid not null,kind text not null,test text not null references public.hosp_tests(code),
  status text not null default 'ordered',result text,ordered_by uuid not null,done_by uuid,created_at timestamptz not null default now(),done_at timestamptz);
create table if not exists public.hosp_drugs(code text primary key,name text not null,price bigint not null,hp int not null default 0);
insert into public.hosp_drugs(code,name,price,hp) values
 ('paracetamol','Paracetamol',500,3),('ibuprofen','Ibuprofen',1200,4),('amoxicillin','Amoxicillin',2500,8),('artemether','Artemether-lumefantrine',3500,10),
 ('ors','ORS sachets',800,3),('vitc','Vitamin C',900,2),('antacid','Antacid',700,2),('folic','Folic acid',1000,2)
on conflict (code) do nothing;
create table if not exists public.hosp_rx(id uuid primary key default gen_random_uuid(),visit uuid not null references public.hosp_visits(id) on delete cascade,patient uuid not null,drug text not null references public.hosp_drugs(code),
  dosage text not null default '',qty int not null default 1,status text not null default 'issued',doctor uuid not null,dispensed_by uuid,created_at timestamptz not null default now(),dispensed_at timestamptz);

create table if not exists public.hosp_wards(code text primary key,name text not null,rate bigint not null,sort int not null);
insert into public.hosp_wards(code,name,rate,sort) values ('er','Emergency Bays',15000,1),('icu','Intensive Care Unit',60000,2),('male','Male Ward',12000,3),('female','Female Ward',12000,4),('maternity','Maternity & Baby Care',20000,5),('private','Private Rooms',35000,6) on conflict (code) do nothing;
create table if not exists public.hosp_beds(id serial primary key,ward text not null references public.hosp_wards(code),label text unique not null);
insert into public.hosp_beds(ward,label)
 select w,w_label||'-'||g from (values ('er','ER',4),('icu','ICU',4),('male','M',8),('female','F',8),('maternity','MAT',3),('private','PVT',2)) v(w,w_label,n), generate_series(1,n) g
on conflict (label) do nothing;
create table if not exists public.hosp_admissions(id uuid primary key default gen_random_uuid(),patient uuid not null references public.players(id) on delete cascade,bed int not null references public.hosp_beds(id),doctor uuid not null,
  reason text not null default '',status text not null default 'admitted',notes jsonb not null default '[]'::jsonb,admitted_at timestamptz not null default now(),discharged_at timestamptz,hp_in int);
create unique index if not exists hosp_adm_bed on public.hosp_admissions(bed) where status='admitted';
create unique index if not exists hosp_adm_pat on public.hosp_admissions(patient) where status='admitted';

create table if not exists public.hosp_ambulance(id uuid primary key default gen_random_uuid(),player_id uuid not null references public.players(id) on delete cascade,note text not null default '',
  status text not null default 'dispatched',eta_s int not null,created_at timestamptz not null default now(),arrived_at timestamptz);
create unique index if not exists hosp_amb_active on public.hosp_ambulance(player_id) where status='dispatched';

create table if not exists public.hosp_invoices(id uuid primary key default gen_random_uuid(),ref text unique not null,patient uuid not null references public.players(id) on delete cascade,kind text not null,label text not null,
  amount bigint not null check(amount>0),status text not null default 'unpaid',visit uuid,order_id uuid,rx_id uuid,admission uuid,ambulance uuid,created_by uuid,created_at timestamptz not null default now(),paid_at timestamptz);
create unique index if not exists hosp_inv_visit on public.hosp_invoices(visit) where kind='consultation';
create unique index if not exists hosp_inv_order on public.hosp_invoices(order_id) where order_id is not null;
create unique index if not exists hosp_inv_rx on public.hosp_invoices(rx_id) where rx_id is not null;
create unique index if not exists hosp_inv_adm on public.hosp_invoices(admission) where admission is not null;
create unique index if not exists hosp_inv_amb on public.hosp_invoices(ambulance) where ambulance is not null;
create table if not exists public.hosp_access_log(id bigserial primary key,staff uuid not null,patient uuid not null,at timestamptz not null default now());

do $$ declare t text; begin foreach t in array array['hosp_departments','hosp_patients','hosp_positions','hosp_staff','hosp_applications','hosp_shifts','hosp_queue','hosp_appointments','hosp_visits','hosp_tests','hosp_orders','hosp_drugs','hosp_rx','hosp_wards','hosp_beds','hosp_admissions','hosp_ambulance','hosp_invoices','hosp_access_log'] loop
  execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); end loop; end $$;

-- helpers ------------------------------------------------------------------
create or replace function public._h_pos(_pid uuid) returns text language sql stable security definer set search_path='' as $$ select position from public.hosp_staff where player_id=_pid and status='active' $$;
create or replace function public._h_has(_pid uuid,_codes text[]) returns boolean language sql stable security definer set search_path='' as $$ select coalesce(public._h_pos(_pid)=any(_codes),false) $$;
create or replace function public._h_md(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$ select public._h_has(_pid,array['doctor','consultant','surgeon','midwife','medical_director']) $$;
create or replace function public._h_clin(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.hosp_staff s join public.hosp_positions p on p.code=s.position where s.player_id=_pid and s.status='active' and p.clin) $$;
create or replace function public._h_admin(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$
  select public._is_admin_pid(_pid) or public._office(_pid,'minister_health') or public._h_has(_pid,array['medical_director']) $$;
create or replace function public._h_here(_pid uuid) returns void language plpgsql security definer set search_path='' as $$
begin if coalesce(public._rp_slug(_pid),'')<>'michael-hospital' then raise exception 'The patient is not at the hospital.'; end if; end $$;
create or replace function public._h_owed(_pid uuid) returns bigint language sql stable security definer set search_path='' as $$ select coalesce(sum(amount),0)::bigint from public.hosp_invoices where patient=_pid and status='unpaid' $$;
create or replace function public._h_reg(_pid uuid) returns text language plpgsql stable security definer set search_path='' as $$
declare n text; begin select patient_no into n from public.hosp_patients where player_id=_pid; if n is null then raise exception 'This person is not registered as a patient.'; end if; return n; end $$;
create or replace function public._h_autoreg(_pid uuid,_by uuid) returns text language plpgsql security definer set search_path='' as $$
declare n text;
begin
  select patient_no into n from public.hosp_patients where player_id=_pid;
  if n is null then n:='MCGH-'||lpad(nextval('public.hosp_patient_seq')::text,6,'0'); insert into public.hosp_patients(player_id,patient_no,registered_by) values(_pid,n,_by); end if;
  return n;
end $$;
create or replace function public._h_inv(_pat uuid,_kind text,_label text,_amt bigint,_by uuid,_visit uuid default null,_order uuid default null,_rx uuid default null,_adm uuid default null,_amb uuid default null) returns uuid language plpgsql security definer set search_path='' as $$
declare a bigint:=_amt; ins boolean; iid uuid;
begin
  if public._rp_active('free_health') then return null; end if;
  select coalesce(insured_until>now(),false) into ins from public.rp_profile where player_id=_pat;
  if coalesce(ins,false) then a:=round(a*0.5); end if;
  if a<=0 then return null; end if;
  insert into public.hosp_invoices(ref,patient,kind,label,amount,visit,order_id,rx_id,admission,ambulance,created_by)
  values('INV-'||to_char(now(),'YYMM')||'-'||lpad(nextval('public.hosp_inv_seq')::text,5,'0'),_pat,_kind,_label,a,_visit,_order,_rx,_adm,_amb,_by) returning id into iid;
  return iid;
end $$;
create or replace function public._h_paid(_col text,_id uuid) returns boolean language plpgsql stable security definer set search_path='' as $$
declare r text;
begin
  execute format('select status from public.hosp_invoices where %I=$1 limit 1',_col) into r using _id;
  return coalesce(r,'paid')='paid';
end $$;
create or replace function public._h_points(_pid uuid,_n int) returns void language sql security definer set search_path='' as $$ select public._rp_points(_pid,_n) $$;
create or replace function public._h_name(_pid uuid) returns text language sql stable security definer set search_path='' as $$ select coalesce(public._rp_pname(_pid),'Unknown') $$;

-- access ---------------------------------------------------------------------
create or replace function public.hosp_my_access() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pos text:=public._h_pos(me); adm boolean:=public._h_admin(me); w boolean;
begin
  select coalesce(ward,false) into w from public.hosp_positions where code=pos;
  return json_build_object('position',pos,'staff',pos is not null or adm,'ward',coalesce(w,false) or adm,'admin',adm,'clin',public._h_clin(me),
    'patient_no',(select patient_no from public.hosp_patients where player_id=me),'owed',public._h_owed(me));
end $$;

-- registration ----------------------------------------------------------------
create or replace function public.hosp_register(_target uuid default null,_blood text default null,_allergies text default '',_contact text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t uuid:=coalesce(_target,me); n text; b text:=nullif(upper(trim(coalesce(_blood,''))),'');
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if t<>me then
    if not (public._h_has(me,array['receptionist','triage_nurse','medical_director']) or public._is_admin_pid(me)) then raise exception 'Only reception staff can register another person.'; end if;
    perform public._h_here(t);
  end if;
  if b is not null and b not in ('A+','A-','B+','B-','AB+','AB-','O+','O-') then raise exception 'Unknown blood group.'; end if;
  select patient_no into n from public.hosp_patients where player_id=t;
  if n is not null then return json_build_object('ok',true,'patient_no',n,'message','Already registered as '||n||'.'); end if;
  n:='MCGH-'||lpad(nextval('public.hosp_patient_seq')::text,6,'0');
  insert into public.hosp_patients(player_id,patient_no,blood,allergies,contact,registered_by) values(t,n,b,left(coalesce(_allergies,''),200),left(coalesce(_contact,''),120),me);
  return json_build_object('ok',true,'patient_no',n,'name',public._h_name(t),'message','Registered. Patient number '||n||'.');
end $$;

-- overview --------------------------------------------------------------------
create or replace function public.hosp_overview() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
    'departments',coalesce((select json_agg(json_build_object('code',d.code,'name',d.name,'queue',d.queue,'waiting',(select count(*) from public.hosp_queue q where q.dept=d.code and q.status='waiting')) order by d.sort) from public.hosp_departments d),'[]'::json),
    'wards',coalesce((select json_agg(json_build_object('code',w.code,'name',w.name,'rate',w.rate,'beds',(select count(*) from public.hosp_beds b where b.ward=w.code),
        'free',(select count(*) from public.hosp_beds b where b.ward=w.code and not exists(select 1 from public.hosp_admissions a where a.bed=b.id and a.status='admitted'))) order by w.sort) from public.hosp_wards w),'[]'::json),
    'staff_on_duty',(select count(*) from public.hosp_staff where status='active' and last_shift>now()-interval '8 hours'),
    'tests',coalesce((select json_agg(json_build_object('code',code,'kind',kind,'name',name,'price',price) order by kind,price) from public.hosp_tests),'[]'::json),
    'drugs',coalesce((select json_agg(json_build_object('code',code,'name',name,'price',price) order by name) from public.hosp_drugs),'[]'::json),
    'me',json_build_object('patient_no',(select patient_no from public.hosp_patients where player_id=me),'owed',public._h_owed(me),'insured',coalesce((select insured_until>now() from public.rp_profile where player_id=me),false),
      'queue',(select json_build_object('id',q.id,'dept',q.dept,'ticket',q.ticket,'status',q.status,'ahead',(select count(*) from public.hosp_queue x where x.dept=q.dept and x.status='waiting' and (x.priority,x.ticket)<(q.priority,q.ticket))) from public.hosp_queue q where q.player_id=me and q.status in ('waiting','called')),
      'admission',(select json_build_object('id',a.id,'ward',b.ward,'bed',b.label,'since',a.admitted_at) from public.hosp_admissions a join public.hosp_beds b on b.id=a.bed where a.patient=me and a.status='admitted')));
end $$;

-- queue -----------------------------------------------------------------------
create or replace function public.hosp_queue_join(_dept text,_complaint text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); d record; t int; pr int:=3; h int;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  select * into d from public.hosp_departments where code=_dept and queue;
  if not found then raise exception 'You cannot queue for that department.'; end if;
  perform public._h_reg(me);
  if _dept<>'emergency' and public._h_owed(me)>0 then raise exception 'Settle your outstanding hospital bill (₦%) first.',public._h_owed(me); end if;
  if _dept='emergency' then select health into h from public.players where id=me; pr:=case when h<=25 then 1 when h<=50 then 2 else 3 end; end if;
  select coalesce(max(ticket),0)+1 into t from public.hosp_queue where dept=_dept and created_at::date=now()::date;
  begin
    insert into public.hosp_queue(player_id,dept,ticket,priority,complaint) values(me,_dept,t,pr,left(coalesce(_complaint,''),200));
  exception when unique_violation then raise exception 'You are already in a queue. Cancel it first.'; end;
  return json_build_object('ok',true,'ticket',t,'dept',d.name,'message','Ticket '||t||' for '||d.name||'.');
end $$;
create or replace function public.hosp_queue_cancel() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin update public.hosp_queue set status='cancelled' where player_id=me and status in ('waiting','called'); return json_build_object('ok',true,'message','Queue ticket cancelled.'); end $$;
create or replace function public.hosp_queue_list(_dept text default null) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); clin boolean:=public._h_clin(me) or public._h_admin(me);
begin
  if not (clin or public._h_has(me,array['receptionist'])) then raise exception 'Staff only.'; end if;
  return coalesce((select json_agg(json_build_object('id',q.id,'player',q.player_id,'name',public._h_name(q.player_id),'patient_no',(select patient_no from public.hosp_patients where player_id=q.player_id),
     'dept',q.dept,'ticket',q.ticket,'priority',q.priority,'status',q.status,'complaint',case when clin then q.complaint else null end,'mine',q.doctor=me,
     'waiting_min',floor(extract(epoch from now()-q.created_at)/60)) order by q.status desc,q.priority,q.ticket)
   from public.hosp_queue q where q.status in ('waiting','called') and (_dept is null or q.dept=_dept)),'[]'::json);
end $$;
create or replace function public.hosp_queue_call(_dept text default null) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); q public.hosp_queue;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not (public._h_md(me) or public._h_has(me,array['triage_nurse','paramedic'])) then raise exception 'Only doctors and triage staff can call patients.'; end if;
  select * into q from public.hosp_queue where doctor=me and status='called' limit 1;
  if not found then
    select * into q from public.hosp_queue where status='waiting' and (_dept is null or dept=_dept) and public._rp_slug(player_id)='michael-hospital' order by priority,ticket limit 1 for update skip locked;
    if not found then return json_build_object('ok',true,'empty',true,'message','No patients waiting.'); end if;
    update public.hosp_queue set status='called',doctor=me,called_at=now() where id=q.id;
  end if;
  return json_build_object('ok',true,'patient',q.player_id,'name',public._h_name(q.player_id),'patient_no',(select patient_no from public.hosp_patients where player_id=q.player_id),'dept',q.dept,'ticket',q.ticket,'complaint',q.complaint);
end $$;

-- appointments ----------------------------------------------------------------
create or replace function public.hosp_book(_dept text,_slot timestamptz) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s timestamptz:=date_trunc('hour',_slot);
begin
  perform public._rp_free(me);
  perform public._h_reg(me);
  if not exists(select 1 from public.hosp_departments where code=_dept and queue and code<>'emergency') then raise exception 'That department does not take appointments.'; end if;
  if s<now()+interval '10 minutes' or s>now()+interval '14 days' then raise exception 'Pick a time between 10 minutes and 14 days from now.'; end if;
  if (select count(*) from public.hosp_appointments where player_id=me and status='booked' and slot>now())>=3 then raise exception 'You can hold at most 3 upcoming appointments.'; end if;
  begin insert into public.hosp_appointments(player_id,dept,slot) values(me,_dept,s);
  exception when unique_violation then raise exception 'That slot is already taken.'; end;
  return json_build_object('ok',true,'slot',s,'message','Appointment booked.');
end $$;
create or replace function public.hosp_appt_cancel(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin update public.hosp_appointments set status='cancelled' where id=_id and player_id=me and status='booked'; if not found then raise exception 'Appointment not found.'; end if; return json_build_object('ok',true,'message','Appointment cancelled.'); end $$;
create or replace function public.hosp_appt_taken(_dept text) returns json language sql stable security definer set search_path='' as $$
  select coalesce(json_agg(slot order by slot),'[]'::json) from public.hosp_appointments where dept=_dept and status='booked' and slot>now() $$;
create or replace function public.hosp_appt_staff() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._h_clin(me) or public._h_has(me,array['receptionist']) or public._h_admin(me)) then raise exception 'Staff only.'; end if;
  return coalesce((select json_agg(json_build_object('id',a.id,'name',public._h_name(a.player_id),'patient_no',(select patient_no from public.hosp_patients where player_id=a.player_id),'dept',a.dept,'slot',a.slot) order by a.slot)
    from public.hosp_appointments a where a.status='booked' and a.slot>now()-interval '1 hour' and a.slot<now()+interval '2 days'),'[]'::json);
end $$;

-- consultation ----------------------------------------------------------------
create or replace function public.hosp_consult(_patient uuid,_service text,_complaint text,_findings text,_diagnosis text,_notes text default '',_referral text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); price bigint; eff int; hb int; ha int; vid uuid; pos text:=public._h_pos(me); q public.hosp_queue; ok boolean;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not public._h_md(me) then raise exception 'Only doctors, consultants, surgeons and midwives can run a consultation.'; end if;
  perform public._h_here(_patient); perform public._h_reg(_patient);
  if _patient=me then raise exception 'You cannot treat yourself.'; end if;
  select p,h into price,eff from (values ('consultation',4000::bigint,15),('treatment',18000::bigint,50),('surgery',90000::bigint,100)) v(s,p,h) where s=_service;
  if price is null then raise exception 'Unknown service.'; end if;
  if _service='surgery' and pos not in ('surgeon','consultant','medical_director') then raise exception 'Only surgeons and consultants can perform surgery.'; end if;
  select * into q from public.hosp_queue where player_id=_patient and status='called' and doctor=me;
  ok:=found or exists(select 1 from public.hosp_admissions where patient=_patient and status='admitted') or exists(select 1 from public.hosp_queue where player_id=_patient and dept='emergency' and status in ('waiting','called'));
  if not ok then raise exception 'Call the patient from the queue (or admit them) before consulting.'; end if;
  if length(trim(coalesce(_diagnosis,'')))<2 then raise exception 'Enter a diagnosis.'; end if;
  select health into hb from public.players where id=_patient for update;
  ha:=least(100,hb+eff);
  update public.players set health=ha where id=_patient;
  insert into public.hosp_visits(patient,doctor,service,complaint,findings,diagnosis,notes,referral,hp_before,hp_after)
    values(_patient,me,_service,left(coalesce(_complaint,''),300),left(coalesce(_findings,''),500),left(_diagnosis,200),left(coalesce(_notes,''),500),left(coalesce(_referral,''),200),hb,ha) returning id into vid;
  perform public._h_inv(_patient,'consultation',initcap(_service)||' fee',price,me,vid);
  update public.hosp_queue set status='done' where player_id=_patient and status in ('waiting','called') and (doctor=me or dept='emergency');
  perform public._h_points(me,4);
  return json_build_object('ok',true,'visit',vid,'health',ha,'message','Consultation recorded. Health '||hb||' → '||ha||'.');
end $$;

create or replace function public.hosp_order_test(_visit uuid,_test text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); v public.hosp_visits; t public.hosp_tests; oid uuid;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not public._h_md(me) then raise exception 'Only doctors can order tests.'; end if;
  select * into v from public.hosp_visits where id=_visit and doctor=me; if not found then raise exception 'That is not your visit.'; end if;
  if v.created_at<now()-interval '12 hours' then raise exception 'That visit is closed.'; end if;
  select * into t from public.hosp_tests where code=_test; if not found then raise exception 'Unknown test.'; end if;
  insert into public.hosp_orders(visit,patient,kind,test,ordered_by) values(_visit,v.patient,t.kind,_test,me) returning id into oid;
  perform public._h_inv(v.patient,t.kind,case when t.kind='lab' then 'Laboratory services' else 'Imaging services' end,t.price,me,null,oid);
  return json_build_object('ok',true,'order',oid,'message',t.name||' ordered.');
end $$;
create or replace function public.hosp_orders_pending() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); k text;
begin
  k:=case public._h_pos(me) when 'lab_scientist' then 'lab' when 'radiographer' then 'imaging' else null end;
  if k is null then raise exception 'Laboratory and imaging staff only.'; end if;
  return coalesce((select json_agg(json_build_object('id',o.id,'test',t.name,'name',public._h_name(o.patient),'patient_no',(select patient_no from public.hosp_patients where player_id=o.patient),'paid',public._h_paid('order_id',o.id),'created',o.created_at) order by o.created_at)
    from public.hosp_orders o join public.hosp_tests t on t.code=o.test where o.kind=k and o.status='ordered'),'[]'::json);
end $$;
create or replace function public.hosp_result_enter(_order uuid,_result text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o public.hosp_orders; k text;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  k:=case public._h_pos(me) when 'lab_scientist' then 'lab' when 'radiographer' then 'imaging' else null end;
  if k is null then raise exception 'Laboratory and imaging staff only.'; end if;
  select * into o from public.hosp_orders where id=_order and kind=k for update; if not found then raise exception 'Order not found.'; end if;
  if o.status<>'ordered' then raise exception 'Result already entered.'; end if;
  if not public._h_paid('order_id',_order) then raise exception 'The patient has not paid for this test yet.'; end if;
  if length(trim(coalesce(_result,'')))<2 then raise exception 'Enter the result.'; end if;
  update public.hosp_orders set status='done',result=left(_result,500),done_by=me,done_at=now() where id=_order;
  perform public._h_points(me,2);
  return json_build_object('ok',true,'message','Result saved.');
end $$;

-- prescriptions ---------------------------------------------------------------
create or replace function public.hosp_prescribe(_visit uuid,_drug text,_dosage text,_qty int default 1) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); v public.hosp_visits; d public.hosp_drugs; rid uuid;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not public._h_md(me) then raise exception 'Only doctors can prescribe.'; end if;
  select * into v from public.hosp_visits where id=_visit and doctor=me; if not found then raise exception 'That is not your visit.'; end if;
  if v.created_at<now()-interval '12 hours' then raise exception 'That visit is closed.'; end if;
  select * into d from public.hosp_drugs where code=_drug; if not found then raise exception 'Unknown drug.'; end if;
  if _qty<1 or _qty>5 then raise exception 'Quantity must be 1 to 5.'; end if;
  insert into public.hosp_rx(visit,patient,drug,dosage,qty,doctor) values(_visit,v.patient,_drug,left(coalesce(_dosage,''),80),_qty,me) returning id into rid;
  perform public._h_inv(v.patient,'pharmacy','Pharmacy items',d.price*_qty,me,null,null,rid);
  return json_build_object('ok',true,'rx',rid,'message',d.name||' x'||_qty||' prescribed.');
end $$;
create or replace function public.hosp_rx_pending() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._h_has(me,array['pharmacist']) then raise exception 'Pharmacists only.'; end if;
  return coalesce((select json_agg(json_build_object('id',r.id,'drug',d.name,'dosage',r.dosage,'qty',r.qty,'name',public._h_name(r.patient),'patient_no',(select patient_no from public.hosp_patients where player_id=r.patient),
      'paid',public._h_paid('rx_id',r.id),'here',public._rp_slug(r.patient)='michael-hospital') order by r.created_at)
    from public.hosp_rx r join public.hosp_drugs d on d.code=r.drug where r.status='issued'),'[]'::json);
end $$;
create or replace function public.hosp_dispense(_rx uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.hosp_rx; d public.hosp_drugs; heal int;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not public._h_has(me,array['pharmacist']) then raise exception 'Pharmacists only.'; end if;
  select * into r from public.hosp_rx where id=_rx for update; if not found then raise exception 'Prescription not found.'; end if;
  if r.status<>'issued' then raise exception 'Already dispensed.'; end if;
  perform public._h_here(r.patient);
  if not public._h_paid('rx_id',_rx) then raise exception 'The patient has not paid for this prescription.'; end if;
  select * into d from public.hosp_drugs where code=r.drug;
  heal:=least(20,d.hp*r.qty);
  update public.hosp_rx set status='dispensed',dispensed_by=me,dispensed_at=now() where id=_rx;
  update public.players set health=least(100,health+heal) where id=r.patient;
  perform public._h_points(me,2);
  return json_build_object('ok',true,'message','Dispensed '||d.name||' x'||r.qty||'.');
end $$;

-- wards / admission -------------------------------------------------------------
create or replace function public.hosp_wards_state() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); see boolean:=public._h_clin(me) or public._h_admin(me);
begin
  if not (see or public._h_has(me,array['receptionist'])) then raise exception 'Staff only.'; end if;
  return coalesce((select json_agg(json_build_object('bed',b.id,'label',b.label,'ward',b.ward,'adm',a.id,
      'name',case when see and a.id is not null then public._h_name(a.patient) end,'patient',case when see then a.patient end,'since',a.admitted_at,'occupied',a.id is not null,
      'reason',case when see then a.reason end) order by b.id)
    from public.hosp_beds b left join public.hosp_admissions a on a.bed=b.id and a.status='admitted'),'[]'::json);
end $$;
create or replace function public.hosp_admit(_patient uuid,_ward text,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); bid int; lbl text; aid uuid;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not public._h_md(me) then raise exception 'Only doctors can admit patients.'; end if;
  perform public._h_here(_patient); perform public._h_reg(_patient);
  if not exists(select 1 from public.hosp_wards where code=_ward) then raise exception 'Unknown ward.'; end if;
  if _patient=me then raise exception 'You cannot admit yourself.'; end if;
  if exists(select 1 from public.hosp_admissions where patient=_patient and status='admitted') then raise exception 'This patient is already admitted.'; end if;
  select b.id,b.label into bid,lbl from public.hosp_beds b where b.ward=_ward and not exists(select 1 from public.hosp_admissions a where a.bed=b.id and a.status='admitted') order by b.id limit 1 for update skip locked;
  if bid is null then raise exception 'No free bed in that ward.'; end if;
  begin
    insert into public.hosp_admissions(patient,bed,doctor,reason,hp_in) values(_patient,bid,me,left(coalesce(_reason,''),200),(select health from public.players where id=_patient)) returning id into aid;
  exception when unique_violation then raise exception 'That bed was just taken. Try again.'; end;
  update public.hosp_queue set status='done' where player_id=_patient and status in ('waiting','called');
  return json_build_object('ok',true,'admission',aid,'bed',lbl,'message',public._h_name(_patient)||' admitted to bed '||lbl||'.');
end $$;
create or replace function public.hosp_ward_note(_adm uuid,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not (public._h_md(me) or public._h_has(me,array['nurse','triage_nurse'])) then raise exception 'Ward staff only.'; end if;
  if length(trim(coalesce(_note,'')))<2 then raise exception 'Enter a note.'; end if;
  update public.hosp_admissions set notes=notes||jsonb_build_array(jsonb_build_object('by',public._h_name(me),'pos',public._h_pos(me),'at',now(),'text',left(_note,300))) where id=_adm and status='admitted';
  if not found then raise exception 'Admission not found.'; end if;
  perform public._h_points(me,1);
  return json_build_object('ok',true,'message','Ward note added.');
end $$;
create or replace function public.hosp_discharge(_adm uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a public.hosp_admissions; w public.hosp_wards; blocks int; amt bigint; gain int; wcode text;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not public._h_md(me) then raise exception 'Only doctors can discharge patients.'; end if;
  select * into a from public.hosp_admissions where id=_adm and status='admitted' for update; if not found then raise exception 'Admission not found or already discharged.'; end if;
  select ward into wcode from public.hosp_beds where id=a.bed; select * into w from public.hosp_wards where code=wcode;
  blocks:=greatest(1,ceil(extract(epoch from now()-a.admitted_at)/21600.0))::int;
  amt:=(w.rate/4)*blocks; gain:=least(60,5*blocks);
  update public.hosp_admissions set status='discharged',discharged_at=now() where id=_adm;
  update public.players set health=least(100,health+gain) where id=a.patient;
  perform public._h_inv(a.patient,'admission','Ward charges ('||w.name||')',amt,me,null,null,null,_adm);
  perform public._h_points(me,3);
  return json_build_object('ok',true,'amount',amt,'message','Discharged. Final bill ₦'||amt||' ('||blocks||' x 6h in '||w.name||').');
end $$;

-- emergency + ambulance ------------------------------------------------------------
create or replace function public.hosp_er_arrive() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); h int; pr int; t int; n text;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  n:=public._h_autoreg(me,me);
  select health into h from public.players where id=me; pr:=case when h<=25 then 1 when h<=50 then 2 else 3 end;
  select coalesce(max(ticket),0)+1 into t from public.hosp_queue where dept='emergency' and created_at::date=now()::date;
  begin insert into public.hosp_queue(player_id,dept,ticket,priority,complaint) values(me,'emergency',t,pr,'Emergency arrival');
  exception when unique_violation then update public.hosp_queue set dept='emergency',priority=least(priority,pr) where player_id=me and status in ('waiting','called'); end;
  return json_build_object('ok',true,'patient_no',n,'priority',pr,'message','Booked into Emergency (priority '||pr||'). Please wait for a doctor.');
end $$;
create or replace function public.hosp_triage(_patient uuid,_level int,_complaint text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t int; n text;
begin
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  if not (public._h_has(me,array['triage_nurse','paramedic','doctor','consultant','surgeon','medical_director'])) then raise exception 'Emergency staff only.'; end if;
  if _level not between 1 and 3 then raise exception 'Triage level must be 1 (critical) to 3 (minor).'; end if;
  perform public._h_here(_patient);
  n:=public._h_autoreg(_patient,me);
  select coalesce(max(ticket),0)+1 into t from public.hosp_queue where dept='emergency' and created_at::date=now()::date;
  begin insert into public.hosp_queue(player_id,dept,ticket,priority,complaint) values(_patient,'emergency',t,_level,left(coalesce(_complaint,''),200));
  exception when unique_violation then update public.hosp_queue set dept='emergency',priority=_level,complaint=left(coalesce(_complaint,''),200) where player_id=_patient and status in ('waiting','called'); end;
  perform public._h_points(me,1);
  return json_build_object('ok',true,'patient_no',n,'message','Triaged at level '||_level||'.');
end $$;

create or replace function public.hosp_ambulance_request(_note text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); eta int:=40+floor(random()*40)::int; aid uuid;
begin
  perform public._rp_free(me);
  if coalesce(public._rp_slug(me),'')='michael-hospital' then raise exception 'You are already at the hospital.'; end if;
  perform public._rp_cd(me,'hosp_amb',300);
  begin insert into public.hosp_ambulance(player_id,note,eta_s) values(me,left(coalesce(_note,''),120),eta) returning id into aid;
  exception when unique_violation then raise exception 'An ambulance is already on its way to you.'; end;
  return json_build_object('ok',true,'id',aid,'eta',eta,'message','Ambulance dispatched. ETA about '||eta||' seconds.');
end $$;
create or replace function public.hosp_ambulance_status() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object('mine',(select json_build_object('id',id,'eta',eta_s,'remaining',greatest(0,eta_s-floor(extract(epoch from now()-created_at))::int),'status',status) from public.hosp_ambulance where player_id=me and status='dispatched'),
    'open',case when public._h_has(me,array['paramedic','triage_nurse','medical_director']) or public._is_admin_pid(me) then coalesce((select json_agg(json_build_object('id',id,'name',public._h_name(player_id),'note',note,'since',created_at)) from public.hosp_ambulance where status='dispatched'),'[]'::json) end);
end $$;
create or replace function public.hosp_ambulance_arrive(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a public.hosp_ambulance; hosp uuid; h int; pr int; t int; n text;
begin
  select * into a from public.hosp_ambulance where id=_id and player_id=me for update; if not found then raise exception 'No ambulance request found.'; end if;
  if a.status<>'dispatched' then raise exception 'This ambulance call is already closed.'; end if;
  if now()<a.created_at+make_interval(secs=>greatest(0,a.eta_s-3)) then raise exception 'The ambulance has not arrived yet.'; end if;
  select id into hosp from public.locations where slug='michael-hospital';
  update public.hosp_ambulance set status='arrived',arrived_at=now() where id=_id;
  update public.players set location_id=hosp where id=me;
  n:=public._h_autoreg(me,me);
  select health into h from public.players where id=me; pr:=case when h<=25 then 1 when h<=50 then 2 else 3 end;
  select coalesce(max(ticket),0)+1 into t from public.hosp_queue where dept='emergency' and created_at::date=now()::date;
  begin insert into public.hosp_queue(player_id,dept,ticket,priority,complaint) values(me,'emergency',t,pr,'Brought by ambulance');
  exception when unique_violation then update public.hosp_queue set dept='emergency',priority=least(priority,pr) where player_id=me and status in ('waiting','called'); end;
  perform public._h_inv(me,'ambulance','Ambulance transport',35000,me,null,null,null,null,_id);
  return json_build_object('ok',true,'patient_no',n,'message','The ambulance has brought you to Emergency. Transport fee added to your bill.');
end $$;
create or replace function public.hosp_ambulance_cancel(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin update public.hosp_ambulance set status='cancelled' where id=_id and player_id=me and status='dispatched'; if not found then raise exception 'No active ambulance call.'; end if; return json_build_object('ok',true,'message','Ambulance cancelled.'); end $$;

-- billing ------------------------------------------------------------------------------
create or replace function public.hosp_pay(_invoice uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i public.hosp_invoices;
begin
  select * into i from public.hosp_invoices where id=_invoice and patient=me for update; if not found then raise exception 'Invoice not found.'; end if;
  if i.status<>'unpaid' then raise exception 'This invoice is already paid.'; end if;
  perform public._rp_pay_treasury(me,i.amount,'hospital');
  update public.hosp_invoices set status='paid',paid_at=now() where id=_invoice;
  return json_build_object('ok',true,'ref',i.ref,'amount',i.amount,'message','Paid ₦'||i.amount||' ('||i.ref||').');
end $$;
create or replace function public.hosp_pay_all() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i record; tot bigint:=0;
begin
  for i in select * from public.hosp_invoices where patient=me and status='unpaid' order by created_at for update loop
    perform public._rp_pay_treasury(me,i.amount,'hospital');
    update public.hosp_invoices set status='paid',paid_at=now() where id=i.id; tot:=tot+i.amount;
  end loop;
  if tot=0 then raise exception 'You have no unpaid bills.'; end if;
  return json_build_object('ok',true,'amount',tot,'message','Paid ₦'||tot||'.');
end $$;
create or replace function public.hosp_desk_lookup(_q text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid; q text:=trim(coalesce(_q,''));
begin
  if not (public._h_has(me,array['receptionist']) or public._h_admin(me)) then raise exception 'Reception staff only.'; end if;
  select p.player_id into pid from public.hosp_patients p where upper(p.patient_no)=upper(q)
    union select pl.id from public.players pl join public.hosp_patients hp on hp.player_id=pl.id where lower(pl.username)=lower(q) limit 1;
  if pid is null then raise exception 'No registered patient found for that number or username.'; end if;
  return json_build_object('id',pid,'name',public._h_name(pid),'patient_no',(select patient_no from public.hosp_patients where player_id=pid),'here',public._rp_slug(pid)='michael-hospital','owed',public._h_owed(pid),
    'queue',(select json_build_object('dept',dept,'ticket',ticket,'status',status) from public.hosp_queue where player_id=pid and status in ('waiting','called')),
    'admitted',exists(select 1 from public.hosp_admissions where patient=pid and status='admitted'),
    'invoices',coalesce((select json_agg(json_build_object('ref',ref,'kind',kind,'amount',amount,'status',status,'at',created_at) order by created_at desc) from (select * from public.hosp_invoices where patient=pid order by created_at desc limit 15) x),'[]'::json));
end $$;

-- records ---------------------------------------------------------------------------------
create or replace function public.hosp_my_record() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
    'patient',(select json_build_object('patient_no',patient_no,'blood',blood,'allergies',allergies,'contact',contact,'since',registered_at) from public.hosp_patients where player_id=me),
    'health',(select health from public.players where id=me),
    'visits',coalesce((select json_agg(json_build_object('id',v.id,'service',v.service,'doctor',public._h_name(v.doctor),'complaint',v.complaint,'findings',v.findings,'diagnosis',v.diagnosis,'notes',v.notes,'referral',v.referral,'hp_before',v.hp_before,'hp_after',v.hp_after,'at',v.created_at) order by v.created_at desc) from (select * from public.hosp_visits where patient=me order by created_at desc limit 20) v),'[]'::json),
    'tests',coalesce((select json_agg(json_build_object('id',o.id,'test',t.name,'kind',o.kind,'status',o.status,'result',o.result,'paid',public._h_paid('order_id',o.id),'at',o.created_at) order by o.created_at desc) from (select * from public.hosp_orders where patient=me order by created_at desc limit 20) o join public.hosp_tests t on t.code=o.test),'[]'::json),
    'prescriptions',coalesce((select json_agg(json_build_object('id',r.id,'drug',d.name,'dosage',r.dosage,'qty',r.qty,'status',r.status,'paid',public._h_paid('rx_id',r.id),'at',r.created_at) order by r.created_at desc) from (select * from public.hosp_rx where patient=me order by created_at desc limit 20) r join public.hosp_drugs d on d.code=r.drug),'[]'::json),
    'invoices',coalesce((select json_agg(json_build_object('id',id,'ref',ref,'label',label,'kind',kind,'amount',amount,'status',status,'at',created_at) order by created_at desc) from (select * from public.hosp_invoices where patient=me order by created_at desc limit 30) i),'[]'::json),
    'admissions',coalesce((select json_agg(json_build_object('id',a.id,'ward',b.ward,'bed',b.label,'status',a.status,'since',a.admitted_at,'until',a.discharged_at,'reason',a.reason) order by a.admitted_at desc) from (select * from public.hosp_admissions where patient=me order by admitted_at desc limit 10) a join public.hosp_beds b on b.id=a.bed),'[]'::json),
    'appointments',coalesce((select json_agg(json_build_object('id',id,'dept',dept,'slot',slot) order by slot) from public.hosp_appointments where player_id=me and status='booked' and slot>now()-interval '1 hour'),'[]'::json));
end $$;
create or replace function public.hosp_patient_record(_pid uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._h_clin(me) or public._h_admin(me)) then raise exception 'Clinical staff only.'; end if;
  if not (public._h_admin(me) or public._rp_slug(_pid)='michael-hospital' or exists(select 1 from public.hosp_visits where patient=_pid and doctor=me)) then raise exception 'You have no care relationship with this patient.'; end if;
  perform public._h_reg(_pid);
  insert into public.hosp_access_log(staff,patient) values(me,_pid);
  return json_build_object('name',public._h_name(_pid),'patient',(select json_build_object('patient_no',patient_no,'blood',blood,'allergies',allergies) from public.hosp_patients where player_id=_pid),
    'health',(select health from public.players where id=_pid),
    'visits',coalesce((select json_agg(json_build_object('id',v.id,'service',v.service,'doctor',public._h_name(v.doctor),'complaint',v.complaint,'findings',v.findings,'diagnosis',v.diagnosis,'at',v.created_at) order by v.created_at desc) from (select * from public.hosp_visits where patient=_pid order by created_at desc limit 10) v),'[]'::json),
    'tests',coalesce((select json_agg(json_build_object('id',o.id,'test',t.name,'status',o.status,'result',o.result) order by o.created_at desc) from (select * from public.hosp_orders where patient=_pid order by created_at desc limit 10) o join public.hosp_tests t on t.code=o.test),'[]'::json),
    'prescriptions',coalesce((select json_agg(json_build_object('drug',d.name,'dosage',r.dosage,'qty',r.qty,'status',r.status) order by r.created_at desc) from (select * from public.hosp_rx where patient=_pid order by created_at desc limit 10) r join public.hosp_drugs d on d.code=r.drug),'[]'::json),
    'admission',(select json_build_object('id',a.id,'bed',b.label,'ward',b.ward,'since',a.admitted_at,'reason',a.reason,'notes',a.notes) from public.hosp_admissions a join public.hosp_beds b on b.id=a.bed where a.patient=_pid and a.status='admitted'),
    'recent_visits_mine',coalesce((select json_agg(json_build_object('id',id,'service',service,'at',created_at) order by created_at desc) from public.hosp_visits where patient=_pid and doctor=me and created_at>now()-interval '12 hours'),'[]'::json));
end $$;

-- jobs ---------------------------------------------------------------------------------------
create or replace function public.hosp_jobs() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); st record;
begin
  select * into st from public.hosp_staff where player_id=me;
  return json_build_object(
    'positions',coalesce((select json_agg(json_build_object('code',p.code,'title',p.title,'dept',p.dept,'salary',p.salary,'shift',p.shift,'req',p.req,'prereq_from',p.prereq_from,'prereq_shifts',p.prereq_shifts,
        'filled',(select count(*) from public.hosp_staff s where s.position=p.code and s.status='active'),'single',p.single) order by p.sort) from public.hosp_positions p),'[]'::json),
    'mine',case when st.player_id is null then null else json_build_object('position',st.position,'status',st.status,'emp_no',st.emp_no,'attendance',st.attendance,'owed',st.owed,'since',st.hired_at,'last_shift',st.last_shift) end,
    'application',(select json_build_object('id',id,'position',position,'status',status) from public.hosp_applications where player_id=me and status='pending'));
end $$;
create or replace function public.hosp_apply(_position text,_note text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p public.hosp_positions; cur public.hosp_staff; ok boolean:=false; mr int;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  select * into p from public.hosp_positions where code=_position; if not found then raise exception 'Unknown position.'; end if;
  select * into cur from public.hosp_staff where player_id=me and status='active';
  if found and cur.position=_position then raise exception 'You already hold this position.'; end if;
  if p.single and exists(select 1 from public.hosp_staff where position=_position and status='active') then raise exception 'The % post is already filled.',p.title; end if;
  mr:=public._role_of(me,'medical');
  if p.prereq_shifts=0 then ok:=true;
  else ok:=(found and cur.position=any(p.prereq_from) and cur.attendance>=p.prereq_shifts) or (mr>=p.medrank and p.medrank>=1) or public._is_admin_pid(me);
  end if;
  if not ok then raise exception 'Requirement not met: %',p.req; end if;
  begin insert into public.hosp_applications(player_id,position,note) values(me,_position,left(coalesce(_note,''),200));
  exception when unique_violation then raise exception 'You already have a pending application.'; end;
  return json_build_object('ok',true,'message','Application for '||p.title||' sent to hospital management.');
end $$;
create or replace function public.hosp_applications_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._h_admin(me) then raise exception 'Hospital management only.'; end if;
  return coalesce((select json_agg(json_build_object('id',a.id,'player',a.player_id,'name',public._h_name(a.player_id),'position',a.position,'title',p.title,'note',a.note,'at',a.created_at) order by a.created_at)
    from public.hosp_applications a join public.hosp_positions p on p.code=a.position where a.status='pending'),'[]'::json);
end $$;
create or replace function public._h_hire(_pid uuid,_pos text) returns void language plpgsql security definer set search_path='' as $$
declare p public.hosp_positions; r text;
begin
  select * into p from public.hosp_positions where code=_pos;
  insert into public.hosp_staff(player_id,position,emp_no) values(_pid,_pos,'MCGH-S-'||lpad(nextval('public.hosp_staff_seq')::text,4,'0'))
    on conflict (player_id) do update set position=excluded.position,status='active',attendance=case when public.hosp_staff.position=excluded.position then public.hosp_staff.attendance else 0 end;
  select role into r from public.rp_roles where player_id=_pid;
  if r is null then insert into public.rp_roles(player_id,role,rank_level,points) values(_pid,'medical',p.medrank,0);
  elsif r='medical' then update public.rp_roles set rank_level=greatest(rank_level,p.medrank) where player_id=_pid; end if;
end $$;
create or replace function public.hosp_review(_app uuid,_approve boolean,_note text default '') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a public.hosp_applications; p public.hosp_positions;
begin
  if not public._h_admin(me) then raise exception 'Hospital management only.'; end if;
  select * into a from public.hosp_applications where id=_app and status='pending' for update; if not found then raise exception 'Application not found.'; end if;
  select * into p from public.hosp_positions where code=a.position;
  if _approve then
    if p.single and exists(select 1 from public.hosp_staff where position=a.position and status='active' and player_id<>a.player_id) then raise exception 'That post is already filled.'; end if;
    perform public._h_hire(a.player_id,a.position);
  end if;
  update public.hosp_applications set status=case when _approve then 'approved' else 'rejected' end,decided_by=me,decided_at=now(),decision_note=left(coalesce(_note,''),200) where id=_app;
  return json_build_object('ok',true,'message',case when _approve then public._h_name(a.player_id)||' hired as '||p.title||'.' else 'Application rejected.' end);
end $$;
create or replace function public.hosp_staff_set(_pid uuid,_position text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p public.hosp_positions;
begin
  if not public._h_admin(me) then raise exception 'Hospital management only.'; end if;
  select * into p from public.hosp_positions where code=_position; if not found then raise exception 'Unknown position.'; end if;
  if p.single and exists(select 1 from public.hosp_staff where position=_position and status='active' and player_id<>_pid) then raise exception 'That post is already filled.'; end if;
  perform public._h_hire(_pid,_position);
  return json_build_object('ok',true,'message',public._h_name(_pid)||' is now '||p.title||'.');
end $$;
create or replace function public.hosp_dismiss(_pid uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._h_admin(me) or _pid=me) then raise exception 'Hospital management only.'; end if;
  update public.hosp_staff set status='ended' where player_id=_pid and status='active'; if not found then raise exception 'Not a hospital employee.'; end if;
  delete from public.rp_roles where player_id=_pid and role='medical';
  return json_build_object('ok',true,'message','Employment ended.');
end $$;
create or replace function public.hosp_staff_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._h_admin(me) then raise exception 'Hospital management only.'; end if;
  return coalesce((select json_agg(json_build_object('player',s.player_id,'name',public._h_name(s.player_id),'position',s.position,'title',p.title,'emp_no',s.emp_no,'attendance',s.attendance,'owed',s.owed,'last_shift',s.last_shift) order by p.sort,s.hired_at)
    from public.hosp_staff s join public.hosp_positions p on p.code=s.position where s.status='active'),'[]'::json);
end $$;
create or replace function public.hosp_clock_in() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s public.hosp_staff; p public.hosp_positions; n int; due bigint; paid bigint:=0;
begin
  perform public._rp_free(me);
  select * into s from public.hosp_staff where player_id=me and status='active'; if not found then raise exception 'You are not a hospital employee.'; end if;
  perform public._rp_need_at(me,'michael-hospital','Hospital');
  perform public._rp_cd(me,'hosp_shift',900);
  select count(*) into n from public.hosp_shifts where player_id=me and at>now()-interval '24 hours'; if n>=8 then raise exception 'Maximum 8 shifts per day.'; end if;
  select * into p from public.hosp_positions where code=s.position;
  due:=p.salary+s.owed;
  begin perform public._gov_spend('health',due,'salary',me,null,'Hospital shift salary',me); paid:=due; update public.hosp_staff set owed=0 where player_id=me;
  exception when others then update public.hosp_staff set owed=owed+p.salary where player_id=me; end;
  insert into public.hosp_shifts(player_id,paid) values(me,paid);
  update public.hosp_staff set attendance=attendance+1,last_shift=now() where player_id=me;
  perform public._h_points(me,1);
  return json_build_object('ok',true,'paid',paid,'message',case when paid>0 then 'Shift logged. Salary ₦'||paid||' paid.' else 'Shift logged. The Health budget is empty, so your salary is owed.' end);
end $$;

-- lock down function execution --------------------------------------------------------------
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like 'hosp\_%' or p.proname like '\_h\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated',f.sig);
    if f.proname like 'hosp\_%' then execute format('grant execute on function %s to authenticated',f.sig); end if;
  end loop; end $$;
