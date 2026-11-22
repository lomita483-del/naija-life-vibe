-- Government administration, part A: structure, audit, ledger, budget, employment, appointments
create sequence if not exists public.gov_ref_seq;
create or replace function public._gov_ref(_p text) returns text language sql security definer set search_path='' as $$ select _p||'-'||to_char(now(),'YYMM')||'-'||lpad(nextval('public.gov_ref_seq')::text,5,'0') $$;

-- offices: Governor / Deputy / Commissioners
update public.gov_offices set title='Governor of Michael City' where code='president';
update public.gov_offices set title='Deputy Governor' where code='vice_president';
update public.gov_offices set title='Commissioner for Finance' where code='minister_finance';
update public.gov_offices set title='Commissioner for Education' where code='minister_education';
update public.gov_offices set title='Commissioner for Health' where code='minister_health';
update public.gov_offices set title='Commissioner for Internal Affairs and Police' where code='minister_police';
insert into public.gov_offices(code,title,rank,salary,seats,elected,term_days,appointed_by) values
 ('sec_gov','Secretary to the State Government',8,42000,1,false,14,'president'),
 ('chief_of_staff','Chief of Staff',8,42000,1,false,14,'president'),
 ('press_secretary','Chief Press Secretary',7,36000,1,false,14,'president'),
 ('special_adviser','Special Adviser',6,30000,5,false,14,'president'),
 ('commissioner_works','Commissioner for Works and Infrastructure',8,40000,1,false,14,'president'),
 ('commissioner_transport','Commissioner for Transportation',8,40000,1,false,14,'president'),
 ('commissioner_justice','Commissioner for Justice (Attorney General)',8,40000,1,false,14,'president'),
 ('commissioner_housing','Commissioner for Housing and Urban Development',8,40000,1,false,14,'president'),
 ('commissioner_commerce','Commissioner for Commerce and Industry',8,40000,1,false,14,'president'),
 ('commissioner_environment','Commissioner for Environment',8,40000,1,false,14,'president'),
 ('commissioner_youth','Commissioner for Youth and Sports',8,40000,1,false,14,'president'),
 ('commissioner_tourism','Commissioner for Tourism and Culture',8,40000,1,false,14,'president'),
 ('commissioner_agriculture','Commissioner for Agriculture',8,40000,1,false,14,'president'),
 ('commissioner_labour','Commissioner for Labour and Employment',8,40000,1,false,14,'president')
on conflict (code) do nothing;

create table if not exists public.gov_ministries(code text primary key,name text not null,office_code text not null,duties text not null default '',budget bigint not null default 0,spent bigint not null default 0,reserved bigint not null default 0,perm_sec uuid references public.players(id) on delete set null,sort int not null default 0);
insert into public.gov_ministries(code,name,office_code,duties,sort) values
 ('finance','Ministry of Finance','minister_finance','Budgets, revenue, expenditure control, allocations and financial reports.',1),
 ('works','Ministry of Works and Infrastructure','commissioner_works','Roads, bridges, streetlights, public infrastructure and inspections.',2),
 ('health','Ministry of Health','minister_health','Public hospitals, healthcare programmes, vaccination and emergency health support.',3),
 ('education','Ministry of Education','minister_education','Public schools, university programmes, scholarships and school development.',4),
 ('transport','Ministry of Transportation','commissioner_transport','Public transport, bus routes, terminals and transport policy.',5),
 ('justice','Ministry of Justice','commissioner_justice','Government legal affairs. Never controls judges or judgments.',6),
 ('internal','Ministry of Internal Affairs','minister_police','Public safety, security meetings, police liaison and emergency response.',7),
 ('housing','Ministry of Housing and Urban Development','commissioner_housing','Estates, affordable housing, housing schemes and urban planning.',8),
 ('commerce','Ministry of Commerce and Industry','commissioner_commerce','Business support, trade events, investment and commercial initiatives.',9),
 ('environment','Ministry of Environment','commissioner_environment','Sanitation, waste, inspections, parks and environmental campaigns.',10),
 ('youth','Ministry of Youth and Sports','commissioner_youth','Sports events, youth programmes, empowerment and facilities.',11),
 ('tourism','Ministry of Tourism and Culture','commissioner_tourism','Festivals, tourism, cultural events and city celebrations.',12),
 ('agriculture','Ministry of Agriculture','commissioner_agriculture','Farming programmes, training, farmer support and food production.',13),
 ('labour','Ministry of Labour and Employment','commissioner_labour','Employment programmes, public job applications, skills training and recruitment.',14)
on conflict (code) do nothing;

