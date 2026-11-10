-- Politics: parties, polling units, voter registration, elections, government powers.

create table if not exists public.parties(
  id uuid primary key default gen_random_uuid(), name text not null unique, acronym text not null unique,
  color text not null default '#1f8a5b', slogan text not null default '', chairman uuid references public.players(id) on delete set null,
  fund bigint not null default 0, created_at timestamptz not null default now());
create table if not exists public.party_members(
  player_id uuid primary key references public.players(id) on delete cascade,
  party_id uuid not null references public.parties(id) on delete cascade,
  role text not null default 'member', joined_at timestamptz not null default now());
create index if not exists party_members_party on public.party_members(party_id);

create table if not exists public.polling_units(
  id int primary key, name text not null, ward text not null, slug text not null);
insert into public.polling_units(id,name,ward,slug) values
 (1,'Market Square Polling Unit','Ward A - Commerce','michael-market-square'),
 (2,'City Hall Polling Unit','Ward B - Civic Centre','michael-city-hall'),
 (3,'Social Grounds Polling Unit','Ward C - Leisure','michael-social-grounds'),
 (4,'Residential Area Polling Unit','Ward D - Residential','michael-residential-area'),
 (5,'Estates Polling Unit','Ward E - Estates','michael-estates'),
 (6,'Stadium Polling Unit','Ward F - Sports','michael-stadium'),
 (7,'University Polling Unit','Ward G - Campus','michael-university'),
 (8,'Government House Polling Unit','Ward H - Government','michael-government')
on conflict do nothing;
create table if not exists public.voter_regs(
  player_id uuid primary key references public.players(id) on delete cascade,
  unit_id int not null references public.polling_units(id), voter_no text not null, registered_at timestamptz not null default now());

create table if not exists public.civic_elections(
  id uuid primary key default gen_random_uuid(), office text not null references public.gov_offices(code),
  status text not null default 'registration', reg_ends timestamptz not null, vote_ends timestamptz not null,
  created_by uuid references public.players(id) on delete set null, created_at timestamptz not null default now(), closed_at timestamptz, result text);
create table if not exists public.election_candidates(
  id uuid primary key default gen_random_uuid(), election_id uuid not null references public.civic_elections(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade, party_id uuid references public.parties(id) on delete set null,
  votes int not null default 0, unique(election_id,player_id));
create table if not exists public.election_ballots(
  election_id uuid not null references public.civic_elections(id) on delete cascade,
  voter_id uuid not null references public.players(id) on delete cascade, candidate_id uuid not null references public.election_candidates(id) on delete cascade,
  unit_id int not null, created_at timestamptz not null default now(), primary key(election_id,voter_id));
create table if not exists public.gov_announcements(
  id uuid primary key default gen_random_uuid(), author uuid references public.players(id) on delete set null,
  author_title text not null, title text not null, body text not null, created_at timestamptz not null default now());

-- helpers -------------------------------------------------------------------
create or replace function public._party_of(_pid uuid) returns uuid language sql security definer stable set search_path='' as $$
  select party_id from public.party_members where player_id=_pid $$;
create or replace function public._party_role(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select role from public.party_members where player_id=_pid $$;
create or replace function public._top_title(_pid uuid) returns text language sql security definer stable set search_path='' as $$
  select coalesce((select o.title from public.gov_holders h join public.gov_offices o on o.code=h.office where h.player_id=_pid and (h.until is null or h.until>now()) order by o.rank desc limit 1),'Citizen') $$;
create or replace function public._tre_take(_amt bigint) returns bigint language plpgsql security definer set search_path='' as $$
declare b bigint; t bigint;
begin
  select balance into b from public.gov_treasury where id=1 for update;
  t:=least(b,greatest(_amt,0));
  update public.gov_treasury set balance=balance-t where id=1;
  return t;
end $$;
create or replace function public._announce(_pid uuid,_title text,_body text) returns void language sql security definer set search_path='' as $$
  insert into public.gov_announcements(author,author_title,title,body) values(_pid,public._top_title(_pid),left(_title,80),left(_body,400)) $$;

create or replace function public.player_search(_q text) returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me(); q text:=trim(coalesce(_q,''));
begin
  if length(q)<2 then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id',p.id,'name',coalesce(p.display_name,p.username),'username',p.username)) from
    (select * from public.players where id<>me and not is_banned and (username ilike q||'%' or display_name ilike q||'%') order by username limit 10) p),'[]'::json);
end $$;

