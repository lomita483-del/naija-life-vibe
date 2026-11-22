-- Government administration, part C: meetings, documents, events, emergencies, investigations, performance, dashboard, petitions
-- petitions: reference numbers, history, all ministries
alter table public.gov_petitions add column if not exists ref text, add column if not exists history jsonb not null default '[]'::jsonb;
update public.gov_petitions set ref=public._gov_ref('PET') where ref is null;
create unique index if not exists gov_petitions_ref on public.gov_petitions(ref);
create or replace function public._gov_pet_ins() returns trigger language plpgsql security definer set search_path='' as $$
begin new.ref:=coalesce(new.ref,public._gov_ref('PET')); new.history:=jsonb_build_array(jsonb_build_object('at',now(),'status','submitted','note','Petition received')); return new; end $$;
drop trigger if exists trg_gov_pet_ins on public.gov_petitions; create trigger trg_gov_pet_ins before insert on public.gov_petitions for each row execute function public._gov_pet_ins();
create or replace function public._gov_pet_upd() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.status is distinct from old.status or new.reply is distinct from old.reply then
    new.history:=old.history||jsonb_build_array(jsonb_build_object('at',now(),'status',new.status,'by',public._rp_pname(new.handled_by),'note',left(coalesce(new.reply,''),200)));
    perform public._gov_note(new.player_id,'Petition '||new.ref||' '||new.status,left(coalesce(new.reply,'Your petition status changed.'),200));
  end if; return new;
end $$;
drop trigger if exists trg_gov_pet_upd on public.gov_petitions; create trigger trg_gov_pet_upd before update on public.gov_petitions for each row execute function public._gov_pet_upd();
create or replace function public._can_handle_dept(_pid uuid,_dept text) returns boolean language sql stable security definer set search_path='' as $$
  select public._is_admin_pid(_pid) or public._office(_pid,'president') or public._office(_pid,'vice_president') or public._office(_pid,public._dept_office(_dept)) or public._gov_min(_pid,_dept) or public._gov_staff(_pid) $$;
create or replace function public.gov_petition_submit(_dept text,_title text,_body text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r public.gov_petitions;
begin
  if _dept not in ('public_service','finance','internal','works','education','health','complaints','records','housing','transport','commerce','environment','youth','tourism','agriculture','labour','justice') then raise exception 'Unknown department.'; end if;
  if length(trim(coalesce(_title,'')))<3 or length(trim(coalesce(_body,'')))<5 then raise exception 'Write a title and a short message.'; end if;
  perform public._rp_cd(me,'petition',45);
  insert into public.gov_petitions(player_id,dept,title,body) values(me,_dept,left(trim(_title),80),left(trim(_body),500)) returning * into r;
  return json_build_object('id',r.id,'ref',r.ref);
end $$;
create or replace function public.gov_petitions_list(_dept text default null) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (
    select p.id,p.ref,p.dept,p.title,p.body,p.status,p.reply,p.history,p.created_at,public._rp_pname(p.player_id) as who,(p.player_id=me) as mine
    from public.gov_petitions p where (p.player_id=me or (_dept is not null and p.dept=_dept and public._can_handle_dept(me,p.dept))) order by p.created_at desc limit 25) x),'[]'::json);
end $$;

-- player lookup for officials (appointments, invitations, investigations)
create or replace function public.gov_player_lookup(_q text) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._gov_official(me) or public._is_admin_pid(me) or exists(select 1 from public.gov_employees where player_id=me and status='active') or public._gov_investigator(me)) then return '[]'::json; end if;
  if length(trim(coalesce(_q,'')))<2 then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id',id,'name',coalesce(display_name,username),'username',username)) from (select id,display_name,username from public.players where username ilike trim(_q)||'%' or display_name ilike trim(_q)||'%' order by username limit 6) q),'[]'::json);
end $$;

-- ===== cabinet meetings =====
create table if not exists public.gov_meetings(id uuid primary key default gen_random_uuid(),ref text unique not null,title text not null,kind text not null default 'cabinet',starts_at timestamptz not null,status text not null default 'scheduled' check(status in ('scheduled','live','ended','cancelled')),host uuid references public.players(id) on delete set null,agenda jsonb not null default '[]',minutes text not null default '',invited uuid[] not null default '{}',created_at timestamptz not null default now(),ended_at timestamptz);
create table if not exists public.gov_meeting_att(meeting uuid not null references public.gov_meetings(id) on delete cascade,player_id uuid not null references public.players(id) on delete cascade,seat int not null,joined_at timestamptz not null default now(),primary key(meeting,player_id),unique(meeting,seat));
create table if not exists public.gov_motions(id uuid primary key default gen_random_uuid(),meeting uuid not null references public.gov_meetings(id) on delete cascade,text text not null,proposed_by uuid,status text not null default 'open' check(status in ('open','passed','failed')),created_at timestamptz not null default now(),closed_at timestamptz);
create table if not exists public.gov_motion_votes(motion uuid not null references public.gov_motions(id) on delete cascade,player_id uuid not null references public.players(id) on delete cascade,yes boolean not null,primary key(motion,player_id));

