-- High Court of Justice: extends the existing civic court system (rp_cases, rp_roles, gov_offices, police arrests, treasury). No parallel system.

-- ---------------------------------------------------------------- case file columns
alter table public.rp_cases
  add column if not exists case_no text,
  add column if not exists category text,
  add column if not exists description text,
  add column if not exists plaintiff uuid references public.players(id) on delete set null,
  add column if not exists prosecutor uuid references public.players(id) on delete set null,
  add column if not exists hearing_at timestamptz,
  add column if not exists court_room text,
  add column if not exists court_state text,
  add column if not exists summoned_at timestamptz,
  add column if not exists evidence jsonb not null default '[]'::jsonb,
  add column if not exists witnesses uuid[] not null default '{}',
  add column if not exists proceedings jsonb not null default '[]'::jsonb,
  add column if not exists judgment text;
create sequence if not exists public.court_case_seq;
create or replace function public._court_case_defaults() returns trigger language plpgsql set search_path='' as $$
begin
  if new.case_no is null then new.case_no:='HC/'||to_char(now(),'YYYY')||'/'||lpad(nextval('public.court_case_seq')::text,5,'0'); end if;
  if new.category is null then new.category:=case when new.kind='fine' then 'traffic' else 'criminal' end; end if;
  if new.court_state is null then new.court_state:=case when new.status in ('paid','convicted','dismissed') then 'judged' else 'filed' end; end if;
  return new;
end $$;
drop trigger if exists rp_cases_defaults on public.rp_cases;
create trigger rp_cases_defaults before insert on public.rp_cases for each row execute function public._court_case_defaults();
update public.rp_cases set case_no='HC/'||to_char(created_at,'YYYY')||'/'||lpad(nextval('public.court_case_seq')::text,5,'0') where case_no is null;
update public.rp_cases set category=case when kind='fine' then 'traffic' else 'criminal' end where category is null;
update public.rp_cases set court_state=case when status in ('paid','convicted','dismissed') then 'judged' else 'filed' end where court_state is null;
create unique index if not exists rp_cases_case_no_uq on public.rp_cases(case_no);

create table if not exists public.court_warrants(
  id uuid primary key default gen_random_uuid(), target uuid not null references public.players(id) on delete cascade,
  issued_by uuid references public.players(id) on delete set null, reason text not null, status text not null default 'active',
  served_by uuid references public.players(id) on delete set null, created_at timestamptz not null default now(), served_at timestamptz);
alter table public.court_warrants enable row level security;

-- ---------------------------------------------------------------- court roles join the existing role system
insert into public.rp_role_defs(role,rank_level,title,min_points,salary) values
 ('court_staff',0,'Court Clerk',0,4000),('court_staff',1,'Bailiff',30,6500),('court_staff',2,'Court Security Officer',70,8000),('court_staff',3,'Court Registrar',null,12000),
 ('prosecutor',0,'Assistant Prosecutor',0,6000),('prosecutor',1,'State Prosecutor',40,10000),('prosecutor',2,'Director of Public Prosecutions',null,18000),
 ('public_defender',0,'Public Defender',0,6000)
on conflict do nothing;

create or replace function public.role_appoint(_target uuid,_role text,_rank int) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); ok boolean:=false;
begin
  if not exists(select 1 from public.rp_role_defs where role=_role and rank_level=_rank) then raise exception 'Unknown role.'; end if;
  ok:=public._is_admin_pid(me) or public._office(me,'president')
    or (_role='police' and public._office(me,'minister_police'))
    or (_role='medical' and public._office(me,'minister_health'))
    or (_role in ('judge','court_staff','prosecutor','public_defender') and public._office(me,'chief_judge'))
    or (_role='inec' and public._office(me,'inec_chairman'))
    or (_role='teacher' and public._office(me,'minister_education'));
  if not ok then raise exception 'You do not have the authority to appoint to that role.'; end if;
  insert into public.rp_roles(player_id,role,rank_level,points) values(_target,_role,_rank,0)
  on conflict(player_id) do update set role=excluded.role, rank_level=excluded.rank_level, since=now();
end $$;

