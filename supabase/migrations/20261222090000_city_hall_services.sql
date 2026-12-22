-- CITY HALL (Civic Registry): citizen ID, SIM + licences + company registration at City Hall, reviewed permits/certificates/complaints, staff review desk.
-- Additive: new tables/functions; dm_sim_register and license_buy are re-created with the SAME logic, only widening the location gate to City Hall.
-- The short-lived Lounge Bar location is switched off (not deleted).
update public.locations set enabled=false where slug='michael-lounge-bar';

create sequence if not exists public.hall_citizen_seq start 100001;
create sequence if not exists public.hall_req_seq start 1;

create table if not exists public.hall_citizens (
  player_id uuid primary key references public.players(id) on delete cascade,
  citizen_no text not null unique,
  issued_at timestamptz not null default now()
);
create table if not exists public.hall_services (
  code text primary key, name text not null, category text not null, descr text not null,
  fee bigint not null default 0, needs_citizen boolean not null default true, hint text not null default '',
  enabled boolean not null default true, sort int not null default 100
);
create table if not exists public.hall_requests (
  id uuid primary key default gen_random_uuid(), ref text not null unique,
  player_id uuid not null references public.players(id) on delete cascade,
  service text not null references public.hall_services(code),
  details text not null default '', fee bigint not null default 0,
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  reply text, decided_by uuid references public.players(id), created_at timestamptz not null default now(), decided_at timestamptz
);
create index if not exists hall_requests_player_idx on public.hall_requests(player_id, created_at desc);
create index if not exists hall_requests_status_idx on public.hall_requests(status, created_at);
alter table public.hall_citizens enable row level security;
alter table public.hall_services enable row level security;
alter table public.hall_requests enable row level security;

insert into public.hall_services(code,name,category,descr,fee,needs_citizen,hint,sort) values
 ('residence_cert','Certificate of residence','Certificates','Official proof that you live in Michael City. Issued as a signed civic document.',3000,true,'Say where you live (estate, apartment or street).',10),
 ('character_cert','Character certificate','Certificates','A signed statement of good standing, used for jobs and public offices.',5000,true,'Say what you need it for (job, licence, office).',20),
 ('event_permit','Public event permit','Permits','Permission to hold a public event, party or gathering in the city.',20000,true,'Event name, place and date.',30),
 ('building_permit','Building / renovation permit','Permits','Approval to build or renovate on land you own.',100000,true,'What you want to build and where.',40),
 ('street_trade_permit','Street trading permit','Permits','Allows you to trade on the city streets outside the markets.',15000,true,'What you will sell and where.',50),
 ('complaint','Complaint or suggestion','Public feedback','Tell City Hall about a problem or an idea. Free. A city official will reply.',0,false,'Describe the problem or your suggestion (at least 10 characters).',60)
on conflict (code) do update set name=excluded.name,category=excluded.category,descr=excluded.descr,fee=excluded.fee,needs_citizen=excluded.needs_citizen,hint=excluded.hint,sort=excluded.sort;

create or replace function public._hall_staff(_pid uuid) returns boolean language sql stable security definer set search_path='' as
$$ select public._is_admin_pid(_pid) or public._gov_official(_pid) or exists(select 1 from public.gov_employees where player_id=_pid and status='active') $$;

create or replace function public.hall_overview() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
    'citizen',(select json_build_object('citizen_no',c.citizen_no,'issued_at',c.issued_at,'name',public._rp_pname(me)) from public.hall_citizens c where c.player_id=me),
    'sim',(select number from public.dm_sim where player_id=me),
    'licenses',coalesce((select licenses from public.rp_profile where player_id=me),'{}'::text[]),
    'company',(select json_build_object('name',g.name,'reg_no',g.reg_no) from public.gov_companies g where g.owner=me),
    'services',coalesce((select json_agg(s order by s.sort) from (select code,name,category,descr,fee,needs_citizen,hint from public.hall_services where enabled order by sort) s),'[]'::json),
    'requests',coalesce((select json_agg(r order by r.created_at desc) from (select id,ref,service,(select name from public.hall_services where code=q.service) service_name,details,fee,status,reply,created_at,decided_at from public.hall_requests q where player_id=me order by created_at desc limit 30) r),'[]'::json),
    'notices',coalesce((select json_agg(n order by n.created_at desc) from (select title,body,author_title,created_at from public.gov_announcements order by created_at desc limit 6) n),'[]'::json),
    'staff',public._hall_staff(me),
    'pending_review',case when public._hall_staff(me) then (select count(*) from public.hall_requests where status='pending') else 0 end
  );