-- append-only audit log and treasury ledger
create table if not exists public.gov_audit(id bigserial primary key,at timestamptz not null default now(),actor uuid,action text not null,ref text,detail jsonb not null default '{}');
create table if not exists public.gov_ledger(id bigserial primary key,at timestamptz not null default now(),delta bigint not null,balance bigint not null,src text not null default 'other',ref text);
create table if not exists public.gov_txn(ref text primary key,at timestamptz not null default now(),kind text not null,amount bigint not null check(amount>0),ministry text,to_player uuid,project uuid,by_player uuid,note text);
create or replace function public._gov_immutable() returns trigger language plpgsql as $$ begin raise exception 'Government records cannot be edited or deleted.'; end $$;
drop trigger if exists trg_gov_audit_im on public.gov_audit; create trigger trg_gov_audit_im before update or delete on public.gov_audit for each row execute function public._gov_immutable();
drop trigger if exists trg_gov_ledger_im on public.gov_ledger; create trigger trg_gov_ledger_im before update or delete on public.gov_ledger for each row execute function public._gov_immutable();
drop trigger if exists trg_gov_txn_im on public.gov_txn; create trigger trg_gov_txn_im before update or delete on public.gov_txn for each row execute function public._gov_immutable();
create or replace function public._gov_ledger() returns trigger language plpgsql security definer set search_path='' as $$
begin if new.balance<>old.balance then insert into public.gov_ledger(delta,balance,src,ref) values(new.balance-old.balance,new.balance,coalesce(nullif(current_setting('app.gov_src',true),''),'other'),nullif(current_setting('app.gov_ref',true),'')); end if; return new; end $$;
drop trigger if exists trg_gov_ledger on public.gov_treasury; create trigger trg_gov_ledger after update on public.gov_treasury for each row execute function public._gov_ledger();

