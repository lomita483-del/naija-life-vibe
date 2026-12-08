-- Factions hub: Police, Court, Hospital, Government, EFCC. Duty status, roster, faction channel, and EFCC investigation tools.
insert into public.rp_role_defs(role,rank_level,title,min_points,salary) values
 ('efcc',0,'EFCC Trainee Agent',0,3500),('efcc',1,'Financial Investigator',150,6000),('efcc',2,'Senior Investigator',500,11000),
 ('efcc',3,'Director of Operations',1500,18000),('efcc',4,'EFCC Chairman',99999,32000)
on conflict do nothing;

alter table public.efcc_cases drop constraint if exists efcc_cases_status_check;
alter table public.efcc_cases add constraint efcc_cases_status_check check (status = any (array['watchlist','questioned','cleared','open','charged']));

create table if not exists public.fac_duty (player_id uuid primary key references public.players(id) on delete cascade, faction text not null, on_duty boolean not null default false, since timestamptz not null default now());
create table if not exists public.fac_posts (id uuid primary key default gen_random_uuid(), faction text not null, author uuid not null references public.players(id) on delete cascade, kind text not null default 'chat' check (kind in ('chat','announce')), body text not null, created_at timestamptz not null default now());
create index if not exists fac_posts_f on public.fac_posts (faction, created_at desc);
alter table public.fac_duty enable row level security; alter table public.fac_posts enable row level security;

-- membership title (null when not a member)
create or replace function public._fac_title(_pid uuid,_f text) returns text language plpgsql security definer stable set search_path='' as $$
declare t text;
begin
  if _f in ('police','efcc') then
    select d.title into t from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.player_id=_pid and r.role=_f;
  elsif _f='court' then
    select d.title into t from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.player_id=_pid and r.role in ('judge','court_staff','prosecutor','public_defender','legal');
  elsif _f='hospital' then
    select coalesce(h.position,'Medical staff') into t from public.hosp_staff h where h.player_id=_pid and h.status='active';
    if t is null then select d.title into t from public.rp_roles r join public.rp_role_defs d on d.role=r.role and d.rank_level=r.rank_level where r.player_id=_pid and r.role='medical'; end if;
  elsif _f='government' then
    select e.position into t from public.gov_employees e where e.player_id=_pid and e.status='active' limit 1;
    if t is null then select o.title into t from public.gov_holders h join public.gov_offices o on o.code=h.office where h.player_id=_pid and (h.until is null or h.until>now()) order by o.rank desc limit 1; end if;
  end if;
  return t;
end $$;
create or replace function public._fac_rank(_pid uuid,_f text) returns int language sql security definer stable set search_path='' as $$
  select coalesce((select max(rank_level) from public.rp_roles where player_id=_pid and (role=_f or (_f='court' and role in ('judge','court_staff','prosecutor','public_defender','legal')) or (_f='hospital' and role='medical'))),
                  case when public._fac_title(_pid,_f) is not null then 2 else -1 end) $$;
create or replace function public._fac_need(_pid uuid,_f text) returns void language plpgsql security definer set search_path='' as $$
begin
  if _f not in ('police','court','hospital','government','efcc') then raise exception 'Unknown faction.'; end if;
  if public._fac_title(_pid,_f) is null and not public._is_admin_pid(_pid) then raise exception 'You are not a member of this faction.'; end if;
end $$;

create or replace function public.fac_overview() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); f text; arr json[]:='{}'; t text; d record; entry text;
begin
  foreach f in array array['police','court','hospital','government','efcc'] loop
    t:=public._fac_title(me,f);
    select * into d from public.fac_duty where player_id=me;
    entry:=case f when 'police' then 'police' when 'efcc' then 'efcc' when 'court' then 'legal' when 'hospital' then 'medical' else null end;
    arr:=arr||json_build_object('code',f,'member',t is not null,'title',t,'rank',public._fac_rank(me,f),
      'on_duty',coalesce(d.faction=f and d.on_duty,false),
      'can_apply',(t is null and entry is not null and exists(select 1 from public.rp_role_defs where role=entry and min_points=0)),'apply_role',entry,
      'on_duty_count',(select count(*) from public.fac_duty x where x.faction=f and x.on_duty and public._fac_title(x.player_id,f) is not null))::json;
  end loop;
  return json_build_object('factions',array_to_json(arr),'admin',public._is_admin_pid(me));
end $$;