create or replace function public.gov_meeting_create(_title text,_kind text,_mins int,_agenda text,_invitees uuid[]) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); inv uuid[]:=coalesce(_invitees,'{}'); mid uuid; rf text; o record; p uuid;
begin
  if not public._gov_ok(me,public._gov_exec(me) or public._office(me,'chief_of_staff'),'meeting create') then return public._gov_deny(me,'meeting create','Only the Governor, the acting Deputy or the Chief of Staff can schedule meetings.'); end if;
  if _kind not in ('cabinet','executive','ministry','emergency','security') or length(trim(coalesce(_title,'')))<4 then return public._gov_deny(me,'meeting create','Choose a meeting type and give it a title.'); end if;
  if _kind in ('cabinet','emergency') then
    for o in select distinct h.player_id from public.gov_holders h join public.gov_offices x on x.code=h.office where (h.until is null or h.until>now()) and x.rank>=7 loop if not o.player_id=any(inv) then inv:=inv||o.player_id; end if; end loop;
  end if;
  if not me=any(inv) then inv:=inv||me; end if;
  rf:=public._gov_ref('MTG');
  insert into public.gov_meetings(ref,title,kind,starts_at,host,agenda,invited) values(rf,left(trim(_title),80),_kind,now()+make_interval(mins=>greatest(0,least(coalesce(_mins,5),10080))),me,
    coalesce((select jsonb_agg(left(trim(l),120)) from unnest(string_to_array(coalesce(_agenda,''),E'\n')) l where length(trim(l))>0),'[]'::jsonb),inv) returning id into mid;
  foreach p in array inv loop if p<>me then perform public._gov_note(p,'Meeting invitation',left(_title,60)||' ('||_kind||') — see the Government app.'); end if; end loop;
  perform public._gov_audit(me,'MEETING CREATE',rf,jsonb_build_object('kind',_kind,'invited',cardinality(inv)));
  return json_build_object('ok',true,'id',mid,'ref',rf);
end $$;
create or replace function public.gov_meeting_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x order by x.starts_at desc) from (
    select m.id,m.ref,m.title,m.kind,m.starts_at,m.status,public._rp_pname(m.host) host,(m.host=me) is_host,m.agenda,m.minutes,me=any(m.invited) invited,
      (select coalesce(json_agg(json_build_object('player',public._rp_pname(a.player_id),'seat',a.seat,'me',a.player_id=me) order by a.seat),'[]'::json) from public.gov_meeting_att a where a.meeting=m.id) seated,
      (select coalesce(json_agg(json_build_object('id',t.id,'text',t.text,'status',t.status,'by',public._rp_pname(t.proposed_by),
         'yes',(select count(*) from public.gov_motion_votes v where v.motion=t.id and v.yes),'no',(select count(*) from public.gov_motion_votes v where v.motion=t.id and not v.yes),
         'voted',exists(select 1 from public.gov_motion_votes v where v.motion=t.id and v.player_id=me)) order by t.created_at),'[]'::json) from public.gov_motions t where t.meeting=m.id) motions
    from public.gov_meetings m where m.created_at>now()-interval '3 days' and (me=any(m.invited) or m.host=me or public._is_admin_pid(me)) order by m.starts_at desc limit 8) x),'[]'::json);
end $$;
create or replace function public.gov_meeting_start(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); m record;
begin
  select * into m from public.gov_meetings where id=_id for update;
  if not found or m.status<>'scheduled' then return public._gov_deny(me,'meeting start','That meeting cannot be started.'); end if;
  if not public._gov_ok(me,m.host=me or public._gov_exec(me),'meeting start') then return public._gov_deny(me,'meeting start','Only the host can start the meeting.'); end if;
  update public.gov_meetings set status='live' where id=_id;
  perform public._gov_audit(me,'MEETING START',m.ref,'{}');
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_meeting_join(_id uuid,_seat int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); m record;
begin
  select * into m from public.gov_meetings where id=_id;
  if not found or m.status<>'live' then raise exception 'That meeting is not in session.'; end if;
  if not (me=any(m.invited) or m.host=me or public._is_admin_pid(me)) then return public._gov_deny(me,'meeting join','You are not invited to this meeting.'); end if;
  perform public._rp_need_at(me,'michael-government','Government House');
  if _seat<0 or _seat>14 then raise exception 'Pick a seat from 0 to 14.'; end if;
  if _seat=0 and not (m.host=me or public._gov_exec(me)) then raise exception 'Only the host takes the head of the table.'; end if;
  delete from public.gov_meeting_att where meeting=_id and player_id=me;
  begin insert into public.gov_meeting_att(meeting,player_id,seat) values(_id,me,_seat); exception when unique_violation then raise exception 'That seat is taken.'; end;
  return json_build_object('ok',true,'seat',_seat);
