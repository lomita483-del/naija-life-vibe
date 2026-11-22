-- Government administration, part B: projects, procurement, contractors, world sites
create table if not exists public.gov_categories(code text primary key,label text not null,ministry text not null references public.gov_ministries(code),base_cost bigint not null,site_kind text not null check(site_kind in ('road','plot')),build_min int not null);
insert into public.gov_categories(code,label,ministry,base_cost,site_kind,build_min) values
 ('road_construction','Road construction','works',1200000,'road',60),('bridge','Bridge construction','works',3000000,'road',90),
 ('hospital','Hospital construction','health',4500000,'plot',120),('university','University development','education',4000000,'plot',120),
 ('school','School construction','education',1800000,'plot',90),('housing','Housing estate','housing',3500000,'plot',120),
 ('park','Public park','environment',900000,'plot',45),('sports','Sports complex','youth',3000000,'plot',90),
 ('govt_building','Government building','works',2500000,'plot',90),('electricity','Electricity infrastructure','works',1500000,'plot',60),
 ('water','Water infrastructure','works',1600000,'plot',60),('terminal','Public transport terminal','transport',2200000,'plot',75),
 ('market','Market','commerce',1400000,'plot',60),('recreation','Recreational facility','youth',1000000,'plot',45),
 ('environment','Environmental improvement','environment',700000,'plot',45)
on conflict(code) do nothing;

create table if not exists public.gov_sites(code text primary key,kind text not null check(kind in ('road','plot')),label text not null,x numeric not null default 0,z numeric not null default 0,yaw numeric not null default 0,road_idx int);
insert into public.gov_sites(code,kind,label,x,z,road_idx) values
 ('plot-1','plot','North-west lot',-188,-28,null),('plot-2','plot','Central south lot',-20,200,null),('plot-3','plot','Harbour lot',136,-184,null),
 ('plot-4','plot','Ridge lot',220,-244,null),('plot-5','plot','Northern lot',292,-256,null),('plot-6','plot','Garden lot',328,-184,null),
 ('plot-7','plot','South market lot',352,272,null),('plot-8','plot','Eastern lot',424,272,null),('plot-9','plot','Lakeside lot',448,-4,null),
 ('plot-10','plot','Southern bay lot',448,344,null),('plot-11','plot','Hillside lot',496,-148,null),('plot-12','plot','Riverside lot',508,-76,null),
 ('plot-13','plot','Eastgate lot',520,-4,null),('plot-14','plot','Seaview lot',-92,356,null),('plot-15','plot','Southern lot',280,368,null),('plot-16','plot','Bay lot',376,344,null),
 ('road-219','road','Main arterial (west)',0,0,219),('road-234','road','Coastal street',0,0,234),('road-244','road','Northern street',0,0,244),('road-239','road','Eastern street',0,0,239),
 ('road-0','road','Old Town street',0,0,0),('road-7','road','Market street',0,0,7),('road-47','road','Harbour street',0,0,47),('road-22','road','Central arterial',0,0,22),
 ('road-243','road','Ridge street',0,0,243),('road-148','road','Park street',0,0,148),('road-232','road','Garden street',0,0,232),('road-233','road','Station street',0,0,233),
 ('road-249','road','East bridge',0,0,249),('road-251','road','South bridge',0,0,251),('road-152','road','Highway link',0,0,152),('road-191','road','Highway spur',0,0,191)
on conflict(code) do nothing;

create table if not exists public.gov_projects(id uuid primary key default gen_random_uuid(),ref text unique not null,ministry text not null references public.gov_ministries(code),category text not null references public.gov_categories(code),title text not null,description text not null default '',site text not null references public.gov_sites(code),scale int not null default 1 check(scale between 1 and 3),est_cost bigint not null,
 status text not null default 'proposed' check(status in ('proposed','finance_cleared','approved','tendering','contracted','in_progress','inspection','commissioned','rejected','cancelled')),
 proposer uuid references public.players(id) on delete set null,finance_by uuid,approved_by uuid,contractor uuid references public.players(id) on delete set null,company text,contract_amount bigint,paid bigint not null default 0,progress int not null default 0,deadline_at timestamptz,created_at timestamptz not null default now(),commissioned_at timestamptz,note text);