create or replace function public.fac_duty_set(_f text,_on boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._rp_free(me); perform public._fac_need(me,_f);
  insert into public.fac_duty(player_id,faction,on_duty,since) values(me,_f,_on,now())
  on conflict (player_id) do update set faction=excluded.faction,on_duty=excluded.on_duty,since=now();
  return json_build_object('ok',true,'message',case when _on then 'You are on duty.' else 'You are off duty.' end);
end $$;

create or replace function public.fac_roster(_f text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._fac_need(me,_f);
  return coalesce((select json_agg(x order by x.on_duty desc, x.rank desc nulls last, x.name) from (
    select p.id,coalesce(p.display_name,p.username) as name,public._fac_title(p.id,_f) as title,public._fac_rank(p.id,_f) as rank,
      coalesce((select d.on_duty and d.faction=_f from public.fac_duty d where d.player_id=p.id),false) as on_duty
    from public.players p where public._fac_title(p.id,_f) is not null limit 80) x),'[]'::json);
end $$;

create or replace function public.fac_feed(_f text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._fac_need(me,_f);
  return coalesce((select json_agg(x order by x.created_at) from (
    select m.id,m.kind,m.body,m.created_at,(m.author=me) as mine,coalesce(p.display_name,p.username) as who,public._fac_title(m.author,_f) as title
    from public.fac_posts m join public.players p on p.id=m.author where m.faction=_f order by m.created_at desc limit 60) x),'[]'::json);
end $$;

create or replace function public.fac_post(_f text,_body text,_kind text default 'chat') returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); b text:=btrim(coalesce(_body,''));
begin
  perform public._rp_free(me); perform public._fac_need(me,_f);
  if length(b)<1 or length(b)>500 then return json_build_object('ok',false,'message','Message must be 1-500 characters.'); end if;
  if _kind='announce' and not (public._fac_rank(me,_f)>=2 or public._is_admin_pid(me)) then return json_build_object('ok',false,'message','Only senior members can post announcements.'); end if;
  if _kind not in ('chat','announce') then _kind:='chat'; end if;
  insert into public.fac_posts(faction,author,kind,body) values(_f,me,_kind,b);
  return json_build_object('ok',true);
end $$;

-- EFCC tools
create or replace function public.efcc_watchlist() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._fac_need(me,'efcc');
  return coalesce((select json_agg(x order by x.risk desc) from (
    select p.id,coalesce(p.display_name,p.username) as name,coalesce(p.efcc_risk,0) as risk,
      exists(select 1 from public.efcc_cases c where c.player_id=p.id and c.status='open') as has_case
    from public.players p where coalesce(p.efcc_risk,0)>=15 and p.id<>me order by coalesce(p.efcc_risk,0) desc limit 40) x),'[]'::json);
end $$;

create or replace function public.efcc_investigate(_target uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); risk int; bal bigint; amt bigint; cid uuid;
begin
  perform public._rp_free(me); perform public._fac_need(me,'efcc');
  if public._fac_rank(me,'efcc')<1 and not public._is_admin_pid(me) then raise exception 'Investigators (rank 1+) only.'; end if;
  if _target=me then raise exception 'Not yourself.'; end if;
  select coalesce(efcc_risk,0),balance into risk,bal from public.players where id=_target;
  if risk is null then raise exception 'Unknown suspect.'; end if;
  perform public._rp_cd(me,'efcc_inv',30);
  if risk<20 then return json_build_object('ok',false,'message','No financial irregularities found.'); end if;
  if exists(select 1 from public.efcc_cases where player_id=_target and status='open') then return json_build_object('ok',false,'message','A case is already open on this suspect.'); end if;
  amt:=greatest(1000,round(bal*(risk/100.0)*0.25))::bigint;
  insert into public.efcc_cases(player_id,trigger,amount,status,note) values(_target,'investigation',amt,'open','Opened by an EFCC investigator') returning id into cid;
  perform public._rp_points(me,6);
  return json_build_object('ok',true,'message','Case opened. Suspected unexplained wealth: ₦'||amt,'case',cid);
end $$;

create or replace function public.efcc_charge(_target uuid,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record; paid bigint;
begin
  perform public._rp_free(me); perform public._fac_need(me,'efcc');
  if public._fac_rank(me,'efcc')<2 and not public._is_admin_pid(me) then raise exception 'Senior Investigators (rank 2+) only.'; end if;
  select * into c from public.efcc_cases where player_id=_target and status='open' order by created_at desc limit 1;
  if not found then raise exception 'Open an investigation first.'; end if;
  perform public._rp_cd(me,'efcc_chg',60);
  paid:=least(c.amount,(select balance from public.players where id=_target));
  if paid>0 then perform public._rp_pay_treasury(_target,paid,'efcc_fine'); end if;
  insert into public.rp_cases(defendant,officer,kind,title,description,category,fine,jail_minutes,status,court_state)
    values(_target,me,'efcc',left(coalesce(nullif(btrim(_reason),''),'Unexplained wealth / financial crime'),120),left(coalesce(_reason,''),600),'criminal',c.amount,0,'open','filed');
  update public.efcc_cases set status='charged',note=left(coalesce(_reason,'Charged'),200) where id=c.id;
  update public.players set efcc_risk=0 where id=_target;
  perform public._rp_credit(me,6000); perform public._rp_points(me,15);
  return json_build_object('ok',true,'message','Suspect charged. ₦'||paid||' recovered to the treasury.','recovered',paid);
end $$;

revoke all on function public._fac_title(uuid,text),public._fac_rank(uuid,text),public._fac_need(uuid,text) from public,anon,authenticated;
revoke all on function public.fac_overview(),public.fac_duty_set(text,boolean),public.fac_roster(text),public.fac_feed(text),public.fac_post(text,text,text),public.efcc_watchlist(),public.efcc_investigate(uuid),public.efcc_charge(uuid,text) from public,anon;
grant execute on function public.fac_overview(),public.fac_duty_set(text,boolean),public.fac_roster(text),public.fac_feed(text),public.fac_post(text,text,text),public.efcc_watchlist(),public.efcc_investigate(uuid),public.efcc_charge(uuid,text) to authenticated;