-- ---------------------------------------------------------------- who am I in court, and which zones may I enter
create or replace function public.court_access() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); r text; rk int:=0; adm boolean; chief boolean; judge boolean; staff boolean; lawyer boolean; legal boolean; sec boolean; lbl text; z text[]:=array['public'];
begin
  select role,rank_level into r,rk from public.rp_roles where player_id=me;
  rk:=coalesce(rk,0);
  adm:=public._is_admin_pid(me); chief:=public._office(me,'chief_judge');
  judge:=adm or chief or coalesce(r,'')='judge'; staff:=coalesce(r,'')='court_staff';
  lawyer:=coalesce(r,'') in ('legal','prosecutor','public_defender'); legal:=coalesce(r,'') in ('prosecutor','public_defender') or (coalesce(r,'')='legal' and rk>=1);
  sec:=(staff and rk>=1) or coalesce(r,'')='police';
  if lawyer or judge or staff then z:=array_append(z,'lawyer'); end if;
  if legal or judge then z:=array_append(z,'legal'); end if;
  if staff or judge then z:=array_append(z,'admin'); end if;
  if sec or judge then z:=array_append(z,'security'); end if;
  if judge then z:=array_append(z,'chambers'); end if;
  lbl:=case when chief then 'Chief Judge' when adm then 'Administrator' else coalesce((select title from public.rp_role_defs d where d.role=r and d.rank_level=rk),'Citizen') end;
  return json_build_object('label',lbl,'role',coalesce(r,'citizen'),'rank',rk,'judge',judge,'staff',staff,'registrar',(staff and rk>=3) or judge,'prosecutor',coalesce(r,'')='prosecutor' or adm,
    'defender',coalesce(r,'')='public_defender','lawyer',lawyer,'police',coalesce(r,'')='police','chief',chief or adm,'zones',to_json(z));
end $$;

-- ---------------------------------------------------------------- file a complaint (plaintiff -> case)
create or replace function public.court_file(_defendant text,_category text,_title text,_description text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); d uuid; cid uuid; cno text;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  perform public._rp_free(me);
  if _category not in ('criminal','civil','property','contract','traffic','fraud','assault','theft','government') then raise exception 'Choose a case category.'; end if;
  if length(trim(coalesce(_title,'')))<4 then raise exception 'Give the complaint a title.'; end if;
  select id into d from public.players where lower(username)=lower(trim(_defendant)) or lower(display_name)=lower(trim(_defendant)) order by (lower(username)=lower(trim(_defendant))) desc limit 1;
  if d is null then raise exception 'No player with that name.'; end if;
  if d=me then raise exception 'You cannot file a complaint against yourself.'; end if;
  perform public._rp_cd(me,'court_file',60);
  perform public._rp_pay_treasury(me,5000,'court_filing_fee');
  insert into public.rp_cases(defendant,plaintiff,kind,title,description,category,status,court_state)
    values(d,me,'complaint',left(trim(_title),120),left(coalesce(_description,''),600),_category,'open','filed') returning id,case_no into cid,cno;
  return json_build_object('ok',true,'id',cid,'case_no',cno,'message','Complaint filed as '||cno||'. Filing fee ₦5,000 paid.');
end $$;

-- police: submit an arrest report straight to the court docket (prosecutors review it)
create or replace function public.court_arrest_report(_name text,_title text,_description text,_category text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); d uuid; cno text;
begin
  if public._role_of(me,'police')<0 and not public._is_admin_pid(me) then raise exception 'Only police officers can submit arrest reports.'; end if;
  if _category not in ('criminal','traffic','fraud','assault','theft') then raise exception 'Choose a criminal category.'; end if;
  select id into d from public.players where lower(username)=lower(trim(_name)) or lower(display_name)=lower(trim(_name)) limit 1;
  if d is null then raise exception 'No player with that name.'; end if;
  if d=me then raise exception 'You cannot report yourself.'; end if;
  insert into public.rp_cases(defendant,officer,kind,title,description,category,status,court_state,fine,jail_minutes)
    values(d,me,'arrest',left(coalesce(nullif(trim(_title),''),'Arrest report'),120),left(coalesce(_description,''),600),_category,'open','filed',0,0) returning case_no into cno;
  perform public._rp_points(me,2);
  return json_build_object('ok',true,'case_no',cno);
end $$;

