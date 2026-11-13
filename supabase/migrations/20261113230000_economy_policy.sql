-- City economy policy: tax rates set by the president / finance minister / admins, collected into the government treasury.
create table if not exists public.economy_policy (
  id int primary key default 1 check (id=1),
  income_tax numeric not null default 5 check (income_tax between 0 and 30),
  business_tax numeric not null default 10 check (business_tax between 0 and 40),
  sales_tax numeric not null default 7.5 check (sales_tax between 0 and 25),
  updated_by uuid references public.players(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.economy_policy(id) values (1) on conflict do nothing;
create table if not exists public.economy_tax_ledger (
  id bigserial primary key,
  kind text not null check (kind in ('income','business','sales')),
  amount bigint not null check (amount>=0),
  created_at timestamptz not null default now()
);
create index if not exists economy_tax_ledger_kind_idx on public.economy_tax_ledger(kind, created_at desc);
alter table public.economy_policy enable row level security;
alter table public.economy_tax_ledger enable row level security;

create or replace function public._tax_collect(_kind text, _amt bigint) returns void language plpgsql security definer set search_path='' as $f$
begin
  if _amt is null or _amt<=0 then return; end if;
  perform public._treasury_add(_amt);
  insert into public.economy_tax_ledger(kind,amount) values(_kind,_amt);
end $f$;

create or replace function public._can_set_economy(_pid uuid) returns boolean language sql stable security definer set search_path='' as $f$
  select public._is_admin_pid(_pid) or public._office(_pid,'president') or public._office(_pid,'minister_finance') $f$;

create or replace function public.economy_policy_get() returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me(); p public.economy_policy; tb bigint; r json;
begin
  select * into p from public.economy_policy where id=1;
  select balance into tb from public.gov_treasury where id=1;
  select json_build_object(
    'income_tax',p.income_tax,'business_tax',p.business_tax,'sales_tax',p.sales_tax,
    'treasury',coalesce(tb,0),'can_edit',coalesce(public._can_set_economy(me),false),
    'collected',coalesce((select json_object_agg(k,t) from (select kind k, sum(amount) t from public.economy_tax_ledger group by kind) x),'{}'::json),
    'collected_7d',coalesce((select sum(amount) from public.economy_tax_ledger where created_at>now()-interval '7 days'),0),
    'updated_at',p.updated_at,
    'set_by',(select coalesce(display_name,username) from public.players where id=p.updated_by)) into r;
  return r;
end $f$;

create or replace function public.economy_policy_set(_income numeric, _business numeric, _sales numeric) returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me();
begin
  if me is null or not public._can_set_economy(me) then raise exception 'Only the president, the finance minister or an admin can change taxes.'; end if;
  if _income<0 or _income>30 then raise exception 'Income tax must be between 0%% and 30%%.'; end if;
  if _business<0 or _business>40 then raise exception 'Business tax must be between 0%% and 40%%.'; end if;
  if _sales<0 or _sales>25 then raise exception 'Sales tax must be between 0%% and 25%%.'; end if;
  update public.economy_policy set income_tax=round(_income,1),business_tax=round(_business,1),sales_tax=round(_sales,1),updated_by=me,updated_at=now() where id=1;
  perform public._announce(me,'New tax rates','Income tax '||round(_income,1)||'%, business tax '||round(_business,1)||'%, sales tax '||round(_sales,1)||'%.');
  return public.economy_policy_get();
end $f$;

create or replace function public.economy_treasury_grant(_username text, _amount bigint, _reason text default '') returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me(); tb bigint; pid uuid; uid uuid;
begin
  if me is null or not public._can_set_economy(me) then raise exception 'Only the president, the finance minister or an admin can spend the treasury.'; end if;
  if _amount is null or _amount<=0 then raise exception 'Enter an amount.'; end if;
  select balance into tb from public.gov_treasury where id=1 for update;
  if _amount>coalesce(tb,0) then raise exception 'The treasury only holds ₦%.', coalesce(tb,0); end if;
  if _amount>greatest(100000, floor(coalesce(tb,0)*0.1)) then raise exception 'A single grant cannot exceed 10%% of the treasury (min ₦100,000).'; end if;
  select id,user_id into pid,uid from public.players where lower(username)=lower(_username);
  if pid is null then raise exception 'No player with that username.'; end if;
  update public.gov_treasury set balance=balance-_amount where id=1;
  perform public._credit(pid,uid,_amount,'government_grant',json_build_object('reason',left(coalesce(_reason,''),120))::jsonb);
  perform public._announce(me,'Treasury grant','₦'||_amount||' granted to '||_username||coalesce(' — '||nullif(left(_reason,120),''),''));
  return public.economy_policy_get();
end $f$;

revoke all on function public.economy_policy_get(), public.economy_policy_set(numeric,numeric,numeric), public.economy_treasury_grant(text,bigint,text), public._tax_collect(text,bigint), public._can_set_economy(uuid) from public, anon;
grant execute on function public.economy_policy_get(), public.economy_policy_set(numeric,numeric,numeric), public.economy_treasury_grant(text,bigint,text) to authenticated;

-- Income tax on shift pay
create or replace function public.lagos_job_end_shift(_early boolean default false)
returns json language plpgsql security definer set search_path='' as $function$
declare pid uuid; s public.player_job_shifts; j public.player_jobs; p public.players; elapsed integer; gross bigint; tax bigint; earned bigint; home_name text; origin_city text; home_city text; dest uuid; rate numeric;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 select * into s from public.player_job_shifts where player_id=pid and status='working' order by started_at desc limit 1 for update;
 if s.player_id is null then raise exception 'No active shift to close.'; end if;
 elapsed:=greatest(0,least(1800,floor(extract(epoch from (now()-s.started_at)))::int));
 if not _early and elapsed<1800 then raise exception 'Your 30-minute shift is not complete yet.'; end if;
 select * into j from public.player_jobs where player_id=pid;
 select * into p from public.players where id=pid for update;
 select income_tax into rate from public.economy_policy where id=1;
 gross:=floor(coalesce(j.base_pay,0)*elapsed/1800.0)::bigint;
 tax:=floor(gross*coalesce(rate,0)/100.0)::bigint; earned:=gross-tax;
 dest:=p.location_id;
 if s.home_location_id is not null then
  select coalesce(city_id,'oasis') into home_city from public.locations where id=s.home_location_id;
  select coalesce(city_id,'oasis') into origin_city from public.locations where id=p.location_id;
  if home_city is not distinct from origin_city then dest:=s.home_location_id; end if;
 end if;
 update public.players set balance=balance+earned,location_id=dest,updated_at=now() where id=pid;
 perform public._tax_collect('income',tax);
 update public.player_job_shifts set ended_at=now(),seconds_worked=case when id=s.id then elapsed else 0 end,payout=case when id=s.id then earned else 0 end,status=case when id=s.id and elapsed>=1800 then 'completed' else 'left_early' end where player_id=pid and status='working';
 update public.player_jobs set last_worked_on=(now() at time zone 'Africa/Lagos')::date where player_id=pid;
 select name into home_name from public.locations where id=dest;
 return json_build_object('ended',true,'seconds_worked',elapsed,'payout',earned,'gross',gross,'tax',tax,'full_pay',j.base_pay,'returned_home',dest,'home_name',home_name,'cross_city_return',false,'return_terminal_name',null,'status',case when elapsed>=1800 then 'completed' else 'left_early' end);
end $function$;

-- Business tax from the policy (accounting graduates pay half the rate); tax goes to the treasury
create or replace function public.company_collect() returns json language plpgsql security definer set search_path='' as $function$
declare me record; c public.companies; v_members int; v_gross bigint; v_tax numeric; v_net bigint; m record; v_paid bigint:=0; v_grad boolean; v_rate numeric;
begin
  select * into me from public._uni_player(false);
  select * into c from public.companies where owner_id=me.pid for update;
  if not found then raise exception 'Only the owner can collect revenue.'; end if;
  if c.last_collect>now()-interval '6 hours' then raise exception 'Revenue is not ready yet.'; end if;
  select count(*) into v_members from public.company_members where company_id=c.id and status='active';
  select exists(select 1 from public.university_students us where us.player_id=me.pid and us.status='graduated' and us.major='ACC') into v_grad;
  select business_tax into v_rate from public.economy_policy where id=1;
  v_tax:=coalesce(v_rate,10)/100.0*(case when v_grad then 0.5 else 1 end);
  v_gross:=c.level*5000+v_members*2000; v_net:=round(v_gross*(1-v_tax));
  update public.companies set funds=funds+v_net,last_collect=now() where id=c.id;
  perform public._tax_collect('business',v_gross-v_net);
  for m in select cm.player_id,cm.salary,p.user_id from public.company_members cm join public.players p on p.id=cm.player_id where cm.company_id=c.id and cm.status='active' and cm.salary>0 loop
    update public.companies set funds=funds-m.salary where id=c.id and funds>=m.salary;
    if found then perform public._credit(m.player_id,m.user_id,m.salary,'company_salary',json_build_object('company',c.name)::jsonb); v_paid:=v_paid+m.salary; end if;
  end loop;
  return json_build_object('ok',true,'gross',v_gross,'tax',v_gross-v_net,'net',v_net,'salaries_paid',v_paid);
end $function$;

-- Sales tax on furniture / store purchases
create or replace function public.furniture_buy(_item text) returns json language plpgsql security definer set search_path='' as $f$
declare me uuid:=public._unit_me(); c public.furniture_catalog; fid uuid; v_rate numeric; v_tax bigint;
begin
  if me is null then raise exception 'Sign in first.'; end if;
  select * into c from public.furniture_catalog where id=_item and enabled;
  if not found then raise exception 'That item is not available.'; end if;
  select sales_tax into v_rate from public.economy_policy where id=1;
  v_tax:=ceil(c.price*coalesce(v_rate,0)/100.0)::bigint;
  perform public._uni_pay(me,(select auth.uid()),c.price+v_tax,'furniture',json_build_object('item',c.id,'sales_tax',v_tax)::jsonb);
  perform public._tax_collect('sales',v_tax);
  insert into public.player_furniture(player_id,item_id) values(me,c.id) returning id into fid;
  return json_build_object('ok',true,'id',fid,'tax',v_tax,'message','Bought '||c.name||' (₦'||c.price||' + ₦'||v_tax||' sales tax). Place it from Arrange.');
end $f$;