create unique index if not exists gov_projects_site on public.gov_projects(site) where status not in ('rejected','cancelled');
create table if not exists public.gov_companies(owner uuid primary key references public.players(id) on delete cascade,name text unique not null,reg_no text unique not null,at timestamptz not null default now());
create table if not exists public.gov_tenders(id uuid primary key default gen_random_uuid(),project uuid unique not null references public.gov_projects(id) on delete cascade,status text not null default 'open' check(status in ('open','awarded','cancelled')),closes_at timestamptz not null,created_by uuid,created_at timestamptz not null default now());
create table if not exists public.gov_bids(id uuid primary key default gen_random_uuid(),tender uuid not null references public.gov_tenders(id) on delete cascade,bidder uuid not null references public.players(id) on delete cascade,company text not null,quote bigint not null check(quote>0),note text,at timestamptz not null default now(),unique(tender,bidder));
create table if not exists public.gov_invoices(id uuid primary key default gen_random_uuid(),ref text unique not null,project uuid not null references public.gov_projects(id) on delete cascade,milestone int not null check(milestone in (25,50,75,100)),amount bigint not null,status text not null default 'pending' check(status in ('pending','paid')),submitted_at timestamptz not null default now(),paid_at timestamptz,paid_ref text,penalty bigint not null default 0,unique(project,milestone));

create or replace function public._gov_avail(_m text) returns bigint language sql stable security definer set search_path='' as $$ select budget-spent-reserved from public.gov_ministries where code=_m $$;

create or replace function public.gov_company_register(_name text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); rn text;
begin
  perform public._rp_free(me);
  if public._gov_official(me) or exists(select 1 from public.gov_employees where player_id=me and status='active') then return public._gov_deny(me,'company','Government officials and employees cannot register contractor companies.'); end if;
  if length(trim(coalesce(_name,'')))<4 then raise exception 'Give the company a name (4+ characters).'; end if;
  if exists(select 1 from public.gov_companies where owner=me) then raise exception 'You already own a registered company.'; end if;
  perform public._rp_pay_treasury(me,50000,'company_registration');
  rn:='RC-'||lpad(nextval('public.gov_ref_seq')::text,6,'0');
  begin insert into public.gov_companies(owner,name,reg_no) values(me,left(trim(_name),60),rn); exception when unique_violation then raise exception 'That company name is taken.'; end;
  return json_build_object('ok',true,'reg_no',rn,'message','Company registered (fee ₦50,000).');
end $$;

create or replace function public.gov_project_propose(_category text,_title text,_desc text,_site text,_scale int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); c record; s record; pid uuid; rf text; sc int:=greatest(1,least(coalesce(_scale,1),3));
begin
  select * into c from public.gov_categories where code=_category;
  if not found then return public._gov_deny(me,'project','Unknown project category.'); end if;
  if not public._gov_ok(me,public._gov_min(me,c.ministry),'project propose') then return public._gov_deny(me,'project propose','Only the Commissioner of '||(select name from public.gov_ministries where code=c.ministry)||' can propose this kind of project.'); end if;
  select * into s from public.gov_sites where code=_site;
  if not found or s.kind<>c.site_kind then return public._gov_deny(me,'project','Choose a '||c.site_kind||' site for this category.'); end if;
  if exists(select 1 from public.gov_projects where site=_site and status not in ('rejected','cancelled')) then return public._gov_deny(me,'project','That site already has a project.'); end if;
  if length(trim(coalesce(_title,'')))<4 then return public._gov_deny(me,'project','Give the project a title.'); end if;
  rf:=public._gov_ref('PRJ');
  insert into public.gov_projects(ref,ministry,category,title,description,site,scale,est_cost,proposer) values(rf,c.ministry,_category,left(trim(_title),80),left(coalesce(_desc,''),400),_site,sc,c.base_cost*sc,me) returning id into pid;
  perform public._gov_audit(me,'PROJECT PROPOSE',rf,jsonb_build_object('cost',c.base_cost*sc,'site',_site));
  return json_build_object('ok',true,'id',pid,'ref',rf,'est_cost',c.base_cost*sc);
end $$;