end $$;

create or replace function public.hall_citizen_register() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); no text; fee bigint:=2000;
begin
  perform public._rp_free(me);
  perform public._rp_need_at(me,'michael-city-hall','City Hall');
  if exists(select 1 from public.hall_citizens where player_id=me) then return json_build_object('ok',false,'message','You are already a registered citizen.'); end if;
  perform public._rp_pay_treasury(me,fee,'citizen_id');
  no:='MC-'||lpad(nextval('public.hall_citizen_seq')::text,7,'0');
  insert into public.hall_citizens(player_id,citizen_no) values(me,no);
  return json_build_object('ok',true,'citizen_no',no,'message','Citizen ID issued: '||no||' (fee ₦2,000).');
end $$;

create or replace function public.hall_apply(_service text, _details text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); s record; rf text; d text:=left(trim(coalesce(_details,'')),600);
begin
  perform public._rp_free(me); perform public._rp_cd(me,'hall_apply_'||left(coalesce(_service,''),30),10);
  perform public._rp_need_at(me,'michael-city-hall','City Hall');
  select * into s from public.hall_services where code=_service and enabled;
  if not found then raise exception 'That service does not exist.'; end if;
  if s.needs_citizen and not exists(select 1 from public.hall_citizens where player_id=me) then raise exception 'Register as a citizen first (Citizen ID, ₦2,000).'; end if;
  if length(d)<10 then raise exception 'Please give a few details (at least 10 characters).'; end if;
  if s.code<>'complaint' and exists(select 1 from public.hall_requests where player_id=me and service=_service and status='pending') then raise exception 'You already have a pending request for this service.'; end if;
  if s.fee>0 then perform public._rp_pay_treasury(me,s.fee,'hall_'||s.code); end if;
  rf:='CH-'||lpad(nextval('public.hall_req_seq')::text,6,'0');
  insert into public.hall_requests(ref,player_id,service,details,fee) values(rf,me,_service,d,s.fee);
  return json_build_object('ok',true,'ref',rf,'message','Request '||rf||' submitted'||case when s.fee>0 then ' (fee ₦'||s.fee||')' else '' end||'. A city official will review it.');
end $$;