-- ---------------------------------------------------------------- docket
create or replace function public.court_docket() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); wide boolean;
begin
  wide:=(a->>'judge')::boolean or (a->>'staff')::boolean or (a->>'prosecutor')::boolean or (a->>'defender')::boolean;
  return json_build_object('access',a,'cases',coalesce((select json_agg(row_to_json(t) order by t.created_at desc) from (
    select c.id,c.case_no,c.category,c.kind,c.title,c.description,c.status,c.court_state,c.fine,c.jail_minutes,c.hearing_at,c.court_room,c.verdict,c.judgment,c.created_at,
      public._rp_pname(c.defendant) as defendant,public._rp_pname(c.plaintiff) as plaintiff,public._rp_pname(c.lawyer) as lawyer,public._rp_pname(c.prosecutor) as prosecutor,
      public._rp_pname(c.judge) as judge,public._rp_pname(c.officer) as officer,c.summoned_at is not null as summoned,c.evidence,
      (select coalesce(json_agg(public._rp_pname(w)),'[]'::json) from unnest(c.witnesses) w) as witnesses,
      (select coalesce(json_agg(q.e order by q.n),'[]'::json) from (select t2.e,t2.n from jsonb_array_elements(c.proceedings) with ordinality t2(e,n) order by t2.n desc limit 25) q) as proceedings_recent,
      case when c.defendant=me then 'Defendant' when c.plaintiff=me then 'Plaintiff' when c.judge=me then 'Judge' when c.lawyer=me then 'Defence lawyer' when c.prosecutor=me then 'Prosecutor'
        when c.officer=me then 'Arresting officer' when me=any(c.witnesses) then 'Witness' else 'Court officer' end as my_role
    from public.rp_cases c
    where wide or c.defendant=me or c.plaintiff=me or c.lawyer=me or c.judge=me or c.prosecutor=me or c.officer=me or me=any(c.witnesses)
    order by c.created_at desc limit 60) t),'[]'::json));
end $$;

create or replace function public._court_log(_id uuid,_who uuid,_act text,_text text) returns void language sql security definer set search_path='' as $$
  update public.rp_cases set proceedings=(case when jsonb_array_length(proceedings)>=150 then proceedings-0 else proceedings end)||jsonb_build_array(jsonb_build_object('at',now(),'by',public._rp_pname(_who),'act',_act,'text',left(coalesce(_text,''),300))) where id=_id $$;