-- parties -------------------------------------------------------------------
create or replace function public.party_list() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object('mine',(select json_build_object('id',pm.party_id,'role',pm.role) from public.party_members pm where pm.player_id=me),
    'parties',coalesce((select json_agg(json_build_object('id',p.id,'name',p.name,'acronym',p.acronym,'color',p.color,'slogan',p.slogan,'fund',p.fund,
      'chairman',public._rp_pname(p.chairman),'members',(select count(*) from public.party_members m where m.party_id=p.id),
      'offices',(select count(*) from public.gov_holders h where h.party_id=p.id and (h.until is null or h.until>now()))) order by (select count(*) from public.party_members m where m.party_id=p.id) desc) from public.parties p),'[]'::json),
    'create_fee',500000);
end $$;

create or replace function public.party_members_list(_id uuid) returns json language sql security definer stable set search_path='' as $$
  select coalesce(json_agg(json_build_object('id',m.player_id,'name',public._rp_pname(m.player_id),'role',m.role,'title',public._top_title(m.player_id)) order by case m.role when 'chairman' then 0 when 'exco' then 1 else 2 end),'[]'::json)
  from public.party_members m where m.party_id=_id $$;

create or replace function public.party_create(_name text,_acr text,_color text,_slogan text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid; nm text:=trim(_name); ac text:=upper(trim(_acr));
begin
  perform public._rp_free(me);
  if public._party_of(me) is not null then raise exception 'Leave your current party first.'; end if;
  if length(nm)<4 or length(nm)>40 then raise exception 'Party name must be 4-40 characters.'; end if;
  if length(ac)<2 or length(ac)>6 then raise exception 'Acronym must be 2-6 letters.'; end if;
  perform public._rp_pay_treasury(me,500000,'party_registration');
  insert into public.parties(name,acronym,color,slogan,chairman) values(nm,ac,coalesce(nullif(_color,''),'#1f8a5b'),left(coalesce(_slogan,''),80),me) returning id into pid;
  insert into public.party_members(player_id,party_id,role) values(me,pid,'chairman');
  perform public._announce(me,'New party registered: '||ac,nm||' has been registered with INEC.');
  return json_build_object('ok',true,'id',pid);
exception when unique_violation then raise exception 'That party name or acronym is already taken.';
end $$;

create or replace function public.party_join(_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if public._party_of(me) is not null then raise exception 'Leave your current party first.'; end if;
  if not exists(select 1 from public.parties where id=_id) then raise exception 'Party not found.'; end if;
  insert into public.party_members(player_id,party_id,role) values(me,_id,'member');
end $$;

create or replace function public.party_leave() returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid:=public._party_of(me); nxt uuid;
begin
  if pid is null then return; end if;
  if public._party_role(me)='chairman' then
    select player_id into nxt from public.party_members where party_id=pid and player_id<>me order by case role when 'exco' then 0 else 1 end, joined_at limit 1;
    if nxt is null then delete from public.parties where id=pid; return; end if;
    update public.party_members set role='chairman' where player_id=nxt;
    update public.parties set chairman=nxt where id=pid;
  end if;
  delete from public.party_members where player_id=me;
end $$;

create or replace function public.party_set_role(_target uuid,_role text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid:=public._party_of(me);
begin
  if public._party_role(me)<>'chairman' then raise exception 'Only the party chairman can assign roles.'; end if;
  if _role not in ('exco','member') then raise exception 'Role must be exco or member.'; end if;
  if public._party_of(_target) is distinct from pid then raise exception 'That player is not in your party.'; end if;
  update public.party_members set role=_role where player_id=_target and role<>'chairman';
end $$;

create or replace function public.party_kick(_target uuid) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid:=public._party_of(me);
begin
  if public._party_role(me) not in ('chairman','exco') then raise exception 'Only party leaders can remove members.'; end if;
  if public._party_of(_target) is distinct from pid or public._party_role(_target)='chairman' then raise exception 'You cannot remove that member.'; end if;
  delete from public.party_members where player_id=_target;
end $$;

create or replace function public.party_donate(_amt bigint) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid:=public._party_of(me);
begin
  if pid is null then raise exception 'Join a party first.'; end if;
  if _amt<1000 then raise exception 'Minimum donation is ₦1,000.'; end if;
  if (select balance from public.players where id=me)<_amt then raise exception 'Not enough money.'; end if;
  update public.players set balance=balance-_amt where id=me;
  update public.parties set fund=fund+_amt where id=pid;
end $$;

create or replace function public.party_pay(_target uuid,_amt bigint) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); pid uuid:=public._party_of(me); f bigint;
begin
  if public._party_role(me)<>'chairman' then raise exception 'Only the chairman can spend party funds.'; end if;
  if public._party_of(_target) is distinct from pid then raise exception 'That player is not in your party.'; end if;
  select fund into f from public.parties where id=pid for update;
  if _amt<=0 or f<_amt then raise exception 'The party fund is not enough.'; end if;
  update public.parties set fund=fund-_amt where id=pid;
  update public.players set balance=balance+_amt where id=_target;
end $$;

-- voter registration ----------------------------------------------------------
create or replace function public.polling_units_list() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object('units',coalesce((select json_agg(json_build_object('id',u.id,'name',u.name,'ward',u.ward,'slug',u.slug,
      'location',(select l.name from public.locations l where l.slug=u.slug),'registered',(select count(*) from public.voter_regs v where v.unit_id=u.id)) order by u.id) from public.polling_units u),'[]'::json),
    'mine',(select json_build_object('unit_id',v.unit_id,'voter_no',v.voter_no,'unit',(select name from public.polling_units where id=v.unit_id),'slug',(select slug from public.polling_units where id=v.unit_id)) from public.voter_regs v where v.player_id=me),
    'here',public._rp_slug(me));
end $$;

create or replace function public.voter_register(_unit int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); u record; vn text;
begin
  perform public._rp_free(me);
  select * into u from public.polling_units where id=_unit;
  if not found then raise exception 'Unknown polling unit.'; end if;
  perform public._rp_need_at(me,u.slug,'polling unit location ('||u.name||')');
  vn:='VIN-'||lpad(_unit::text,2,'0')||'-'||lpad(floor(random()*99999999)::bigint::text,8,'0');
  insert into public.voter_regs(player_id,unit_id,voter_no) values(me,_unit,vn)
  on conflict(player_id) do update set unit_id=excluded.unit_id, voter_no=public.voter_regs.voter_no, registered_at=now();
  return json_build_object('ok',true,'voter_no',(select voter_no from public.voter_regs where player_id=me),'unit',u.name);
end $$;

-- elections -----------------------------------------------------------------
create or replace function public._election_tick() returns void language plpgsql security definer set search_path='' as $$
declare e record; o record; w record; k int; names text;
begin
  for e in select * from public.civic_elections where status='registration' and reg_ends<=now() loop
    if not exists(select 1 from public.election_candidates where election_id=e.id) then
      update public.civic_elections set status='closed',closed_at=now(),result='No candidate registered. Election cancelled.' where id=e.id;
    else update public.civic_elections set status='voting' where id=e.id; end if;
  end loop;
  for e in select * from public.civic_elections where status='voting' and vote_ends<=now() for update loop
    select * into o from public.gov_offices where code=e.office;
    names:=''; k:=0;
    if o.seats=1 then update public.gov_holders set until=now() where office=e.office and (until is null or until>now()); end if;
    for w in select * from public.election_candidates where election_id=e.id and votes>0 order by votes desc, id limit o.seats loop
      insert into public.gov_holders(office,player_id,party_id,until,source) values(e.office,w.player_id,w.party_id,now()+make_interval(days=>o.term_days),'elected');
      names:=names||case when names='' then '' else ', ' end||public._rp_pname(w.player_id)||' ('||w.votes||' votes)';
      k:=k+1;
    end loop;
    update public.civic_elections set status='closed',closed_at=now(),result=case when k=0 then 'No votes were cast. Office stays vacant.' else 'Winner: '||names end where id=e.id;
    perform public._announce(null,'INEC declares '||o.title||' result',case when k=0 then 'No votes were cast.' else 'Winner: '||names end);
  end loop;
end $$;

create or replace function public.election_open(_office text,_reg_min int,_vote_min int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o record; id uuid;
begin
  perform public._election_tick();
  select * into o from public.gov_offices where code=_office;
  if not found or not o.elected then raise exception 'That office is not elected.'; end if;
  if not (public._is_admin_pid(me) or public._office(me,'inec_chairman') or public._office(me,'president') or public._role_of(me,'inec')>=1) then
    raise exception 'Only INEC officials, the president or admins can open an election.'; end if;
  if exists(select 1 from public.civic_elections where office=_office and status in ('registration','voting')) then raise exception 'An election for this office is already running.'; end if;
  _reg_min:=greatest(1,least(_reg_min,1440)); _vote_min:=greatest(1,least(_vote_min,1440));
  insert into public.civic_elections(office,status,reg_ends,vote_ends,created_by)
    values(_office,'registration',now()+make_interval(mins=>_reg_min),now()+make_interval(mins=>_reg_min+_vote_min),me) returning civic_elections.id into id;
  perform public._announce(me,'Election announced: '||o.title,'Candidate registration is open for '||_reg_min||' minutes, then voting for '||_vote_min||' minutes. Register at your polling unit to vote.');
  return json_build_object('ok',true,'id',id);
end $$;

create or replace function public.election_list() returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  perform public._election_tick();
  return json_build_object('registered',(select exists(select 1 from public.voter_regs where player_id=me)),
    'fees',json_build_object('president',2000000,'mayor',1000000,'senator',500000),
    'elections',coalesce((select json_agg(json_build_object('id',e.id,'office',e.office,'title',o.title,'status',e.status,'reg_ends',e.reg_ends,'vote_ends',e.vote_ends,'result',e.result,'seats',o.seats,
      'voted',(select exists(select 1 from public.election_ballots b where b.election_id=e.id and b.voter_id=me)),
      'i_am_candidate',(select exists(select 1 from public.election_candidates c where c.election_id=e.id and c.player_id=me)),
      'candidates',coalesce((select json_agg(json_build_object('id',c.id,'name',public._rp_pname(c.player_id),'party',(select acronym from public.parties where id=c.party_id),'color',(select color from public.parties where id=c.party_id),'votes',c.votes) order by c.votes desc) from public.election_candidates c where c.election_id=e.id),'[]'::json)
      ) order by case e.status when 'voting' then 0 when 'registration' then 1 else 2 end, e.created_at desc)
      from public.civic_elections e join public.gov_offices o on o.code=e.office where e.status in ('registration','voting') or e.closed_at>now()-interval '1 day'),'[]'::json));
end $$;

create or replace function public.candidate_register(_election uuid,_use_party boolean) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record; fee bigint; pid uuid:=public._party_of(me); pf bigint;
begin
  perform public._rp_free(me);
  perform public._election_tick();
  select * into e from public.civic_elections where id=_election;
  if not found or e.status<>'registration' then raise exception 'Candidate registration is closed.'; end if;
  if exists(select 1 from public.election_candidates where election_id=_election and player_id=me) then raise exception 'You are already a candidate.'; end if;
  if e.office='president' and pid is null then raise exception 'Presidential candidates must belong to a party.'; end if;
  fee:=case e.office when 'president' then 2000000 when 'mayor' then 1000000 else 500000 end;
  if _use_party then
    if public._party_role(me) not in ('chairman','exco') then raise exception 'Only party leaders can use the party fund.'; end if;
    select fund into pf from public.parties where id=pid for update;
    if pf<fee then raise exception 'The party fund is not enough for the ₦% fee.', fee; end if;
    update public.parties set fund=fund-fee where id=pid;
    perform public._treasury_add(fee);
  else
    perform public._rp_pay_treasury(me,fee,'candidate_fee');
  end if;
  insert into public.election_candidates(election_id,player_id,party_id) values(_election,me,pid);
  return json_build_object('ok',true,'fee',fee);
end $$;

create or replace function public.election_vote(_election uuid,_candidate uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); e record; v record; u record; r bigint;
begin
  perform public._rp_free(me);
  perform public._election_tick();
  select * into e from public.civic_elections where id=_election;
  if not found or e.status<>'voting' then raise exception 'Voting is not open for this election.'; end if;
  select * into v from public.voter_regs where player_id=me;
  if not found then raise exception 'Register as a voter at a polling unit first.'; end if;
  select * into u from public.polling_units where id=v.unit_id;
  perform public._rp_need_at(me,u.slug,'polling unit you registered at ('||u.name||')');
  if not exists(select 1 from public.election_candidates where id=_candidate and election_id=_election) then raise exception 'Unknown candidate.'; end if;
  insert into public.election_ballots(election_id,voter_id,candidate_id,unit_id) values(_election,me,_candidate,v.unit_id);
  update public.election_candidates set votes=votes+1 where id=_candidate;
  r:=public._tre_take(1000);
  if r>0 then perform public._rp_credit(me,r); end if;
  return json_build_object('ok',true,'reward',r,'message','Your vote has been counted. Thank you for voting!');
exception when unique_violation then raise exception 'You have already voted in this election.';
end $$;

-- government -----------------------------------------------------------------
create or replace function public.gov_overview() returns json language plpgsql security definer stable set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return json_build_object(
    'treasury',(select balance from public.gov_treasury where id=1),
    'tax_rate',public._rp_policy('tax_rate',5),'fine_multiplier',public._rp_policy('fine_multiplier',100),'bail_multiplier',public._rp_policy('bail_multiplier',100),
    'free_health',public._rp_active('free_health'),'free_school',public._rp_active('free_school'),
    'offices',coalesce((select json_agg(json_build_object('code',o.code,'title',o.title,'rank',o.rank,'salary',o.salary,'elected',o.elected,'seats',o.seats,'appointed_by',o.appointed_by,
       'holders',coalesce((select json_agg(json_build_object('id',h.player_id,'name',public._rp_pname(h.player_id),'party',(select acronym from public.parties where id=h.party_id),'until',h.until)) from public.gov_holders h where h.office=o.code and (h.until is null or h.until>now())),'[]'::json)) order by o.rank desc) from public.gov_offices o),'[]'::json),
    'announcements',coalesce((select json_agg(a) from (select id,author_title,title,body,created_at from public.gov_announcements order by created_at desc limit 12) a),'[]'::json),
    'my_offices',coalesce((select json_agg(h.office) from public.gov_holders h where h.player_id=me and (h.until is null or h.until>now())),'[]'::json),
    'is_admin',public._is_admin_pid(me));
end $$;

create or replace function public.gov_announce(_title text,_body text) returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not exists(select 1 from public.gov_holders h where h.player_id=me and (h.until is null or h.until>now())) and not public._is_admin_pid(me) then
    raise exception 'Only government officials can make announcements.'; end if;
  perform public._rp_cd(me,'announce',60);
  if length(trim(coalesce(_title,'')))<3 or length(trim(coalesce(_body,'')))<3 then raise exception 'Write a title and a message.'; end if;
  perform public._announce(me,_title,_body);
end $$;

create or replace function public.pres_pardon(_target uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  if not public._office(me,'president') and not public._is_admin_pid(me) then raise exception 'Only the President can grant a pardon.'; end if;
  perform public._rp_cd(me,'pardon',3600);
  update public.players set jail_until=null, wanted_level=0 where id=_target;
  update public.rp_cases set status='dismissed',verdict='Presidential pardon',ruled_at=now() where defendant=_target and status in ('open','hearing');
  perform public._announce(me,'Presidential pardon',public._rp_pname(_target)||' has been granted a presidential pardon.');
  return json_build_object('ok',true);
end $$;

create or replace function public.pres_palliative(_each bigint) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); n int; cap bigint; each_amt bigint; paid bigint;
begin
  if not public._office(me,'president') and not public._is_admin_pid(me) then raise exception 'Only the President can approve palliatives.'; end if;
  perform public._rp_cd(me,'palliative',21600);
  each_amt:=greatest(1000,least(_each,50000));
  select count(*) into n from public.players where not is_banned and updated_at>now()-interval '7 days';
  if n=0 then raise exception 'There are no active citizens to pay.'; end if;
  paid:=public._tre_take(each_amt*n);
  if paid<=0 then raise exception 'The treasury is empty.'; end if;
  each_amt:=paid/n;
  update public.players set balance=balance+each_amt where not is_banned and updated_at>now()-interval '7 days';
  perform public._announce(me,'Palliative approved','Every active citizen received ₦'||each_amt||' from the treasury.');
  return json_build_object('ok',true,'each',each_amt,'citizens',n);
end $$;

create or replace function public.pres_grant(_target uuid,_amt bigint,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); paid bigint;
begin
  if not (public._office(me,'president') or public._office(me,'minister_finance') or public._is_admin_pid(me)) then raise exception 'Only the President or Finance Minister can approve grants.'; end if;
  if _target=me then raise exception 'You cannot grant money to yourself.'; end if;
  perform public._rp_cd(me,'grant',60);
  paid:=public._tre_take(greatest(1000,least(_amt,5000000)));
  if paid<=0 then raise exception 'The treasury is empty.'; end if;
  perform public._rp_credit(_target,paid);
  perform public._announce(me,'Treasury grant','₦'||paid||' granted to '||public._rp_pname(_target)||': '||left(coalesce(_note,'public service'),100));
  return json_build_object('ok',true,'paid',paid);
end $$;

create or replace function public.pres_set_policy(_key text,_val numeric) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); lo numeric; hi numeric;
begin
  if not (public._office(me,'president') or public._office(me,'minister_finance') or public._is_admin_pid(me)) then raise exception 'Only the President or Finance Minister can set policy.'; end if;
  if _key='tax_rate' then lo:=0; hi:=15; elsif _key in ('fine_multiplier','bail_multiplier') then lo:=50; hi:=200; else raise exception 'Unknown policy.'; end if;
  if _val<lo or _val>hi then raise exception 'Value must be between % and %.', lo, hi; end if;
  perform public._rp_cd(me,'policy',60);
  insert into public.gov_policy(key,val) values(_key,_val) on conflict(key) do update set val=excluded.val, until=null;
  perform public._announce(me,'Policy change',_key||' is now '||_val);
  return json_build_object('ok',true);
end $$;

create or replace function public.pres_appoint(_office text,_target uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); o record;
begin
  select * into o from public.gov_offices where code=_office;
  if not found or o.elected then raise exception 'That office is filled by election.'; end if;
  if not public._office(me,'president') and not public._is_admin_pid(me) then raise exception 'Only the President appoints to this office.'; end if;
  if not exists(select 1 from public.players where id=_target) then raise exception 'Player not found.'; end if;
  update public.gov_holders set until=now() where office=_office and (until is null or until>now());
  insert into public.gov_holders(office,player_id,party_id,until,source) values(_office,_target,public._party_of(_target),now()+make_interval(days=>o.term_days),'appointed');
  perform public._announce(me,o.title||' appointed',public._rp_pname(_target)||' has been appointed '||o.title||'.');
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_resign(_office text) returns void language plpgsql security definer set search_path='' as $$
begin
  update public.gov_holders set until=now() where office=_office and player_id=public._rp_me() and (until is null or until>now());
end $$;

create or replace function public.minister_action(_kind text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); n int;
begin
  if _kind='health_free_hour' then
    if not (public._office(me,'minister_health') or public._is_admin_pid(me)) then raise exception 'Only the Minister of Health can do this.'; end if;
    perform public._rp_cd(me,'min_health',10800);
    insert into public.gov_policy(key,val,until) values('free_health',1,now()+interval '1 hour') on conflict(key) do update set until=excluded.until, val=1;
    perform public._announce(me,'Free healthcare hour','All hospital services are free for the next hour.');
  elsif _kind='education_free_hour' then
    if not (public._office(me,'minister_education') or public._is_admin_pid(me)) then raise exception 'Only the Minister of Education can do this.'; end if;
    perform public._rp_cd(me,'min_edu',10800);
    insert into public.gov_policy(key,val,until) values('free_school',1,now()+interval '1 hour') on conflict(key) do update set until=excluded.until, val=1;
    perform public._announce(me,'Free school hour','Classes and library are free for the next hour.');
  elsif _kind='police_amnesty' then
    if not (public._office(me,'minister_police') or public._is_admin_pid(me)) then raise exception 'Only the Minister of Police Affairs can do this.'; end if;
    perform public._rp_cd(me,'min_police',10800);
    update public.players set wanted_level=0 where coalesce(wanted_level,0) between 1 and 2;
    get diagnostics n=row_count;
    perform public._announce(me,'Police amnesty','Minor offenders (wanted level 1-2) have been cleared.');
  else raise exception 'Unknown ministerial action.'; end if;
  return json_build_object('ok',true);
end $$;

-- lock down -------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['parties','party_members','polling_units','voter_regs','civic_elections','election_candidates','election_ballots','gov_announcements'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from anon, authenticated',t);
  end loop;
end $$;
do $$ declare f text; begin
  foreach f in array array['player_search(text)','party_list()','party_members_list(uuid)','party_create(text,text,text,text)','party_join(uuid)','party_leave()','party_set_role(uuid,text)','party_kick(uuid)',
   'party_donate(bigint)','party_pay(uuid,bigint)','polling_units_list()','voter_register(int)','election_open(text,int,int)','election_list()','candidate_register(uuid,boolean)',
   'election_vote(uuid,uuid)','gov_overview()','gov_announce(text,text)','pres_pardon(uuid)','pres_palliative(bigint)','pres_grant(uuid,bigint,text)','pres_set_policy(text,numeric)',
   'pres_appoint(text,uuid)','gov_resign(text)','minister_action(text)'] loop
    execute format('revoke all on function public.%s from public, anon',f);
    execute format('grant execute on function public.%s to authenticated',f);
  end loop;
  foreach f in array array['_party_of(uuid)','_party_role(uuid)','_top_title(uuid)','_tre_take(bigint)','_announce(uuid,text,text)','_election_tick()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated',f);
  end loop;
end $$;