create or replace function public.hall_cancel(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r record;
begin
  select * into r from public.hall_requests where id=_id and player_id=me and status='pending' for update;
  if not found then raise exception 'That request cannot be cancelled.'; end if;
  update public.hall_requests set status='cancelled',decided_at=now(),reply='Cancelled by applicant; fee refunded.' where id=_id;
  if r.fee>0 then update public.players set balance=balance+r.fee where id=me; perform public._treasury_add(-r.fee); end if;
  return json_build_object('ok',true,'message','Request cancelled'||case when r.fee>0 then ' and ₦'||r.fee||' refunded.' else '.' end);
end $$;

create or replace function public.hall_review_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._hall_staff(me) then raise exception 'Only City Hall staff can open the review desk.'; end if;
  return coalesce((select json_agg(x order by x.created_at) from (select q.id,q.ref,q.service,(select name from public.hall_services where code=q.service) service_name,q.details,q.fee,q.created_at,public._rp_pname(q.player_id) applicant from public.hall_requests q where q.status='pending' order by q.created_at limit 40) x),'[]'::json);
end $$;

create or replace function public.hall_decide(_id uuid, _approve boolean, _reply text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); r record; sv record; dref text; body text; rep text:=left(trim(coalesce(_reply,'')),300);
begin
  if not public._hall_staff(me) then raise exception 'Only City Hall staff can decide requests.'; end if;
  select * into r from public.hall_requests where id=_id and status='pending' for update;
  if not found then raise exception 'That request was already decided.'; end if;
  if r.player_id=me then raise exception 'You cannot decide your own request.'; end if;
  select * into sv from public.hall_services where code=r.service;
  if _approve then
    if rep='' then rep:='Approved.'; end if;
    update public.hall_requests set status='approved',reply=rep,decided_by=me,decided_at=now() where id=_id;
    if r.service<>'complaint' then
      dref:='DOC-CH-'||substr(r.ref,4);
      body:=sv.name||' for '||public._rp_pname(r.player_id)||' (request '||r.ref||'). Details: '||r.details||'. Approved by '||public._rp_pname(me)||'. '||rep;
      insert into public.gov_documents(ref,kind,title,body,issued_by,recipient,is_public,signature) values(dref,'certificate',sv.name,body,me,r.player_id,false,md5(dref||':'||me::text||':'||body));
    end if;
  else
    if rep='' then raise exception 'Give a reason for rejecting.'; end if;
    update public.hall_requests set status='rejected',reply=rep,decided_by=me,decided_at=now() where id=_id;
    if r.fee>0 then update public.players set balance=balance+r.fee where id=r.player_id; perform public._treasury_add(-r.fee); end if;
  end if;
  return json_build_object('ok',true,'message',case when _approve then 'Approved.' else 'Rejected and fee refunded.' end);
end $$;

-- SIM registration and licences can now also be done at City Hall (same logic as before)
create or replace function public.dm_sim_register() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); n text; tries int:=0; fee bigint:=1500; ok int;
begin
  perform public._rp_free(me);
  if public._dm_num(me) is not null then return json_build_object('ok',false,'message','You already have a SIM: '||public._dm_num(me)); end if;
  if coalesce(public._rp_slug(me),'') not in ('michael-government','michael-city-hall') then raise exception 'You must be at the Government House or City Hall to do that.'; end if;
  update public.players set balance=balance-fee where id=me and balance>=fee;
  get diagnostics ok = row_count;
  if ok=0 then return json_build_object('ok',false,'message','You need ₦1,500 to register a SIM.'); end if;
  perform public._treasury_add(fee);
  loop
    n:=(array['0803','0805','0807','0809','0810','0813','0816','0903'])[1+floor(random()*8)::int]||lpad(floor(random()*10000000)::int::text,7,'0');
    begin insert into public.dm_sim(player_id,number) values(me,n); exit;
    exception when unique_violation then tries:=tries+1; if tries>30 then raise exception 'Could not allocate a number, try again.'; end if; end;
  end loop;
  insert into public.dm_prefs(player_id) values(me) on conflict do nothing;
  return json_build_object('ok',true,'message','SIM registered. Your number is '||n||'.','number',n);
end $$;

create or replace function public.license_buy(_kind text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); price bigint;
begin
  if coalesce(public._rp_slug(me),'') not in ('michael-government','michael-license-center','michael-city-hall') then
    raise exception 'You must be at Government House, the License Center or City Hall to do that.';
  end if;
  perform public._rp_prof(me);
  price:=case _kind when 'driver' then 25000 when 'business' then 75000 when 'hawker' then 5000 when 'voter_card' then 0 else null end;
  if price is null then raise exception 'Unknown licence.'; end if;
  if _kind=any((select licenses from public.rp_profile where player_id=me)) then raise exception 'You already have this licence.'; end if;
  if price>0 then perform public._rp_pay_treasury(me,price,'license'); end if;
  update public.rp_profile set licenses=array_append(licenses,_kind) where player_id=me;
  return json_build_object('ok',true,'paid',price);
end $$;

revoke all on function public.hall_overview(), public.hall_citizen_register(), public.hall_apply(text,text), public.hall_cancel(uuid), public.hall_review_list(), public.hall_decide(uuid,boolean,text) from public, anon;
grant execute on function public.hall_overview(), public.hall_citizen_register(), public.hall_apply(text,text), public.hall_cancel(uuid), public.hall_review_list(), public.hall_decide(uuid,boolean,text) to authenticated;