create or replace function public.court_request_hearing(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if me not in (c.defendant,coalesce(c.plaintiff,c.defendant),coalesce(c.lawyer,c.defendant),coalesce(c.prosecutor,c.defendant)) then raise exception 'Only a party to the case can request a hearing.'; end if;
  if c.court_state not in ('filed','adjourned') then raise exception 'A hearing is already requested or under way.'; end if;
  update public.rp_cases set court_state='hearing_requested' where id=_id;
  perform public._court_log(_id,me,'request','Requested a hearing date.');
  return json_build_object('ok',true);
end $$;

-- registrar / clerk / judge sets the date and room and issues the summons
create or replace function public.court_schedule(_id uuid,_mins int,_room text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record; room text;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  if not ((a->>'registrar')::boolean or (a->>'staff')::boolean or (a->>'judge')::boolean) then raise exception 'Only court officials can schedule hearings.'; end if;
  if coalesce(_mins,0)<1 or _mins>1440 then raise exception 'Choose a time between 1 and 1440 minutes from now.'; end if;
  room:=coalesce(nullif(trim(_room),''),'High Courtroom 1');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if c.court_state in ('judged','in_session') then raise exception 'This case cannot be rescheduled now.'; end if;
  update public.rp_cases set hearing_at=now()+make_interval(mins=>_mins),court_room=room,court_state='scheduled',status='hearing',summoned_at=now() where id=_id;
  perform public._court_log(_id,me,'summons','Summons issued: hearing in '||room||' in '||_mins||' min.');
  perform public._rp_points(me,1);
  return json_build_object('ok',true);
end $$;

-- take a seat in a case: prosecutors, public defenders and judges
create or replace function public.court_take(_id uuid,_as text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if c.court_state='judged' then raise exception 'This case is closed.'; end if;
  if _as='prosecutor' then
    if not (a->>'prosecutor')::boolean then raise exception 'Only prosecutors can take the prosecution.'; end if;
    if c.category in ('civil','property','contract','government') then raise exception 'Civil disputes have no prosecutor.'; end if;
    if c.prosecutor is not null and c.prosecutor<>me then raise exception 'A prosecutor is already assigned.'; end if;
    if c.defendant=me then raise exception 'You cannot prosecute your own case.'; end if;
    update public.rp_cases set prosecutor=me where id=_id;
  elsif _as='defender' then
    if not (a->>'defender')::boolean then raise exception 'Only public defenders can take a case as public defender.'; end if;
    if c.lawyer is not null and c.lawyer<>me then raise exception 'The defendant already has a lawyer.'; end if;
    if c.defendant=me then raise exception 'You cannot defend yourself as public defender.'; end if;
    update public.rp_cases set lawyer=me where id=_id;
  elsif _as='judge' then
    if not (a->>'judge')::boolean then raise exception 'Only judges can preside.'; end if;
    if me in (c.defendant,coalesce(c.plaintiff,c.defendant)) then raise exception 'A judge cannot preside over their own case.'; end if;
    if c.judge is not null and c.judge<>me then raise exception 'Another judge is assigned.'; end if;
    update public.rp_cases set judge=me where id=_id;
  else raise exception 'Unknown seat.'; end if;
  perform public._court_log(_id,me,'assign','Took the seat of '||_as||'.');
  return json_build_object('ok',true);
end $$;

create or replace function public.court_add_witness(_id uuid,_name text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record; w uuid;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if not ((a->>'judge')::boolean or (a->>'registrar')::boolean or me in (coalesce(c.lawyer,c.defendant),coalesce(c.prosecutor,c.defendant),coalesce(c.plaintiff,c.defendant))) then raise exception 'You cannot call witnesses in this case.'; end if;
  select id into w from public.players where lower(username)=lower(trim(_name)) or lower(display_name)=lower(trim(_name)) limit 1;
  if w is null then raise exception 'No player with that name.'; end if;
  if w=c.defendant or w=c.plaintiff then raise exception 'A party to the case is not called as a witness.'; end if;
  if w=any(c.witnesses) then raise exception 'That witness is already listed.'; end if;
  if coalesce(array_length(c.witnesses,1),0)>=8 then raise exception 'At most 8 witnesses per case.'; end if;
  update public.rp_cases set witnesses=witnesses||w where id=_id;
  perform public._court_log(_id,me,'witness','Called '||public._rp_pname(w)||' as a witness.');
  return json_build_object('ok',true);
end $$;

create or replace function public.court_evidence(_id uuid,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if c.court_state='judged' then raise exception 'This case is closed.'; end if;
  if not ((a->>'judge')::boolean or me in (c.defendant,coalesce(c.plaintiff,c.defendant),coalesce(c.lawyer,c.defendant),coalesce(c.prosecutor,c.defendant),coalesce(c.officer,c.defendant))) then raise exception 'You are not a party to this case.'; end if;
  if length(trim(coalesce(_text,'')))<3 then raise exception 'Describe the evidence.'; end if;
  if jsonb_array_length(c.evidence)>=20 then raise exception 'The evidence record is full.'; end if;
  update public.rp_cases set evidence=evidence||jsonb_build_array(jsonb_build_object('by',public._rp_pname(me),'at',now(),'text',left(trim(_text),300))) where id=_id;
  perform public._court_log(_id,me,'evidence','Submitted evidence: '||left(trim(_text),120));
  return json_build_object('ok',true);
end $$;

-- hearing actions. Judge: open, call, request_evidence, question, adjourn, close. Counsel/parties: introduce, represent, argue, object, cross, respond. Witness: testify, answer.
create or replace function public.court_proceed(_id uuid,_act text,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record; isj boolean; iscounsel boolean; isparty boolean; isw boolean;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  isj:=(a->>'judge')::boolean and (c.judge is null or c.judge=me) and me not in (c.defendant,coalesce(c.plaintiff,c.defendant));
  iscounsel:=me in (coalesce(c.lawyer,c.defendant),coalesce(c.prosecutor,c.defendant)) and me<>c.defendant;
  isparty:=me in (c.defendant,coalesce(c.plaintiff,c.defendant)); isw:=me=any(c.witnesses);
  if c.court_state='judged' then raise exception 'This case is closed.'; end if;
  if _act in ('open','call','request_evidence','question','adjourn','close') then
    if not isj then raise exception 'Only the presiding judge can do that.'; end if;
    if _act='open' then
      if c.court_state not in ('scheduled','adjourned','hearing_requested','filed') then raise exception 'Court is already sitting or the hearing is closed.'; end if;
      update public.rp_cases set court_state='in_session',judge=coalesce(judge,me),status='hearing',court_room=coalesce(court_room,'High Courtroom 1') where id=_id;
      perform public._court_log(_id,me,'open','The court is now in session. Case '||c.case_no||' called.');
    else
      if c.court_state<>'in_session' then raise exception 'Court is not in session.'; end if;
      if _act='adjourn' then update public.rp_cases set court_state='adjourned' where id=_id;
      elsif _act='close' then update public.rp_cases set court_state='closed_hearing' where id=_id; end if;
      perform public._court_log(_id,me,_act,coalesce(nullif(trim(_text),''),initcap(replace(_act,'_',' '))||'.'));
    end if;
  elsif _act in ('introduce','represent','argue','object','cross','respond') then
    if c.court_state<>'in_session' then raise exception 'Court is not in session.'; end if;
    if _act in ('introduce','represent','argue','object','cross') and not iscounsel and not (isparty and c.lawyer is null and _act in ('introduce','argue','object')) then raise exception 'Only counsel (or a self-represented party) can do that.'; end if;
    if _act='respond' and not isparty then raise exception 'Only the parties respond to allegations.'; end if;
    if length(trim(coalesce(_text,'')))<2 then raise exception 'Say something for the record.'; end if;
    perform public._court_log(_id,me,_act,_text);
  elsif _act in ('testify','answer') then
    if c.court_state<>'in_session' then raise exception 'Court is not in session.'; end if;
    if not isw then raise exception 'You are not a listed witness.'; end if;
    if length(trim(coalesce(_text,'')))<2 then raise exception 'Say something for the record.'; end if;
    perform public._court_log(_id,me,_act,_text);
  else raise exception 'Unknown action.'; end if;
  return json_build_object('ok',true);
end $$;

-- judgment: criminal categories convict/dismiss (fine + jail through the existing verdict engine); civil categories rule for plaintiff (with damages) or defendant
create or replace function public.court_judgment(_id uuid,_verdict text,_fine bigint,_jail int,_damages bigint,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); c record; civil boolean; dmg bigint:=0; bal bigint;
begin
  perform public._rp_need_at(me,'michael-high-court','High Court');
  if not (a->>'judge')::boolean then raise exception 'Only judges can deliver judgments.'; end if;
  select * into c from public.rp_cases where id=_id for update;
  if not found then raise exception 'Case not found.'; end if;
  if c.court_state not in ('in_session','closed_hearing') then raise exception 'Open the hearing before judgment.'; end if;
  if me in (c.defendant,coalesce(c.plaintiff,c.defendant)) then raise exception 'A judge cannot rule on their own case.'; end if;
  if c.judge is not null and c.judge<>me then raise exception 'Another judge is presiding.'; end if;
  civil:=c.category in ('civil','property','contract','government');
  if civil then
    if _verdict not in ('plaintiff','defendant') then raise exception 'Rule for the plaintiff or the defendant.'; end if;
    if _verdict='plaintiff' then
      dmg:=greatest(0,least(coalesce(_damages,0),2000000));
      if dmg>0 then select balance into bal from public.players where id=c.defendant for update; dmg:=least(dmg,greatest(bal,0));
        update public.players set balance=balance-dmg where id=c.defendant; perform public._rp_credit(c.plaintiff,dmg); end if;
      update public.rp_cases set status='convicted',fine=dmg,jail_minutes=0,verdict='Judgment for the plaintiff: damages ₦'||dmg,judge=me,ruled_at=now() where id=_id;
    else
      update public.rp_cases set status='dismissed',verdict='Judgment for the defendant',judge=me,ruled_at=now() where id=_id;
    end if;
  else
    if _verdict not in ('convict','dismiss') then raise exception 'Verdict must be convict or dismiss.'; end if;
    perform public._rp_apply_verdict(_id,_verdict,greatest(0,least(coalesce(_fine,0),5000000)),greatest(0,least(coalesce(_jail,0),60)),me);
  end if;
  update public.rp_cases set court_state='judged',judgment=left(coalesce(nullif(trim(_text),''),'Judgment delivered.'),400) where id=_id;
  perform public._court_log(_id,me,'judgment',coalesce(nullif(trim(_text),''),'Judgment delivered.'));
  perform public._rp_points(me,5); perform public._rp_credit(me,4000);
  return json_build_object('ok',true);
end $$;

-- ---------------------------------------------------------------- warrants (judges issue; police, bailiffs and security serve)
create or replace function public.court_warrant_issue(_name text,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); t uuid;
begin
  if not (a->>'judge')::boolean then raise exception 'Only judges can issue warrants.'; end if;
  select id into t from public.players where lower(username)=lower(trim(_name)) or lower(display_name)=lower(trim(_name)) limit 1;
  if t is null then raise exception 'No player with that name.'; end if;
  if t=me then raise exception 'You cannot issue a warrant against yourself.'; end if;
  if length(trim(coalesce(_reason,'')))<4 then raise exception 'State the reason for the warrant.'; end if;
  insert into public.court_warrants(target,issued_by,reason) values(t,me,left(trim(_reason),200));
  perform public._rp_wanted(t,2);
  return json_build_object('ok',true);
end $$;
create or replace function public.court_warrants() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access();
begin
  if not ((a->>'judge')::boolean or (a->>'staff')::boolean or (a->>'police')::boolean or (a->>'prosecutor')::boolean) then raise exception 'Warrants are visible to judges, prosecutors, police and court officers.'; end if;
  return coalesce((select json_agg(json_build_object('id',w.id,'target',public._rp_pname(w.target),'reason',w.reason,'status',w.status,'issued_by',public._rp_pname(w.issued_by),'at',w.created_at) order by w.created_at desc)
    from (select * from public.court_warrants order by created_at desc limit 30) w),'[]'::json);
end $$;
create or replace function public.court_warrant_serve(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); a json:=public.court_access(); w record; sec boolean;
begin
  sec:=(a->>'police')::boolean or ((a->>'staff')::boolean and (a->>'rank')::int>=1);
  if not sec then raise exception 'Only police, bailiffs and court security can serve warrants.'; end if;
  select * into w from public.court_warrants where id=_id and status='active' for update;
  if not found then raise exception 'That warrant is not active.'; end if;
  if w.target=me then raise exception 'You cannot serve a warrant on yourself.'; end if;
  update public.court_warrants set status='served',served_by=me,served_at=now() where id=_id;
  insert into public.rp_cases(defendant,officer,kind,title,description,category,status,court_state,fine,jail_minutes) values(w.target,me,'arrest','Arrested on court warrant','Warrant: '||w.reason,'criminal','open','filed',0,10);
  update public.players set jail_until=greatest(coalesce(jail_until,now()),now())+interval '10 minutes' where id=w.target;
  perform public._rp_points(me,3);
  return json_build_object('ok',true);
end $$;

-- ---------------------------------------------------------------- location + court jobs on the existing "Things to do" system
update public.locations set map_x=106.4, map_y=17.1, description='High Court of Justice: three-storey court building in its own walled compound east of the Stadium.', updated_at=now() where slug='michael-high-court' and city_id='michael_city';
insert into public.venue_services (slug,sid,name,icon,descr,cost,reward_min,reward_max,cooldown_s,hunger,energy,health,fun,social,hygiene,skill,skill_xp,min_level,game,sort) values
('michael-high-court','observe','Sit in the public gallery','👀','Watch a hearing from the public gallery and learn how the law works.',0,0,0,900,-2,-5,0,3,2,0,'study',4,0,false,1),
('michael-high-court','clerk_shift','Court clerk shift','🗂️','Sort files and prepare cause lists for the registry.',0,5000,8500,480,-5,-16,0,0,3,0,'service',5,0,true,2),
('michael-high-court','bailiff_shift','Bailiff duty','🛡️','Keep order in the courtroom and escort parties.',0,6000,9500,480,-5,-18,0,0,3,0,'service',5,1,true,3),
('michael-high-court','security_shift','Court security patrol','🔦','Man the screening point and patrol the compound.',0,5500,9000,480,-5,-16,0,0,2,0,'service',5,0,true,4),
('michael-high-court','legal_research','Legal research','📚','Research precedents in the court library.',0,0,0,600,-3,-12,0,0,0,0,'study',8,0,true,5)
on conflict (slug,sid) do update set name=excluded.name,descr=excluded.descr,cost=excluded.cost,reward_min=excluded.reward_min,reward_max=excluded.reward_max,cooldown_s=excluded.cooldown_s,hunger=excluded.hunger,energy=excluded.energy,social=excluded.social,skill=excluded.skill,skill_xp=excluded.skill_xp,min_level=excluded.min_level,game=excluded.game,sort=excluded.sort;