create or replace function public.gov_project_finance(_id uuid,_ok boolean,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record;
begin
  select * into p from public.gov_projects where id=_id for update;
  if not found or p.status<>'proposed' then return public._gov_deny(me,'project finance','That project is not awaiting finance review.'); end if;
  if not public._gov_ok(me,public._gov_min(me,'finance'),'project finance') then return public._gov_deny(me,'project finance','Only the Finance Commissioner reviews project costs.'); end if;
  if p.proposer=me then return public._gov_deny(me,'project finance','You cannot review a project you proposed.'); end if;
  if _ok and public._gov_avail(p.ministry)<p.est_cost then return public._gov_deny(me,'project finance','The ministry has only ₦'||greatest(public._gov_avail(p.ministry),0)||' of unspent budget; the project costs ₦'||p.est_cost||'.'); end if;
  update public.gov_projects set status=case when _ok then 'finance_cleared' else 'rejected' end,finance_by=me,note=left(_note,200) where id=_id;
  perform public._gov_audit(me,'PROJECT FINANCE '||case when _ok then 'CLEARED' else 'REJECTED' end,p.ref,'{}');
  perform public._gov_note(p.proposer,'Project '||case when _ok then 'cleared by Finance' else 'rejected by Finance' end,p.title);
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_project_approve(_id uuid,_ok boolean,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; rf text;
begin
  select * into p from public.gov_projects where id=_id for update;
  if not found or p.status<>'finance_cleared' then return public._gov_deny(me,'project approve','Finance must clear the project first.'); end if;
  if not public._gov_ok(me,public._gov_exec(me),'project approve') then return public._gov_deny(me,'project approve','Only the Governor approves projects.'); end if;
  if p.proposer=me or p.finance_by=me then return public._gov_deny(me,'project approve','The approver must be different from the proposer and the finance reviewer.'); end if;
  if _ok then
    if public._gov_avail(p.ministry)<p.est_cost then return public._gov_deny(me,'project approve','The ministry budget no longer covers this project.'); end if;
    update public.gov_ministries set reserved=reserved+p.est_cost where code=p.ministry;
    update public.gov_projects set status='approved',approved_by=me,note=left(_note,200) where id=_id;
    rf:=public._gov_doc('project_approval','Project approval: '||p.title,'Project '||p.ref||' approved with a budget of ₦'||p.est_cost||'.',p.proposer,me,true);
    perform public._announce(me,'Project approved: '||p.title,'The government approved a ₦'||p.est_cost||' project. Contractors can expect a tender.');
  else update public.gov_projects set status='rejected',approved_by=me,note=left(_note,200) where id=_id; end if;
  perform public._gov_audit(me,'PROJECT '||case when _ok then 'APPROVE' else 'REJECT' end,p.ref,'{}');
  perform public._gov_note(p.proposer,'Project '||case when _ok then 'approved' else 'rejected' end,p.title);
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_tender_open(_id uuid,_mins int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record;
begin
  select * into p from public.gov_projects where id=_id for update;
  if not found or p.status<>'approved' then return public._gov_deny(me,'tender','The project must be approved first.'); end if;
  if not public._gov_ok(me,public._gov_may(me,p.ministry),'tender open') then return public._gov_deny(me,'tender','Only that ministry''s Commissioner or the Governor can publish tenders.'); end if;
  insert into public.gov_tenders(project,closes_at,created_by) values(_id,now()+make_interval(mins=>greatest(1,least(coalesce(_mins,60),2880))),me);
  update public.gov_projects set status='tendering' where id=_id;
  perform public._announce(me,'Tender: '||p.title,'Registered contractors may now bid for '||p.title||' (estimate ₦'||p.est_cost||').');
  perform public._gov_audit(me,'TENDER OPEN',p.ref,'{}');
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_bid(_project uuid,_quote bigint,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; t record; co record;
begin
  select * into co from public.gov_companies where owner=me; if not found then raise exception 'Register a contractor company first.'; end if;
  if public._gov_official(me) or exists(select 1 from public.gov_employees where player_id=me and status='active') then return public._gov_deny(me,'bid','Government officials and employees cannot bid for government contracts.'); end if;
  select * into p from public.gov_projects where id=_project; select * into t from public.gov_tenders where project=_project and status='open';
  if p.id is null or t.id is null or t.closes_at<=now() then raise exception 'That tender is closed.'; end if;
  if me in (p.proposer,p.finance_by,p.approved_by) then return public._gov_deny(me,'bid','You were involved in this project and cannot bid.'); end if;
  if _quote>p.est_cost or _quote<p.est_cost/2 then raise exception 'Quote must be between ₦% and ₦%.',p.est_cost/2,p.est_cost; end if;
  begin insert into public.gov_bids(tender,bidder,company,quote,note) values(t.id,me,co.name,_quote,left(_note,200)); exception when unique_violation then raise exception 'You already bid on this tender.'; end;
  perform public._gov_audit(me,'BID',p.ref,jsonb_build_object('quote',_quote));
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_tender_award(_project uuid,_bid uuid,_why text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; t record; b record; low bigint; cat record; rf text;
begin
  select * into p from public.gov_projects where id=_project for update; select * into t from public.gov_tenders where project=_project and status='open' for update; select * into b from public.gov_bids where id=_bid and tender=t.id;
  if p.id is null or t.id is null or b.id is null then return public._gov_deny(me,'award','Tender or bid not found.'); end if;
  if not public._gov_ok(me,public._gov_may(me,p.ministry),'tender award') then return public._gov_deny(me,'award','Only that ministry''s Commissioner or the Governor can award contracts.'); end if;
  if t.closes_at>now() then return public._gov_deny(me,'award','The tender is still open for bids.'); end if;
  if b.bidder=me or b.bidder in (p.proposer,p.finance_by,p.approved_by) or public._gov_official(b.bidder) then return public._gov_deny(me,'award','Conflict of interest: that bidder is connected to this project or holds office.'); end if;
  select min(quote) into low from public.gov_bids where tender=t.id;
  if b.quote>low and length(trim(coalesce(_why,'')))<15 then return public._gov_deny(me,'award','Not the lowest bid: record a justification (15+ characters).'); end if;
  select * into cat from public.gov_categories where code=p.category;
  update public.gov_ministries set reserved=reserved-(p.est_cost-b.quote) where code=p.ministry;
  update public.gov_tenders set status='awarded' where id=t.id;
  update public.gov_projects set status='contracted',contractor=b.bidder,company=b.company,contract_amount=b.quote,deadline_at=now()+make_interval(mins=>cat.build_min) where id=_project;
  rf:=public._gov_doc('contract','Contract: '||p.title,'Contract for '||p.title||' awarded to '||b.company||' at ₦'||b.quote||'. Deadline '||cat.build_min||' minutes; late completion is penalised.',b.bidder,me,true);
  perform public._gov_note(b.bidder,'Contract awarded','You won '||p.title||'. Do the work from the Government app (contract '||rf||').');
  perform public._announce(me,'Contract awarded: '||p.title,'Awarded to '||b.company||' for ₦'||b.quote||'.');
  perform public._gov_audit(me,'TENDER AWARD',p.ref,jsonb_build_object('bid',_bid,'quote',b.quote,'why',left(_why,150)));
  return json_build_object('ok',true,'ref',rf);
end $$;

create or replace function public.gov_project_work(_id uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; np int; en int;
begin
  perform public._rp_free(me);
  select * into p from public.gov_projects where id=_id for update;
  if not found or p.contractor is distinct from me or p.status not in ('contracted','in_progress') then raise exception 'You are not the active contractor on this project.'; end if;
  select energy into en from public.players where id=me; if coalesce(en,0)<5 then raise exception 'You are too tired to work. Rest first.'; end if;
  perform public._rp_cd(me,'proj_work',40);
  update public.players set energy=greatest(0,energy-4) where id=me;
  np:=least(100,p.progress+10);
  update public.gov_projects set progress=np,status=case when np>=100 then 'inspection' else 'in_progress' end where id=_id;
  if np>=100 then perform public._gov_note(p.proposer,'Project ready for inspection',p.title); end if;
  return json_build_object('ok',true,'progress',np);
end $$;

create or replace function public.gov_project_inspect(_id uuid,_pass boolean,_note text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; rf text;
begin
  select * into p from public.gov_projects where id=_id for update;
  if not found or p.status<>'inspection' then return public._gov_deny(me,'inspect','The project is not awaiting inspection.'); end if;
  if not public._gov_ok(me,exists(select 1 from public.gov_employees where player_id=me and status='active' and position='project_inspector') or public._gov_min(me,'works'),'inspect') then return public._gov_deny(me,'inspect','Only Project Inspectors or the Works Commissioner can inspect.'); end if;
  if me in (p.proposer,p.contractor) then return public._gov_deny(me,'inspect','You cannot inspect a project you proposed or built.'); end if;
  if _pass then
    update public.gov_projects set status='commissioned',commissioned_at=now(),note=left(_note,200) where id=_id;
    rf:=public._gov_doc('commissioning_certificate','Commissioned: '||p.title,'Project '||p.ref||' inspected and commissioned. It is now open to citizens.',p.contractor,me,true);
    perform public._announce(me,'Project commissioned: '||p.title,'The project passed government inspection and is now open to the public.');
  else update public.gov_projects set status='in_progress',progress=70,note=left(_note,200) where id=_id; end if;
  perform public._gov_note(p.contractor,'Inspection '||case when _pass then 'passed' else 'failed' end,p.title||case when _pass then '. You can now invoice the final payment.' else '. Fix the defects and finish the work.' end);
  perform public._gov_audit(me,'INSPECT '||case when _pass then 'PASS' else 'FAIL' end,p.ref,'{}');
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_invoice_submit(_id uuid,_milestone int) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; rf text:=public._gov_ref('INV');
begin
  select * into p from public.gov_projects where id=_id;
  if not found or p.contractor is distinct from me then raise exception 'Not your contract.'; end if;
  if _milestone not in (25,50,75,100) then raise exception 'Milestone must be 25, 50, 75 or 100.'; end if;
  if _milestone<100 and p.progress<_milestone then raise exception 'Work is only % percent complete.',p.progress; end if;
  if _milestone=100 and p.status<>'commissioned' then raise exception 'The final invoice is payable after inspection passes.'; end if;
  begin insert into public.gov_invoices(ref,project,milestone,amount) values(rf,_id,_milestone,p.contract_amount/4); exception when unique_violation then raise exception 'That milestone was already invoiced.'; end;
  return json_build_object('ok',true,'ref',rf);
end $$;

create or replace function public.gov_invoice_pay(_invoice uuid) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); i record; p record; pen bigint:=0; od int; tx text;
begin
  select * into i from public.gov_invoices where id=_invoice for update;
  if not found then return public._gov_deny(me,'pay','Invoice not found.'); end if;
  if i.status<>'pending' then return public._gov_deny(me,'pay','That invoice is already paid.'); end if;
  select * into p from public.gov_projects where id=i.project;
  if not public._gov_ok(me,public._gov_min(me,'finance') or public._gov_exec(me),'invoice pay') then return public._gov_deny(me,'pay','Only Finance or the Governor can pay contractors.'); end if;
  if me in (p.contractor,p.proposer) then return public._gov_deny(me,'pay','You cannot pay an invoice on your own project.'); end if;
  if i.milestone=100 and p.deadline_at is not null and p.commissioned_at>p.deadline_at then
    od:=ceil(extract(epoch from p.commissioned_at-p.deadline_at)/600.0)::int; pen:=round(i.amount*least(20,od)/100.0);
  end if;
  tx:=public._gov_spend(p.ministry,i.amount-pen,'contractor_payment',p.contractor,p.id,'Invoice '||i.ref,me,true);
  if pen>0 then update public.gov_ministries set reserved=reserved-pen where code=p.ministry; end if;
  update public.gov_invoices set status='paid',paid_at=now(),paid_ref=tx,penalty=pen where id=_invoice;
  update public.gov_projects set paid=paid+i.amount where id=p.id;
  perform public._gov_note(p.contractor,'Payment received','₦'||(i.amount-pen)||' paid for '||p.title||case when pen>0 then ' (late penalty ₦'||pen||')' else '' end||'. Ref '||tx);
  perform public._gov_audit(me,'INVOICE PAID',tx,jsonb_build_object('project',p.ref,'amount',i.amount,'penalty',pen));
  return json_build_object('ok',true,'ref',tx,'penalty',pen);
end $$;

create or replace function public.gov_project_cancel(_id uuid,_reason text) returns json language plpgsql security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record; held bigint;
begin
  select * into p from public.gov_projects where id=_id for update;
  if not found or p.status in ('commissioned','rejected','cancelled') then return public._gov_deny(me,'cancel','That project cannot be cancelled.'); end if;
  if not public._gov_ok(me,public._gov_exec(me),'project cancel') then return public._gov_deny(me,'cancel','Only the Governor can cancel projects.'); end if;
  if length(trim(coalesce(_reason,'')))<10 then return public._gov_deny(me,'cancel','Give a reason (10+ characters).'); end if;
  held:=case when p.status in ('approved','tendering') then p.est_cost when p.status in ('contracted','in_progress','inspection') then coalesce(p.contract_amount,p.est_cost)-p.paid else 0 end;
  if held>0 then update public.gov_ministries set reserved=greatest(0,reserved-held) where code=p.ministry; end if;
  update public.gov_tenders set status='cancelled' where project=_id and status='open';
  update public.gov_projects set status='cancelled',note=left(_reason,200) where id=_id;
  perform public._gov_audit(me,'PROJECT CANCEL',p.ref,jsonb_build_object('reason',left(_reason,150)));
  return json_build_object('ok',true);
end $$;

create or replace function public.gov_projects_list() returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me();
begin
  return coalesce((select json_agg(x) from (select p.id,p.ref,p.ministry,p.category,(select label from public.gov_categories where code=p.category) category_label,p.title,p.description,p.site,(select label from public.gov_sites where code=p.site) site_label,p.est_cost,p.status,p.progress,p.company,p.contract_amount,p.paid,p.deadline_at,p.created_at,(p.contractor=me) mine_contract,(p.proposer=me) mine_proposal,
    (select json_build_object('id',t.id,'closes_at',t.closes_at,'bids',(select count(*) from public.gov_bids b where b.tender=t.id),'status',t.status,'my_bid',(select quote from public.gov_bids b where b.tender=t.id and b.bidder=me)) from public.gov_tenders t where t.project=p.id) tender,
    (select coalesce(json_agg(json_build_object('milestone',i.milestone,'amount',i.amount,'status',i.status,'id',i.id)),'[]'::json) from public.gov_invoices i where i.project=p.id and (p.contractor=me or public._gov_min(me,'finance') or public._gov_exec(me) or public._is_admin_pid(me))) invoices
    from public.gov_projects p order by p.created_at desc limit 60) x),'[]'::json);
end $$;
create or replace function public.gov_bids_list(_project uuid) returns json language plpgsql stable security definer set search_path='' as $$
declare me uuid:=public._rp_me(); p record;
begin
  select * into p from public.gov_projects where id=_project;
  if p.id is null or not (public._gov_may(me,p.ministry) or public._is_admin_pid(me) or public._gov_audit_reader(me)) then return '[]'::json; end if;
  return coalesce((select json_agg(json_build_object('id',b.id,'company',b.company,'quote',b.quote,'note',b.note,'at',b.at) order by b.quote) from public.gov_bids b join public.gov_tenders t on t.id=b.tender where t.project=_project),'[]'::json);
end $$;
create or replace function public.gov_sites_free(_category text) returns json language sql stable security definer set search_path='' as $$
 select coalesce(json_agg(json_build_object('code',s.code,'label',s.label) order by s.code),'[]'::json) from public.gov_sites s join public.gov_categories c on c.site_kind=s.kind where c.code=_category and not exists(select 1 from public.gov_projects p where p.site=s.code and p.status not in ('rejected','cancelled')) $$;
create or replace function public.gov_world_sites() returns json language sql stable security definer set search_path='' as $$
 select coalesce(json_agg(json_build_object('code',s.code,'kind',s.kind,'x',s.x,'z',s.z,'yaw',s.yaw,'road',s.road_idx,'category',p.category,'status',p.status,'progress',p.progress,'title',p.title)),'[]'::json)
 from public.gov_projects p join public.gov_sites s on s.code=p.site where p.status in ('contracted','in_progress','inspection','commissioned') $$;

do $$ declare t text; begin foreach t in array array['gov_categories','gov_sites','gov_projects','gov_companies','gov_tenders','gov_bids','gov_invoices'] loop
  execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from anon, authenticated',t); end loop; end $$;
grant execute on function public.gov_company_register(text),public.gov_project_propose(text,text,text,text,int),public.gov_project_finance(uuid,boolean,text),public.gov_project_approve(uuid,boolean,text),public.gov_tender_open(uuid,int),public.gov_bid(uuid,bigint,text),public.gov_tender_award(uuid,uuid,text),public.gov_project_work(uuid),public.gov_project_inspect(uuid,boolean,text),public.gov_invoice_submit(uuid,int),public.gov_invoice_pay(uuid),public.gov_project_cancel(uuid,text),public.gov_projects_list(),public.gov_bids_list(uuid),public.gov_sites_free(text),public.gov_world_sites() to authenticated;
grant execute on function public.gov_world_sites() to anon;