end $$;
create or replace function public.gov_meeting_motion(_id uuid,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); mid uuid;
begin
  if not exists(select 1 from public.gov_meetings where id=_id and status='live') or not exists(select 1 from public.gov_meeting_att where meeting=_id and player_id=me) then return public._gov_deny(me,'motion','Take a seat in a live meeting first.'); end if;
  if length(trim(coalesce(_text,'')))<5 then raise exception 'State the motion.'; end if;
  if (select count(*) from public.gov_motions where meeting=_id)>=12 then raise exception 'Too many motions in this meeting.'; end if;
  insert into public.gov_motions(meeting,text,proposed_by) values(_id,left(trim(_text),200),me) returning id into mid;
  return json_build_object('ok',true,'id',mid);
end $$;
create or replace function public.gov_meeting_vote(_motion uuid,_yes boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t record;
begin
  select t0.* into t from public.gov_motions t0 where t0.id=_motion and t0.status='open';
  if not found then return public._gov_deny(me,'motion vote','That motion is closed.'); end if;
  if not exists(select 1 from public.gov_meeting_att a join public.gov_meetings m on m.id=a.meeting where a.meeting=t.meeting and a.player_id=me and m.status='live') then return public._gov_deny(me,'motion vote','Only seated attendees vote.'); end if;
  begin insert into public.gov_motion_votes(motion,player_id,yes) values(_motion,me,_yes); exception when unique_violation then return public._gov_deny(me,'motion vote','You already voted on this motion.'); end;
  return json_build_object('ok',true);
end $$;
create or replace function public._gov_motion_close(_t uuid,_by uuid) returns void language plpgsql security definer set search_path='' as $$
declare t record; m record; y int; n int; ok boolean;
begin
  select * into t from public.gov_motions where id=_t and status='open' for update; if not found then return; end if;
  select * into m from public.gov_meetings where id=t.meeting;
  select count(*) filter(where yes),count(*) filter(where not yes) into y,n from public.gov_motion_votes where motion=_t; ok:=y>n;
  update public.gov_motions set status=case when ok then 'passed' else 'failed' end,closed_at=now() where id=_t;
  if ok then perform public._gov_doc('meeting_resolution','Resolution ('||m.ref||')',t.text||' — passed '||y||' to '||n,null,_by,true); perform public._announce(_by,'Cabinet resolution',left(t.text,200)||' (passed '||y||'-'||n||')'); end if;
end $$;
create or replace function public.gov_motion_close(_motion uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); t record; m record;
begin
  select * into t from public.gov_motions where id=_motion; select * into m from public.gov_meetings where id=t.meeting;
  if m.id is null or not public._gov_ok(me,m.host=me or public._gov_exec(me),'motion close') then return public._gov_deny(me,'motion close','Only the host closes motions.'); end if;
  perform public._gov_motion_close(_motion,me); perform public._gov_audit(me,'MOTION CLOSE',m.ref,jsonb_build_object('motion',_motion));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_meeting_minutes(_id uuid,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); m record;
begin
  select * into m from public.gov_meetings where id=_id for update;
  if not found or not public._gov_ok(me,m.host=me or public._office(me,'sec_gov'),'minutes') then return public._gov_deny(me,'minutes','Only the host or the Secretary to the Government records minutes.'); end if;
  update public.gov_meetings set minutes=left(minutes||case when minutes='' then '' else E'\n' end||to_char(now(),'HH24:MI')||' '||left(trim(coalesce(_text,'')),240),1800) where id=_id;
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_meeting_end(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); m record; t record; n int;
begin
  select * into m from public.gov_meetings where id=_id for update;
  if not found or m.status<>'live' then return public._gov_deny(me,'meeting end','That meeting is not live.'); end if;
  if not public._gov_ok(me,m.host=me or public._gov_exec(me),'meeting end') then return public._gov_deny(me,'meeting end','Only the host ends the meeting.'); end if;
  for t in select id from public.gov_motions where meeting=_id and status='open' loop perform public._gov_motion_close(t.id,me); end loop;
  select count(*) into n from public.gov_meeting_att where meeting=_id;
  update public.gov_meetings set status='ended',ended_at=now() where id=_id;
  perform public._gov_doc('meeting_minutes','Minutes: '||m.title,'Attendance '||n||'. '||m.minutes,null,me,false);
  perform public._gov_audit(me,'MEETING END',m.ref,jsonb_build_object('attendance',n));
  return json_build_object('ok',true,'attendance',n);
end $$;

-- ===== documents =====
create or replace function public.gov_document_issue(_kind text,_title text,_body text,_to uuid,_public boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); ok boolean; rf text;
begin
  ok:=public._gov_exec(me) or (public._office(me,'sec_gov') and _kind in ('directive','memo','correspondence')) or (public._office(me,'chief_of_staff') and _kind in ('memo','correspondence'))
    or (public._gov_official(me) and _kind in ('correspondence','permit') and exists(select 1 from public.gov_ministries m where public._office(me,m.office_code)));
  if not public._gov_ok(me,ok,'document '||_kind) then return public._gov_deny(me,'document '||_kind,'You are not authorised to issue that kind of document.'); end if;
  if _kind not in ('directive','memo','correspondence','permit','policy') or length(trim(coalesce(_title,'')))<4 or length(trim(coalesce(_body,'')))<10 then return public._gov_deny(me,'document','Choose a type, a title and a body (10+ characters).'); end if;
  rf:=public._gov_doc(_kind,_title,_body,_to,me,coalesce(_public,false) and _kind in ('directive','policy'));
  if _to is not null then perform public._gov_note(_to,'Official document',left(_title,60)||' ('||rf||')'); end if;
  perform public._gov_audit(me,'DOCUMENT '||_kind,rf,'{}');
  return json_build_object('ok',true,'ref',rf);
end $$;
create or replace function public.gov_documents_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); wide boolean:=public._gov_exec(me) or public._office(me,'sec_gov') or public._gov_audit_reader(me);
begin
  return coalesce((select json_agg(x order by x.at desc) from (select d.ref,d.kind,d.title,d.body,d.at,public._rp_pname(d.issued_by) issuer,public._rp_pname(d.recipient) recipient,d.is_public,
     (d.signature=md5(d.ref||':'||coalesce(d.issued_by::text,'')||':'||d.body)) verified from public.gov_documents d
     where d.is_public or d.issued_by=me or d.recipient=me or (wide and d.kind<>'dismissal_notice') order by d.at desc limit 40) x),'[]'::json);