-- helpers
create or replace function public._gov_exec(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public._office(_pid,'president') or (public._office(_pid,'vice_president') and exists(select 1 from public.gov_policy where key='acting_governor' and val=1 and (until is null or until>now()))) $$;
create or replace function public._gov_min(_pid uuid,_m text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.gov_ministries where code=_m and public._office(_pid,office_code)) $$;
create or replace function public._gov_may(_pid uuid,_m text) returns boolean language sql stable security definer set search_path='' as $$ select public._gov_exec(_pid) or public._gov_min(_pid,_m) $$;
create or replace function public._gov_staff(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$ select public._office(_pid,'sec_gov') or public._office(_pid,'chief_of_staff') $$;
create or replace function public._gov_official(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.gov_holders where player_id=_pid and (until is null or until>now())) $$;
create or replace function public._gov_audit(_actor uuid,_action text,_ref text default null,_detail jsonb default '{}') returns void language sql security definer set search_path='' as $$ insert into public.gov_audit(actor,action,ref,detail) values(_actor,_action,_ref,coalesce(_detail,'{}')) $$;
create or replace function public._gov_deny(_actor uuid,_action text,_why text) returns json language plpgsql security definer set search_path='' as $$ begin perform public._gov_audit(_actor,'DENIED:'||_action,null,jsonb_build_object('why',_why)); return json_build_object('ok',false,'error',_why); end $$;
create or replace function public._gov_ok(_me uuid,_reg boolean,_action text) returns boolean language plpgsql security definer set search_path='' as $$
begin if _reg then return true; end if; if public._is_admin_pid(_me) then perform public._gov_audit(_me,'ADMIN_OVERRIDE:'||_action,null,'{}'); return true; end if; return false; end $$;
create or replace function public._gov_note(_pid uuid,_t text,_b text) returns void language sql security definer set search_path='' as $$ insert into public.rp_notify(player_id,title,body) select _pid,left(_t,80),left(_b,300) where _pid is not null $$;

create table if not exists public.gov_documents(id uuid primary key default gen_random_uuid(),ref text unique not null,kind text not null,title text not null,body text not null,issued_by uuid references public.players(id) on delete set null,recipient uuid references public.players(id) on delete set null,is_public boolean not null default false,signature text not null,at timestamptz not null default now());
drop trigger if exists trg_gov_docs_im on public.gov_documents; create trigger trg_gov_docs_im before update or delete on public.gov_documents for each row execute function public._gov_immutable();
create or replace function public._gov_doc(_kind text,_title text,_body text,_to uuid,_by uuid,_public boolean) returns text language plpgsql security definer set search_path='' as $$
declare r text:=public._gov_ref('DOC');
begin insert into public.gov_documents(ref,kind,title,body,issued_by,recipient,is_public,signature) values(r,_kind,left(_title,120),left(_body,1500),_by,_to,_public,md5(r||':'||coalesce(_by::text,'')||':'||_body)); return r; end $$;

-- money out of the treasury: only through budgets, always recorded with a unique reference
create or replace function public._gov_spend(_ministry text,_amt bigint,_kind text,_to uuid,_project uuid,_note text,_actor uuid,_from_reserved boolean default false) returns text language plpgsql security definer set search_path='' as $$
declare m record; r text:=public._gov_ref('TX'); b bigint;
begin
  if _amt<=0 then raise exception 'Invalid amount.'; end if;
  if _ministry is not null then
    select * into m from public.gov_ministries where code=_ministry for update;
    if not found then raise exception 'Unknown ministry.'; end if;
    if _from_reserved then
      if m.reserved<_amt then raise exception 'The reserved project funds are not enough.'; end if;
      update public.gov_ministries set reserved=reserved-_amt,spent=spent+_amt where code=_ministry;
    else
      if m.budget-m.spent-m.reserved<_amt then raise exception 'The % budget does not have ₦% available.',m.name,_amt; end if;
      update public.gov_ministries set spent=spent+_amt where code=_ministry;
    end if;
  end if;
  select balance into b from public.gov_treasury where id=1 for update;
  if b<_amt then raise exception 'The treasury cannot cover this payment.'; end if;
  perform set_config('app.gov_src',_kind,true); perform set_config('app.gov_ref',r,true);
  update public.gov_treasury set balance=balance-_amt where id=1;
  perform set_config('app.gov_src','',true); perform set_config('app.gov_ref','',true);
  insert into public.gov_txn(ref,kind,amount,ministry,to_player,project,by_player,note) values(r,_kind,_amt,_ministry,_to,_project,_actor,left(_note,200));
  if _to is not null then perform public._rp_credit(_to,_amt); end if;
  return r;
end $$;

-- ====== appointments ======
create table if not exists public.gov_positions(code text primary key,title text not null,ministry text references public.gov_ministries(code),rank int not null,salary int not null,qual text not null default '',min_corp int not null default 0,cap int not null default 2);
insert into public.gov_positions(code,title,ministry,rank,salary,qual,min_corp,cap) values
 ('admin_officer','Administrative Officer',null,1,12000,'Secondary school certificate',0,3),
 ('finance_officer','Finance Officer','finance',2,18000,'Corporate skill 10+',10,3),
 ('gov_secretary','Government Secretary',null,2,16000,'Secretarial skills',0,2),
 ('personal_assistant','Personal Assistant',null,1,14000,'Good communication',0,2),
 ('pr_officer','Public Relations Officer',null,2,16000,'Media skills',0,2),
 ('ministry_clerk','Ministry Clerk',null,1,11000,'Basic literacy',0,4),
 ('project_inspector','Project Inspector','works',3,22000,'Corporate skill 20+',20,3),
 ('gov_auditor','Government Auditor','finance',3,24000,'Corporate skill 25+',25,2),
 ('procurement_officer','Procurement Officer','finance',2,20000,'Corporate skill 15+',15,2),
 ('dept_assistant','Departmental Assistant',null,1,11000,'Basic literacy',0,4),
 ('civil_servant','Civil Servant',null,1,10000,'Basic literacy',0,6)
on conflict (code) do nothing;
create sequence if not exists public.gov_emp_seq;
create table if not exists public.gov_employees(player_id uuid primary key references public.players(id) on delete cascade,emp_no text unique not null,position text not null,ministry text,rank int not null default 1,salary int not null default 0,status text not null default 'active' check(status in ('active','suspended','terminated')),hired_at timestamptz not null default now(),hired_by uuid,attendance int not null default 0,owed bigint not null default 0,last_shift timestamptz);
create table if not exists public.gov_shifts(id bigserial primary key,player_id uuid not null,at timestamptz not null default now(),paid bigint not null default 0);
create index if not exists gov_shifts_p on public.gov_shifts(player_id,at desc);
create table if not exists public.gov_applications(id uuid primary key default gen_random_uuid(),ref text unique not null,player_id uuid not null references public.players(id) on delete cascade,position text not null references public.gov_positions(code),ministry text not null references public.gov_ministries(code),letter text not null default '',status text not null default 'applied' check(status in ('applied','interview','hired','rejected')),decided_by uuid,note text,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create unique index if not exists gov_app_one on public.gov_applications(player_id) where status in ('applied','interview');
create table if not exists public.gov_evaluations(id bigserial primary key,ministry text not null,evaluator uuid,score int not null check(score between 1 and 10),note text,at timestamptz not null default now());
create or replace function public._gov_empno() returns text language sql security definer set search_path='' as $$ select 'GH-'||lpad(nextval('public.gov_emp_seq')::text,5,'0') $$;

create or replace function public.gov_appoint(_office text,_target uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o record; n int; ref text; mc text;
begin
  select * into o from public.gov_offices where code=_office;
  if not found or o.elected or o.appointed_by is distinct from 'president' then return public._gov_deny(me,'appoint','That office is not filled by the Governor.'); end if;
  if not public._gov_ok(me,public._gov_exec(me),'appoint '||_office) then return public._gov_deny(me,'appoint '||_office,'Only the Governor, or the Deputy Governor while acting, can make appointments.'); end if;
  if _target=me and not public._is_admin_pid(me) then return public._gov_deny(me,'appoint self','You cannot appoint yourself.'); end if;
  if not exists(select 1 from public.players where id=_target) then return public._gov_deny(me,'appoint','Player not found.'); end if;
  if exists(select 1 from public.players where id=_target and jail_until>now()) then return public._gov_deny(me,'appoint','That person is in jail.'); end if;
  if o.rank>=7 and exists(select 1 from public.gov_holders h join public.gov_offices x on x.code=h.office where h.player_id=_target and (h.until is null or h.until>now()) and x.rank>=7 and h.office<>_office) then return public._gov_deny(me,'appoint','That person already holds another senior office.'); end if;
  select count(*) into n from public.gov_audit where actor=me and action like 'APPOINT %' and at>now()-interval '1 hour'; if n>=20 then return public._gov_deny(me,'appoint','Too many appointments in the last hour.'); end if;
  select count(*) into n from public.gov_holders where office=_office and (until is null or until>now());
  if o.seats=1 then update public.gov_holders set until=now() where office=_office and (until is null or until>now());
  elsif n>=o.seats then return public._gov_deny(me,'appoint','All seats for that office are filled.'); end if;
  insert into public.gov_holders(office,player_id,party_id,until,source) values(_office,_target,public._party_of(_target),now()+make_interval(days=>o.term_days),'appointed');
  select code into mc from public.gov_ministries where office_code=_office;
  insert into public.gov_employees(player_id,emp_no,position,ministry,rank,salary,status,hired_by) values(_target,public._gov_empno(),_office,mc,o.rank,0,'active',me)
    on conflict(player_id) do update set position=excluded.position,ministry=excluded.ministry,rank=excluded.rank,salary=0,status='active';
  ref:=public._gov_doc('appointment_letter','Appointment: '||o.title,public._rp_pname(_target)||' is appointed '||o.title||' by '||public._rp_pname(me)||' with effect from '||to_char(now(),'DD Mon YYYY')||'.',_target,me,true);
  perform public._announce(me,o.title||' appointed',public._rp_pname(_target)||' has been appointed '||o.title||'.');
  perform public._gov_note(_target,'You have been appointed','You are now '||o.title||'. Appointment letter '||ref||'.');
  perform public._gov_audit(me,'APPOINT '||_office,ref,jsonb_build_object('target',_target));
  return json_build_object('ok',true,'ref',ref);
end $$;
create or replace function public.pres_appoint(_office text,_target uuid) returns json language plpgsql security definer set search_path='' as $$
declare v json;
begin v:=public.gov_appoint(_office,_target); if not coalesce((v->>'ok')::boolean,false) then raise exception '%',v->>'error'; end if; return v; end $$;

create or replace function public.gov_remove(_office text,_target uuid,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o record; ref text;
begin
  select * into o from public.gov_offices where code=_office;
  if not found then return public._gov_deny(me,'remove','Unknown office.'); end if;
  if o.elected and not public._is_admin_pid(me) then return public._gov_deny(me,'remove '||_office,'Elected offices can only be removed by the electoral process.'); end if;
  if not public._gov_ok(me,public._gov_exec(me) and not o.elected,'remove '||_office) then return public._gov_deny(me,'remove '||_office,'Only the Governor can remove appointed officials.'); end if;
  if length(trim(coalesce(_reason,'')))<10 then return public._gov_deny(me,'remove','Give a written reason (at least 10 characters).'); end if;
  if _target=me then return public._gov_deny(me,'remove','You cannot remove yourself this way. Use resignation.'); end if;
  if not exists(select 1 from public.gov_holders where office=_office and player_id=_target and (until is null or until>now())) then return public._gov_deny(me,'remove','That person does not hold that office.'); end if;
  update public.gov_holders set until=now() where office=_office and player_id=_target and (until is null or until>now());
  update public.gov_employees set status='terminated' where player_id=_target and position=_office;
  ref:=public._gov_doc('dismissal_notice','Removal from '||o.title,public._rp_pname(_target)||' is removed from '||o.title||'. Reason on record: '||left(_reason,300),_target,me,false);
  perform public._announce(me,o.title||' vacated',public._rp_pname(_target)||' is no longer '||o.title||'.');
  perform public._gov_note(_target,'Removed from office','You were removed as '||o.title||'. Notice '||ref||'.');
  perform public._gov_audit(me,'REMOVE '||_office,ref,jsonb_build_object('target',_target,'reason',left(_reason,300)));
  return json_build_object('ok',true,'ref',ref);
end $$;

create or replace function public.gov_delegate(_hours int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._gov_ok(me,public._office(me,'president'),'delegate') then return public._gov_deny(me,'delegate','Only the Governor can authorise the Deputy Governor to act.'); end if;
  _hours:=greatest(0,least(coalesce(_hours,0),48));
  if _hours=0 then delete from public.gov_policy where key='acting_governor';
  else insert into public.gov_policy(key,val,until) values('acting_governor',1,now()+make_interval(hours=>_hours)) on conflict(key) do update set val=1,until=excluded.until; end if;
  perform public._gov_audit(me,'DELEGATE',null,jsonb_build_object('hours',_hours));
  return json_build_object('ok',true,'hours',_hours);
end $$;

-- ====== budget (legislature = Senators) ======
create table if not exists public.gov_budget_cycles(id uuid primary key default gen_random_uuid(),ref text unique not null,status text not null default 'draft' check(status in ('draft','submitted','approved','rejected')),created_by uuid,created_at timestamptz not null default now(),submitted_at timestamptz,decided_at timestamptz,vacant_assembly boolean not null default false);
create table if not exists public.gov_budget_lines(cycle uuid not null references public.gov_budget_cycles(id) on delete cascade,ministry text not null references public.gov_ministries(code),requested bigint not null check(requested>0),reviewed bigint,note text,requested_by uuid,reviewed_by uuid,primary key(cycle,ministry));
create table if not exists public.gov_budget_votes(cycle uuid not null references public.gov_budget_cycles(id) on delete cascade,senator uuid not null references public.players(id) on delete cascade,yes boolean not null,at timestamptz not null default now(),primary key(cycle,senator));

create or replace function public.gov_budget_request(_ministry text,_amount bigint,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c uuid;
begin
  if not public._gov_ok(me,public._gov_min(me,_ministry),'budget request') then return public._gov_deny(me,'budget request '||_ministry,'Only that ministry''s Commissioner can submit its budget.'); end if;
  if _amount<=0 or _amount>500000000 then return public._gov_deny(me,'budget request','Request between ₦1 and ₦500,000,000.'); end if;
  select id into c from public.gov_budget_cycles where status='draft' order by created_at desc limit 1;
  if c is null then insert into public.gov_budget_cycles(ref,created_by) values(public._gov_ref('BUD'),me) returning id into c; end if;
  insert into public.gov_budget_lines(cycle,ministry,requested,note,requested_by) values(c,_ministry,_amount,left(_note,200),me)
    on conflict(cycle,ministry) do update set requested=excluded.requested,note=excluded.note,requested_by=me,reviewed=null,reviewed_by=null;
  perform public._gov_audit(me,'BUDGET REQUEST',null,jsonb_build_object('ministry',_ministry,'amount',_amount));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_budget_review(_ministry text,_amount bigint,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); l record; c uuid;
begin
  if not public._gov_ok(me,(public._gov_min(me,'finance') and _ministry<>'finance') or (public._gov_exec(me) and _ministry='finance'),'budget review') then return public._gov_deny(me,'budget review','Only the Finance Commissioner reviews other ministries (the Governor reviews Finance).'); end if;
  select id into c from public.gov_budget_cycles where status='draft' order by created_at desc limit 1;
  select * into l from public.gov_budget_lines where cycle=c and ministry=_ministry;
  if not found then return public._gov_deny(me,'budget review','No request from that ministry.'); end if;
  if l.requested_by=me and not public._is_admin_pid(me) then return public._gov_deny(me,'budget review','You cannot review your own request.'); end if;
  if _amount<0 or _amount>l.requested then return public._gov_deny(me,'budget review','Reviewed amount must be between 0 and the request.'); end if;
  update public.gov_budget_lines set reviewed=_amount,note=coalesce(nullif(left(_note,200),''),note),reviewed_by=me where cycle=c and ministry=_ministry;
  perform public._gov_audit(me,'BUDGET REVIEW',null,jsonb_build_object('ministry',_ministry,'amount',_amount));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_budget_submit() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c uuid; tot bigint; free bigint; s record;
begin
  if not public._gov_ok(me,public._gov_exec(me),'budget submit') then return public._gov_deny(me,'budget submit','Only the Governor submits the executive budget.'); end if;
  select id into c from public.gov_budget_cycles where status='draft' order by created_at desc limit 1;
  if c is null then return public._gov_deny(me,'budget submit','No draft budget.'); end if;
  if exists(select 1 from public.gov_budget_lines where cycle=c and reviewed is null) then return public._gov_deny(me,'budget submit','Finance has not reviewed every ministry request yet.'); end if;
  select coalesce(sum(reviewed),0) into tot from public.gov_budget_lines where cycle=c;
  select (select balance from public.gov_treasury where id=1)-coalesce((select sum(budget-spent) from public.gov_ministries),0) into free;
  if tot>free then return public._gov_deny(me,'budget submit','The budget (₦'||tot||') is more than the unallocated treasury (₦'||greatest(free,0)||').'); end if;
  update public.gov_budget_cycles set status='submitted',submitted_at=now() where id=c;
  for s in select distinct player_id from public.gov_holders where office='senator' and (until is null or until>now()) loop perform public._gov_note(s.player_id,'Budget awaiting your vote','The Governor has submitted the executive budget to the Assembly.'); end loop;
  perform public._announce(me,'Executive budget submitted','The Governor submitted the executive budget to the Legislative Assembly for approval.');
  perform public._gov_audit(me,'BUDGET SUBMIT',null,jsonb_build_object('total',tot));
  return json_build_object('ok',true,'total',tot);
end $$;
create or replace function public._gov_budget_enact(_c uuid,_vacant boolean) returns void language plpgsql security definer set search_path='' as $$
declare l record; r text;
begin
  for l in select * from public.gov_budget_lines where cycle=_c and coalesce(reviewed,0)>0 loop
    update public.gov_ministries set budget=budget+l.reviewed where code=l.ministry;
    r:=public._gov_ref('ALC');
    insert into public.gov_txn(ref,kind,amount,ministry,note) values(r,'allocation',l.reviewed,l.ministry,'Budget allocation');
  end loop;
  update public.gov_budget_cycles set status='approved',decided_at=now(),vacant_assembly=_vacant where id=_c;
  perform public._announce(null,'State budget approved','The state budget has been approved'||case when _vacant then ' (no Senators seated: enacted under the vacancy rule)' else ' by the Legislative Assembly' end||'. Ministry allocations are now available.');
end $$;
create or replace function public.gov_budget_vote(_yes boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record; n int; y int; nn int;
begin
  if not public._office(me,'senator') then return public._gov_deny(me,'budget vote','Only seated Senators vote on the budget.'); end if;
  select * into c from public.gov_budget_cycles where status='submitted' order by submitted_at desc limit 1 for update;
  if not found then return public._gov_deny(me,'budget vote','No budget is awaiting a vote.'); end if;
  begin insert into public.gov_budget_votes(cycle,senator,yes) values(c.id,me,_yes);
  exception when unique_violation then return public._gov_deny(me,'budget vote','You have already voted on this budget.'); end;
  select count(distinct player_id) into n from public.gov_holders where office='senator' and (until is null or until>now());
  select count(*) filter(where yes),count(*) filter(where not yes) into y,nn from public.gov_budget_votes where cycle=c.id;
  if y*2>n then perform public._gov_budget_enact(c.id,false);
  elsif nn*2>=n then update public.gov_budget_cycles set status='rejected',decided_at=now() where id=c.id; perform public._announce(null,'State budget rejected','The Assembly rejected the executive budget.'); end if;
  perform public._gov_audit(me,'BUDGET VOTE',c.ref,jsonb_build_object('yes',_yes));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_budget_enact_vacant() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record;
begin
  if not public._gov_ok(me,public._gov_exec(me),'budget vacant') then return public._gov_deny(me,'budget vacant','Only the Governor can use the vacancy rule.'); end if;
  if exists(select 1 from public.gov_holders where office='senator' and (until is null or until>now())) then return public._gov_deny(me,'budget vacant','Senators are seated: the Assembly must vote.'); end if;
  select * into c from public.gov_budget_cycles where status='submitted' order by submitted_at desc limit 1 for update;
  if not found then return public._gov_deny(me,'budget vacant','No submitted budget.'); end if;
  perform public._gov_budget_enact(c.id,true);
  perform public._gov_audit(me,'BUDGET ENACT (assembly vacant)',c.ref,'{}');
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_budget_state() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object('senators',(select count(distinct player_id) from public.gov_holders where office='senator' and (until is null or until>now())),
   'cycles',coalesce((select json_agg(x) from (select c.id,c.ref,c.status,c.submitted_at,c.vacant_assembly,
      (select count(*) from public.gov_budget_votes v where v.cycle=c.id and v.yes) yes,(select count(*) from public.gov_budget_votes v where v.cycle=c.id and not v.yes) no,
      exists(select 1 from public.gov_budget_votes v where v.cycle=c.id and v.senator=me) voted,
      (select coalesce(json_agg(json_build_object('ministry',l.ministry,'requested',l.requested,'reviewed',l.reviewed,'note',l.note)),'[]'::json) from public.gov_budget_lines l where l.cycle=c.id) lines
     from public.gov_budget_cycles c order by c.created_at desc limit 4) x),'[]'::json));
end $$;

-- ====== employment ======
create or replace function public.gov_vacancies() returns json language sql stable security definer set search_path='' as $$
 select coalesce(json_agg(json_build_object('position',p.code,'title',p.title,'ministry',m.code,'ministry_name',m.name,'salary',p.salary,'qual',p.qual,'open',p.cap-(select count(*) from public.gov_employees e where e.position=p.code and e.ministry=m.code and e.status='active')) order by m.sort,p.rank),'[]'::json)
 from public.gov_positions p join public.gov_ministries m on (p.ministry is null or p.ministry=m.code)
 where p.cap>(select count(*) from public.gov_employees e where e.position=p.code and e.ministry=m.code and e.status='active') $$;
create or replace function public.gov_apply(_position text,_ministry text,_letter text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; sk int; aref text;
begin
  perform public._rp_free(me); perform public._rp_cd(me,'gov_apply',30);
  select * into p from public.gov_positions where code=_position;
  if not found or (p.ministry is not null and p.ministry<>_ministry) or not exists(select 1 from public.gov_ministries where code=_ministry) then raise exception 'That vacancy does not exist.'; end if;
  if exists(select 1 from public.gov_employees where player_id=me and status<>'terminated') then raise exception 'You already work for the government.'; end if;
  select coalesce(skill_corporate,0) into sk from public.players where id=me;
  if sk<p.min_corp then raise exception 'You need corporate skill % for this post (you have %).',p.min_corp,sk; end if;
  if length(trim(coalesce(_letter,'')))<10 then raise exception 'Write a short application letter.'; end if;
  begin insert into public.gov_applications(ref,player_id,position,ministry,letter) values(public._gov_ref('APP'),me,_position,_ministry,left(_letter,500)) returning gov_applications.ref into aref;
  exception when unique_violation then raise exception 'You already have an application in progress.'; end;
  return json_build_object('ok',true,'ref',aref);
end $$;
create or replace function public.gov_applications_list(_ministry text default null) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select a.id,a.ref,a.position,(select title from public.gov_positions where code=a.position) title,a.ministry,a.status,a.note,a.created_at,a.letter,public._rp_pname(a.player_id) who,(a.player_id=me) mine,coalesce(pl.skill_corporate,0) skill
    from public.gov_applications a join public.players pl on pl.id=a.player_id
    where a.player_id=me or (_ministry is not null and a.ministry=_ministry and (public._gov_may(me,_ministry) or public._gov_staff(me) or public._is_admin_pid(me)))
    order by a.created_at desc limit 40) x),'[]'::json);
end $$;
create or replace function public.gov_application_decide(_id uuid,_action text,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a record; p record; n int; ref text;
begin
  select * into a from public.gov_applications where id=_id for update;
  if not found then return public._gov_deny(me,'application','Application not found.'); end if;
  if not public._gov_ok(me,public._gov_may(me,a.ministry) or public._gov_staff(me),'application '||_action) then return public._gov_deny(me,'application '||_action,'You do not manage recruitment for that ministry.'); end if;
  if a.player_id=me then return public._gov_deny(me,'application','You cannot decide your own application.'); end if;
  if a.status in ('hired','rejected') then return public._gov_deny(me,'application','That application is closed.'); end if;
  if _action='interview' then update public.gov_applications set status='interview',decided_by=me,note=left(_note,200),updated_at=now() where id=_id; perform public._gov_note(a.player_id,'Interview invitation','Your application '||a.ref||' was shortlisted. Please attend the interview at Government House.');
  elsif _action='reject' then update public.gov_applications set status='rejected',decided_by=me,note=left(_note,200),updated_at=now() where id=_id; perform public._gov_note(a.player_id,'Application unsuccessful','Application '||a.ref||' was not successful.');
  elsif _action='hire' then
    if a.status<>'interview' then return public._gov_deny(me,'application','Interview the candidate before hiring.'); end if;
    select * into p from public.gov_positions where code=a.position;
    select count(*) into n from public.gov_employees where position=a.position and ministry=a.ministry and status='active'; if n>=p.cap then return public._gov_deny(me,'application','That position is full.'); end if;
    select count(*) into n from public.gov_employees where ministry=a.ministry and status='active' and salary>0; if n>=12 then return public._gov_deny(me,'application','That ministry has reached its staffing limit (12).'); end if;
    if exists(select 1 from public.gov_employees where player_id=a.player_id and status<>'terminated') then return public._gov_deny(me,'application','That player already works for the government.'); end if;
    insert into public.gov_employees(player_id,emp_no,position,ministry,rank,salary,hired_by) values(a.player_id,public._gov_empno(),a.position,a.ministry,p.rank,p.salary,me)
      on conflict(player_id) do update set position=excluded.position,ministry=excluded.ministry,rank=excluded.rank,salary=excluded.salary,status='active',hired_at=now(),hired_by=me;
    update public.gov_applications set status='hired',decided_by=me,note=left(_note,200),updated_at=now() where id=_id;
    ref:=public._gov_doc('appointment_letter','Employment: '||p.title,public._rp_pname(a.player_id)||' is employed as '||p.title||' in the '||(select name from public.gov_ministries where code=a.ministry)||'. Salary ₦'||p.salary||' per shift.',a.player_id,me,false);
    perform public._gov_note(a.player_id,'You are hired','Appointment letter '||ref||'. Report to Government House and clock in for your shifts.');
  else return public._gov_deny(me,'application','Unknown action.'); end if;
  perform public._gov_audit(me,'APPLICATION '||upper(_action),a.ref,jsonb_build_object('player',a.player_id));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_promote(_player uuid,_position text,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record; p record;
begin
  select * into e from public.gov_employees where player_id=_player and status='active';
  select * into p from public.gov_positions where code=_position;
  if e.player_id is null or p.code is null then return public._gov_deny(me,'promote','Employee or position not found.'); end if;
  if not public._gov_ok(me,public._gov_may(me,e.ministry),'promote') then return public._gov_deny(me,'promote','Only that ministry''s Commissioner or the Governor can promote.'); end if;
  if _player=me then return public._gov_deny(me,'promote','You cannot promote yourself.'); end if;
  if e.salary=0 then return public._gov_deny(me,'promote','Officials are appointed, not promoted.'); end if;
  if p.rank<>e.rank+1 or (p.ministry is not null and p.ministry<>e.ministry) then return public._gov_deny(me,'promote','Promotion must be to the next rank within the ministry.'); end if;
  if (select count(*) from public.gov_shifts where player_id=_player)<5 then return public._gov_deny(me,'promote','The employee needs at least 5 completed shifts.'); end if;
  update public.gov_employees set position=_position,rank=p.rank,salary=p.salary where player_id=_player;
  perform public._gov_note(_player,'Promotion','You are promoted to '||p.title||'.');
  perform public._gov_audit(me,'PROMOTE',null,jsonb_build_object('player',_player,'to',_position,'note',left(_note,120)));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_terminate(_player uuid,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record;
begin
  select * into e from public.gov_employees where player_id=_player and status='active';
  if e.player_id is null or e.salary=0 then return public._gov_deny(me,'terminate','Not a civil-service employee.'); end if;
  if not public._gov_ok(me,public._gov_may(me,e.ministry),'terminate') then return public._gov_deny(me,'terminate','Only that ministry''s Commissioner or the Governor can terminate.'); end if;
  if _player=me or length(trim(coalesce(_reason,'')))<10 then return public._gov_deny(me,'terminate','Give a reason (10+ characters); you cannot terminate yourself.'); end if;
  update public.gov_employees set status='terminated' where player_id=_player;
  perform public._gov_note(_player,'Employment ended','Your government employment was terminated.');
  perform public._gov_audit(me,'TERMINATE',null,jsonb_build_object('player',_player,'reason',left(_reason,200)));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_clock_in() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record; n int; due bigint; ref text; paid bigint:=0;
begin
  perform public._rp_free(me);
  select * into e from public.gov_employees where player_id=me and status='active';
  if not found then raise exception 'You are not a government employee.'; end if;
  perform public._rp_need_at(me,'michael-government','Government House');
  perform public._rp_cd(me,'gov_shift',900);
  select count(*) into n from public.gov_shifts where player_id=me and at>now()-interval '24 hours'; if n>=8 then raise exception 'Maximum 8 shifts per day.'; end if;
  due:=e.salary+e.owed;
  if e.salary>0 then
    begin ref:=public._gov_spend(e.ministry,due,'salary',me,null,'Shift salary',me); paid:=due; update public.gov_employees set owed=0 where player_id=me;
    exception when others then update public.gov_employees set owed=owed+e.salary where player_id=me; end;
  end if;
  insert into public.gov_shifts(player_id,paid) values(me,paid);
  update public.gov_employees set attendance=attendance+1,last_shift=now() where player_id=me;
  return json_build_object('ok',true,'paid',paid,'owed',case when e.salary>0 and paid=0 then e.owed+e.salary else 0 end,'message',case when paid>0 then 'Shift logged. Salary ₦'||paid||' paid by your ministry.' when e.salary>0 then 'Shift logged. The ministry budget is exhausted: salary recorded as owed.' else 'Shift logged.' end);
end $$;
create or replace function public.gov_my_card() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r json;
begin
  select json_build_object('emp_no',e.emp_no,'name',coalesce(p.display_name,p.username),'title',coalesce((select title from public.gov_offices where code=e.position),(select title from public.gov_positions where code=e.position),e.position),
    'ministry',(select name from public.gov_ministries where code=e.ministry),'rank',e.rank,'since',e.hired_at,'status',e.status,'attendance',e.attendance,'owed',e.owed,'salary',e.salary,
    'avatar',p.avatar,'gender',p.gender,'skin',p.skin_tone,'shirt',p.shirt_color,'last_shift',e.last_shift) into r
  from public.gov_employees e join public.players p on p.id=e.player_id where e.player_id=me;
  return r;
end $$;
create or replace function public.gov_employees_list(_ministry text) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._gov_may(me,_ministry) or public._gov_staff(me) or public._is_admin_pid(me) or public._gov_audit_reader(me)) then return '[]'::json; end if;
  return coalesce((select json_agg(x order by x.rank desc) from (select e.player_id,e.emp_no,public._rp_pname(e.player_id) name,coalesce((select title from public.gov_positions where code=e.position),(select title from public.gov_offices where code=e.position),e.position) title,e.rank,e.salary,e.status,e.attendance,e.owed from public.gov_employees e where e.ministry=_ministry and e.status<>'terminated') x),'[]'::json);
end $$;
create or replace function public._gov_audit_reader(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public._gov_exec(_pid) or public._is_admin_pid(_pid) or exists(select 1 from public.gov_employees where player_id=_pid and status='active' and position='gov_auditor') $$;

-- lock the new tables: access only through the functions above
do $$ declare t text; begin foreach t in array array['gov_ministries','gov_audit','gov_ledger','gov_txn','gov_documents','gov_positions','gov_employees','gov_shifts','gov_applications','gov_evaluations','gov_budget_cycles','gov_budget_lines','gov_budget_votes'] loop
  execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); end loop; end $$;
grant execute on function public.gov_appoint(text,uuid),public.gov_remove(text,uuid,text),public.gov_delegate(int),public.gov_budget_request(text,bigint,text),public.gov_budget_review(text,bigint,text),public.gov_budget_submit(),public.gov_budget_vote(boolean),public.gov_budget_enact_vacant(),public.gov_budget_state(),public.gov_vacancies(),public.gov_apply(text,text,text),public.gov_applications_list(text),public.gov_application_decide(uuid,text,text),public.gov_promote(uuid,text,text),public.gov_terminate(uuid,text),public.gov_clock_in(),public.gov_my_card(),public.gov_employees_list(text) to authenticated;