end $$;

-- ===== events, press =====
create table if not exists public.gov_events(id uuid primary key default gen_random_uuid(),ref text unique not null,kind text not null,title text not null,at timestamptz not null,status text not null default 'scheduled' check(status in ('scheduled','live','ended')),host uuid references public.players(id) on delete set null,note text);
create table if not exists public.gov_event_att(event uuid not null references public.gov_events(id) on delete cascade,player_id uuid not null references public.players(id) on delete cascade,at timestamptz not null default now(),primary key(event,player_id));
create or replace function public.gov_event_schedule(_kind text,_title text,_mins int,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rf text:=public._gov_ref('EVT'); eid uuid;
begin
  if not public._gov_ok(me,public._gov_exec(me) or public._office(me,'press_secretary') or public._gov_staff(me),'event schedule') then return public._gov_deny(me,'event schedule','Only the Governor, the Press Secretary or the Secretary/Chief of Staff can schedule events.'); end if;
  if _kind not in ('inauguration','swearing_in','budget_presentation','award','independence','banquet','vip_reception','diplomatic','town_hall','accountability','commissioning','press_conference') or length(trim(coalesce(_title,'')))<4 then return public._gov_deny(me,'event schedule','Choose an event type and a title.'); end if;
  insert into public.gov_events(ref,kind,title,at,host,note) values(rf,_kind,left(trim(_title),80),now()+make_interval(mins=>greatest(0,least(coalesce(_mins,10),10080))),me,left(_note,200)) returning id into eid;
  perform public._announce(me,'Government event: '||left(_title,60),'A '||replace(_kind,'_',' ')||' is scheduled at Government House. Citizens are welcome at public events.');
  perform public._gov_audit(me,'EVENT SCHEDULE',rf,jsonb_build_object('kind',_kind));
  return json_build_object('ok',true,'id',eid);
end $$;
create or replace function public.gov_event_set(_id uuid,_status text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record;
begin
  select * into e from public.gov_events where id=_id for update;
  if not found or _status not in ('live','ended') then return public._gov_deny(me,'event','Unknown event.'); end if;
  if not public._gov_ok(me,e.host=me or public._gov_exec(me) or public._office(me,'press_secretary'),'event set') then return public._gov_deny(me,'event','Only the host runs the event.'); end if;
  update public.gov_events set status=_status where id=_id; perform public._gov_audit(me,'EVENT '||upper(_status),e.ref,'{}');
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_event_attend(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._rp_need_at(me,'michael-government','Government House');
  if not exists(select 1 from public.gov_events where id=_id and status='live') then raise exception 'That event is not under way.'; end if;
  insert into public.gov_event_att(event,player_id) values(_id,me) on conflict do nothing;
  return json_build_object('ok',true,'attendees',(select count(*) from public.gov_event_att where event=_id));
end $$;
create or replace function public.gov_events_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x order by x.at desc) from (select e.id,e.ref,e.kind,e.title,e.at,e.status,e.note,public._rp_pname(e.host) host,(e.host=me) is_host,(select count(*) from public.gov_event_att a where a.event=e.id) attendees,exists(select 1 from public.gov_event_att a where a.event=e.id and a.player_id=me) attending from public.gov_events e where e.at>now()-interval '2 days' order by e.at desc limit 10) x),'[]'::json);
end $$;
create or replace function public.gov_press_statement(_title text,_body text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rf text;
begin
  if not public._gov_ok(me,public._gov_exec(me) or public._office(me,'press_secretary'),'press statement') then return public._gov_deny(me,'press statement','Only the Governor or the Chief Press Secretary can publish statements.'); end if;
  if length(trim(coalesce(_title,'')))<4 or length(trim(coalesce(_body,'')))<10 then return public._gov_deny(me,'press statement','Write a title and a statement (10+ characters).'); end if;
  perform public._rp_cd(me,'press_statement',30);
  rf:=public._gov_doc('statement',_title,_body,null,me,true); perform public._announce(me,_title,_body); perform public._gov_audit(me,'PRESS STATEMENT',rf,'{}');
  return json_build_object('ok',true,'ref',rf);
end $$;

-- ===== emergencies =====
create table if not exists public.gov_emergencies(id uuid primary key default gen_random_uuid(),ref text unique not null,kind text not null,severity int not null check(severity between 1 and 3),title text not null,description text not null default '',status text not null default 'active' check(status in ('active','closed')),declared_by uuid,fund bigint not null default 0,actions jsonb not null default '[]',created_at timestamptz not null default now(),closed_at timestamptz);
create or replace function public._gov_em_auth(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public._gov_exec(_pid) or public._office(_pid,'minister_police') or public._office(_pid,'minister_health') or public._office(_pid,'commissioner_works') or public._office(_pid,'commissioner_environment') or public._office(_pid,'commissioner_transport') $$;
create or replace function public.gov_emergency_declare(_kind text,_sev int,_title text,_desc text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rf text:=public._gov_ref('EMG'); eid uuid;
begin
  if not public._gov_ok(me,public._gov_em_auth(me),'emergency declare') then return public._gov_deny(me,'emergency declare','Only the Governor and the relevant Commissioners can declare an emergency.'); end if;
  if _kind not in ('fire','road_accident','flood','infrastructure_failure','security_incident','public_health') or _sev not between 1 and 3 or length(trim(coalesce(_title,'')))<4 then return public._gov_deny(me,'emergency declare','Choose an emergency type, severity 1-3 and a title.'); end if;
  insert into public.gov_emergencies(ref,kind,severity,title,description,declared_by) values(rf,_kind,_sev,left(trim(_title),80),left(coalesce(_desc,''),300),me) returning id into eid;
  perform public._announce(me,'EMERGENCY: '||left(_title,60),left(coalesce(_desc,'An emergency has been declared. Follow official instructions.'),200));
  insert into public.rp_notify(player_id,title,body) select player_id,'Emergency declared',left(_title,100) from public.rp_roles where role in ('police','medical');
  perform public._gov_audit(me,'EMERGENCY DECLARE',rf,jsonb_build_object('kind',_kind,'sev',_sev));
  return json_build_object('ok',true,'id',eid,'ref',rf);
end $$;
create or replace function public.gov_emergency_action(_id uuid,_agency text,_directive text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record; roles text[];
begin
  select * into e from public.gov_emergencies where id=_id for update;
  if not found or e.status<>'active' then return public._gov_deny(me,'emergency action','That emergency is not active.'); end if;
  if not public._gov_ok(me,public._gov_em_auth(me),'emergency action') then return public._gov_deny(me,'emergency action','Only authorised officials can issue emergency directives.'); end if;
  if _agency not in ('police','fire','hospitals','transport','environment','works') or length(trim(coalesce(_directive,'')))<5 then return public._gov_deny(me,'emergency action','Choose an agency and write the directive.'); end if;
  update public.gov_emergencies set actions=actions||jsonb_build_array(jsonb_build_object('at',now(),'agency',_agency,'directive',left(trim(_directive),200),'by',public._rp_pname(me))) where id=_id;
  roles:=case _agency when 'police' then array['police'] when 'hospitals' then array['medical'] else array[]::text[] end;
  insert into public.rp_notify(player_id,title,body) select player_id,'Emergency directive: '||e.title,left(_directive,200) from public.rp_roles where role=any(roles);
  perform public._gov_audit(me,'EMERGENCY DIRECTIVE',e.ref,jsonb_build_object('agency',_agency));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_emergency_fund(_id uuid,_amt bigint) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record; tx text;
begin
  select * into e from public.gov_emergencies where id=_id for update;
  if not found or e.status<>'active' then return public._gov_deny(me,'emergency fund','That emergency is not active.'); end if;
  if not public._gov_ok(me,public._gov_exec(me),'emergency fund') then return public._gov_deny(me,'emergency fund','Only the Governor releases emergency funds.'); end if;
  if _amt<=0 or e.fund+_amt>public._rp_policy('emergency_cap',500000) then return public._gov_deny(me,'emergency fund','Emergency funding is capped at ₦'||public._rp_policy('emergency_cap',500000)::bigint||' per emergency.'); end if;
  tx:=public._gov_spend(null,_amt,'emergency',null,null,'Emergency '||e.ref,me);
  update public.gov_emergencies set fund=fund+_amt where id=_id; perform public._gov_audit(me,'EMERGENCY FUND',tx,jsonb_build_object('amount',_amt));
  return json_build_object('ok',true,'ref',tx);
end $$;
create or replace function public.gov_emergency_close(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record;
begin
  select * into e from public.gov_emergencies where id=_id for update;
  if not found or e.status<>'active' then return public._gov_deny(me,'emergency close','That emergency is not active.'); end if;
  if not public._gov_ok(me,public._gov_em_auth(me),'emergency close') then return public._gov_deny(me,'emergency close','Not authorised.'); end if;
  update public.gov_emergencies set status='closed',closed_at=now() where id=_id;
  perform public._announce(me,'Emergency over: '||left(e.title,60),'The emergency has been stood down.'); perform public._gov_audit(me,'EMERGENCY CLOSE',e.ref,'{}');
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_emergency_list() returns json language sql stable security definer set search_path='' as $$
 select coalesce(json_agg(x order by x.created_at desc),'[]'::json) from (select id,ref,kind,severity,title,description,status,fund,actions,created_at from public.gov_emergencies order by created_at desc limit 8) x $$;

-- ===== investigations (due process; never automatic conviction) =====
create table if not exists public.gov_investigations(id uuid primary key default gen_random_uuid(),ref text unique not null,subject uuid not null references public.players(id) on delete cascade,kind text not null,summary text not null,status text not null default 'open' check(status in ('open','referred','closed')),opened_by uuid,evidence jsonb not null default '[]',case_id uuid,created_at timestamptz not null default now(),closed_note text);
create or replace function public._gov_investigator(_pid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public._is_admin_pid(_pid) or public._role_of(_pid,'police')>=2 or public._role_of(_pid,'prosecutor')>=0 or public._office(_pid,'commissioner_justice') $$;
create or replace function public.gov_investigation_open(_subject uuid,_kind text,_summary text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rf text:=public._gov_ref('INV'); iid uuid;
begin
  if not public._gov_ok(me,public._gov_investigator(me),'investigation open') then return public._gov_deny(me,'investigation open','Only authorised investigators can open government investigations.'); end if;
  if _subject=me then return public._gov_deny(me,'investigation open','You cannot investigate yourself.'); end if;
  if _kind not in ('misuse_of_funds','contract_manipulation','unauthorised_appointment','fraudulent_procurement','bribery','fund_diversion') or length(trim(coalesce(_summary,'')))<15 then return public._gov_deny(me,'investigation open','Choose the allegation type and describe it (15+ characters).'); end if;
  if not (public._gov_official(_subject) or exists(select 1 from public.gov_employees where player_id=_subject) or exists(select 1 from public.gov_projects where contractor=_subject)) then return public._gov_deny(me,'investigation open','The subject must be a government official, employee or contractor.'); end if;
  insert into public.gov_investigations(ref,subject,kind,summary,opened_by) values(rf,_subject,_kind,left(trim(_summary),400),me) returning id into iid;
  perform public._gov_note(_subject,'You are under investigation','Reference '||rf||'. This is not a finding of guilt. You may submit a statement in the Government app.');
  perform public._gov_audit(me,'INVESTIGATION OPEN',rf,jsonb_build_object('kind',_kind));
  return json_build_object('ok',true,'id',iid,'ref',rf);
end $$;
create or replace function public.gov_investigation_evidence(_id uuid,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i record;
begin
  select * into i from public.gov_investigations where id=_id for update;
  if not found or i.status<>'open' then return public._gov_deny(me,'evidence','That investigation is not open.'); end if;
  if not public._gov_ok(me,public._gov_investigator(me),'evidence') then return public._gov_deny(me,'evidence','Only investigators can record evidence.'); end if;
  if length(trim(coalesce(_text,'')))<10 then raise exception 'Describe the evidence (10+ characters).'; end if;
  update public.gov_investigations set evidence=evidence||jsonb_build_array(jsonb_build_object('at',now(),'by',public._rp_pname(me),'kind','evidence','text',left(trim(_text),300))) where id=_id;
  perform public._gov_audit(me,'INVESTIGATION EVIDENCE',i.ref,'{}');
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_investigation_respond(_id uuid,_text text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i record;
begin
  select * into i from public.gov_investigations where id=_id for update;
  if not found or i.subject<>me or i.status<>'open' then return public._gov_deny(me,'respond','Nothing to respond to.'); end if;
  if length(trim(coalesce(_text,'')))<5 then raise exception 'Write your statement.'; end if;
  update public.gov_investigations set evidence=evidence||jsonb_build_array(jsonb_build_object('at',now(),'by',public._rp_pname(me),'kind','statement','text',left(trim(_text),300))) where id=_id;
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_investigation_refer(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i record; cid uuid; cno text;
begin
  select * into i from public.gov_investigations where id=_id for update;
  if not found or i.status<>'open' then return public._gov_deny(me,'refer','That investigation is not open.'); end if;
  if not public._gov_ok(me,public._gov_investigator(me),'refer') then return public._gov_deny(me,'refer','Only investigators can refer a case.'); end if;
  if jsonb_array_length(i.evidence)<2 then return public._gov_deny(me,'refer','At least two evidence entries are needed before a court referral.'); end if;
  if i.created_at>now()-interval '5 minutes' then return public._gov_deny(me,'refer','Due process: the subject must be given at least 5 minutes to respond before referral.'); end if;
  insert into public.rp_cases(defendant,officer,kind,title,description,category,fine,jail_minutes,status,court_state) values(i.subject,me,'government_inquiry','Government investigation '||i.ref,left(i.kind||': '||i.summary,600),'government',0,0,'open','filed') returning id,case_no into cid,cno;
  update public.gov_investigations set status='referred',case_id=cid where id=_id;
  perform public._gov_audit(me,'INVESTIGATION REFER',i.ref,jsonb_build_object('case',cno));
  return json_build_object('ok',true,'case_no',cno,'message','Referred to the High Court as '||cno||'. The court decides; this is not a conviction.');
end $$;
create or replace function public.gov_investigation_close(_id uuid,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i record;
begin
  select * into i from public.gov_investigations where id=_id for update;
  if not found or i.status<>'open' then return public._gov_deny(me,'close investigation','That investigation is not open.'); end if;
  if not public._gov_ok(me,public._gov_investigator(me),'close investigation') then return public._gov_deny(me,'close investigation','Not authorised.'); end if;
  update public.gov_investigations set status='closed',closed_note=left(_note,200) where id=_id;
  perform public._gov_note(i.subject,'Investigation closed','Investigation '||i.ref||' was closed without referral.'); perform public._gov_audit(me,'INVESTIGATION CLOSE',i.ref,'{}');
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_investigations_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); inv boolean:=public._gov_investigator(me);
begin
  return coalesce((select json_agg(x order by x.created_at desc) from (select i.id,i.ref,i.kind,i.status,i.created_at,public._rp_pname(i.subject) subject,(i.subject=me) i_am_subject,case when inv or i.subject=me then i.summary end summary,case when inv or i.subject=me then i.evidence end evidence from public.gov_investigations i where inv or i.subject=me order by i.created_at desc limit 20) x),'[]'::json);
end $$;

-- ===== performance & audit readers =====
create or replace function public.gov_evaluate(_ministry text,_score int,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._gov_ok(me,public._gov_exec(me) and not public._gov_min(me,_ministry),'evaluate') then return public._gov_deny(me,'evaluate','Only the Governor evaluates ministries (never their own).'); end if;
  if _score not between 1 and 10 then return public._gov_deny(me,'evaluate','Score 1-10.'); end if;
  insert into public.gov_evaluations(ministry,evaluator,score,note) values(_ministry,me,_score,left(_note,200)); perform public._gov_audit(me,'EVALUATE',_ministry,jsonb_build_object('score',_score));
  return json_build_object('ok',true);
end $$;
create or replace function public.gov_performance() returns json language sql stable security definer set search_path='' as $$
 select coalesce(json_agg(json_build_object('ministry',m.code,'name',m.name,'budget',m.budget,'spent',m.spent,'reserved',m.reserved,
  'proposed',(select count(*) from public.gov_projects p where p.ministry=m.code),
  'approved',(select count(*) from public.gov_projects p where p.ministry=m.code and p.status in ('approved','tendering','contracted','in_progress','inspection','commissioned')),
  'completed',(select count(*) from public.gov_projects p where p.ministry=m.code and p.status='commissioned'),
  'delayed',(select count(*) from public.gov_projects p where p.ministry=m.code and p.deadline_at is not null and ((p.status in ('contracted','in_progress','inspection') and p.deadline_at<now()) or (p.status='commissioned' and p.commissioned_at>p.deadline_at))),
  'petitions_resolved',(select count(*) from public.gov_petitions q where q.dept=m.code and q.status='resolved'),
  'petitions_open',(select count(*) from public.gov_petitions q where q.dept=m.code and q.status in ('open','reviewing')),
  'employees',(select count(*) from public.gov_employees e where e.ministry=m.code and e.status='active' and e.salary>0),
  'attendance_7d',(select count(*) from public.gov_shifts s join public.gov_employees e on e.player_id=s.player_id where e.ministry=m.code and s.at>now()-interval '7 days'),
  'rating',(select round(avg(score),1) from public.gov_evaluations v where v.ministry=m.code)) order by m.sort),'[]'::json) from public.gov_ministries m $$;
create or replace function public.gov_audit_list(_limit int default 60) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._gov_audit_reader(me) then return '[]'::json; end if;
  return coalesce((select json_agg(x) from (select a.id,a.at,public._rp_pname(a.actor) actor,a.action,a.ref,a.detail from public.gov_audit a order by a.id desc limit greatest(1,least(coalesce(_limit,60),200))) x),'[]'::json);
end $$;
create or replace function public.gov_ledger_list(_limit int default 40) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not (public._gov_audit_reader(me) or public._gov_min(me,'finance')) then return '[]'::json; end if;
  return coalesce((select json_agg(x) from (select l.id,l.at,l.delta,l.balance,l.src,l.ref,(select note from public.gov_txn t where t.ref=l.ref) note from public.gov_ledger l order by l.id desc limit greatest(1,least(coalesce(_limit,40),150))) x),'[]'::json);
end $$;
create or replace function public.gov_set_permsec(_ministry text,_target uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._gov_ok(me,public._gov_may(me,_ministry),'permsec') then return public._gov_deny(me,'permsec','Only that ministry''s Commissioner or the Governor can name its Permanent Secretary.'); end if;
  if not exists(select 1 from public.gov_employees where player_id=_target and ministry=_ministry and status='active' and rank>=2) then return public._gov_deny(me,'permsec','The Permanent Secretary must be a senior (rank 2+) employee of that ministry.'); end if;
  update public.gov_ministries set perm_sec=_target where code=_ministry; perform public._gov_note(_target,'Permanent Secretary','You were named Permanent Secretary.'); perform public._gov_audit(me,'PERMSEC',_ministry,jsonb_build_object('target',_target));
  return json_build_object('ok',true);
end $$;

-- ===== dashboard =====
create or replace function public.gov_dashboard() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
   'treasury',(select balance from public.gov_treasury where id=1),
   'revenue30',coalesce((select sum(delta) from public.gov_ledger where delta>0 and at>now()-interval '30 days'),0),
   'spend30',coalesce((select -sum(delta) from public.gov_ledger where delta<0 and at>now()-interval '30 days'),0),
   'projects',json_build_object('active',(select count(*) from public.gov_projects where status in ('approved','tendering','contracted','in_progress','inspection')),'completed',(select count(*) from public.gov_projects where status='commissioned'),'pending',(select count(*) from public.gov_projects where status in ('proposed','finance_cleared'))),
   'employees',(select count(*) from public.gov_employees where status='active'),
   'petitions_pending',(select count(*) from public.gov_petitions where status in ('open','reviewing')),
   'meetings_upcoming',(select count(*) from public.gov_meetings where status in ('scheduled','live') and starts_at>now()-interval '1 day'),
   'emergencies_active',(select count(*) from public.gov_emergencies where status='active'),
   'acting',exists(select 1 from public.gov_policy where key='acting_governor' and val=1 and (until is null or until>now())),
   'ministries',coalesce((select json_agg(json_build_object('code',m.code,'name',m.name,'duties',m.duties,'budget',m.budget,'spent',m.spent,'reserved',m.reserved,'office',m.office_code,
       'commissioner',(select public._rp_pname(h.player_id) from public.gov_holders h where h.office=m.office_code and (h.until is null or h.until>now()) limit 1),
       'perm_sec',public._rp_pname(m.perm_sec),'staff',(select count(*) from public.gov_employees e where e.ministry=m.code and e.status='active' and e.salary>0)) order by m.sort) from public.gov_ministries m),'[]'::json),
   'offices',coalesce((select json_agg(json_build_object('code',o.code,'title',o.title,'rank',o.rank,'elected',o.elected,'seats',o.seats,'holders',coalesce((select json_agg(json_build_object('id',h.player_id,'name',public._rp_pname(h.player_id))) from public.gov_holders h where h.office=o.code and (h.until is null or h.until>now())),'[]'::json)) order by o.rank desc,o.code) from public.gov_offices o),'[]'::json),
   'me',json_build_object('id',me,'admin',public._is_admin_pid(me),'exec',public._gov_exec(me),'governor',public._office(me,'president'),'deputy',public._office(me,'vice_president'),'staff',public._gov_staff(me),'press',public._office(me,'press_secretary'),'senator',public._office(me,'senator'),
     'auditor',public._gov_audit_reader(me),'investigator',public._gov_investigator(me),'em',public._gov_em_auth(me),
     'commissioner_of',coalesce((select json_agg(m.code) from public.gov_ministries m where public._office(me,m.office_code)),'[]'::json),
     'employee',(select json_build_object('position',e.position,'ministry',e.ministry,'status',e.status) from public.gov_employees e where e.player_id=me and e.status='active'),
     'company',(select name from public.gov_companies where owner=me),
     'inspector',exists(select 1 from public.gov_employees where player_id=me and status='active' and position='project_inspector')));
end $$;

do $$ declare t text; begin foreach t in array array['gov_meetings','gov_meeting_att','gov_motions','gov_motion_votes','gov_events','gov_event_att','gov_emergencies','gov_investigations'] loop
  execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); end loop; end $$;
grant execute on function public.gov_player_lookup(text),public.gov_meeting_create(text,text,int,text,uuid[]),public.gov_meeting_list(),public.gov_meeting_start(uuid),public.gov_meeting_join(uuid,int),public.gov_meeting_motion(uuid,text),public.gov_meeting_vote(uuid,boolean),public.gov_motion_close(uuid),public.gov_meeting_minutes(uuid,text),public.gov_meeting_end(uuid),public.gov_document_issue(text,text,text,uuid,boolean),public.gov_documents_list(),public.gov_event_schedule(text,text,int,text),public.gov_event_set(uuid,text),public.gov_event_attend(uuid),public.gov_events_list(),public.gov_press_statement(text,text),public.gov_emergency_declare(text,int,text,text),public.gov_emergency_action(uuid,text,text),public.gov_emergency_fund(uuid,bigint),public.gov_emergency_close(uuid),public.gov_emergency_list(),public.gov_investigation_open(uuid,text,text),public.gov_investigation_evidence(uuid,text),public.gov_investigation_respond(uuid,text),public.gov_investigation_refer(uuid),public.gov_investigation_close(uuid,text),public.gov_investigations_list(),public.gov_evaluate(text,int,text),public.gov_performance(),public.gov_audit_list(int),public.gov_ledger_list(int),public.gov_set_permsec(text,uuid),public.gov_dashboard(),public.gov_petition_submit(text,text,text),public.gov_petitions_list(text) to authenticated;
