-- Phone apps backend: relationships, companies, savings/bank history, mini-games and achievements.
create table if not exists public.player_relationships (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.players(id) on delete cascade,
  user_high uuid not null references public.players(id) on delete cascade,
  requester uuid not null references public.players(id) on delete cascade,
  kind text not null check (kind in ('friend','dating')),
  status text not null default 'pending' check (status in ('pending','active','ended')),
  affinity int not null default 0,
  last_hangout timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_low<user_high)
);
create unique index if not exists player_relationships_live_uq on public.player_relationships(user_low,user_high,kind) where status<>'ended';
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.players(id) on delete cascade,
  name text not null, industry text not null,
  funds bigint not null default 0 check (funds>=0),
  level int not null default 1 check (level between 1 and 5),
  last_collect timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create unique index if not exists companies_name_uq on public.companies(lower(name));
create table if not exists public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  player_id uuid not null unique references public.players(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','active')),
  role text not null default 'Staff',
  salary bigint not null default 0 check (salary>=0),
  joined_at timestamptz not null default now(),
  primary key (company_id,player_id)
);
create table if not exists public.player_savings (
  player_id uuid primary key references public.players(id) on delete cascade,
  balance bigint not null default 0 check (balance>=0),
  accrued_at timestamptz not null default now()
);
create table if not exists public.game_plays (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  game text not null, score int not null, reward bigint not null,
  played_at timestamptz not null default now()
);
create index if not exists game_plays_player_idx on public.game_plays(player_id,game,played_at desc);
create table if not exists public.player_achievements (
  player_id uuid not null references public.players(id) on delete cascade,
  key text not null, earned_at timestamptz not null default now(),
  primary key (player_id,key)
);
alter table public.player_relationships enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.player_savings enable row level security;
alter table public.game_plays enable row level security;
alter table public.player_achievements enable row level security;
revoke all on public.player_relationships,public.companies,public.company_members,public.player_savings,public.game_plays,public.player_achievements from anon,authenticated;

create or replace function public._credit(_pid uuid,_uid uuid,_amount bigint,_kind text,_meta jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare v_before bigint;
begin
  select balance into v_before from public.players where id=_pid for update;
  update public.players set balance=balance+_amount where id=_pid;
  insert into public.economy_transactions(player_id,user_id,amount,balance_before,balance_after,kind,metadata,actor_user_id)
  values(_pid,_uid,_amount,v_before,v_before+_amount,_kind,_meta,_uid);
end $$;

-- ===== Relationships =====
create or replace function public.rel_request(_username text,_kind text)
returns json language plpgsql security definer set search_path='' as $$
declare me record; t public.players; lo uuid; hi uuid;
begin
  select * into me from public._uni_player(false);
  if _kind not in ('friend','dating') then raise exception 'Choose friend or dating.'; end if;
  select * into t from public.players where lower(username)=lower(trim(_username)) and not is_banned;
  if not found then raise exception 'No player with that username.'; end if;
  if t.id=me.pid then raise exception 'You cannot add yourself.'; end if;
  lo:=least(me.pid,t.id); hi:=greatest(me.pid,t.id);
  if _kind='dating' and exists(select 1 from public.player_relationships where kind='dating' and status='active' and (user_low in (me.pid,t.id) or user_high in (me.pid,t.id))) then
    raise exception 'One of you is already in a relationship.';
  end if;
  if exists(select 1 from public.player_relationships where user_low=lo and user_high=hi and kind=_kind and status<>'ended') then
    raise exception 'There is already a pending or active % with this player.',_kind;
  end if;
  insert into public.player_relationships(user_low,user_high,requester,kind) values(lo,hi,me.pid,_kind);
  return json_build_object('ok',true,'message','Request sent to '||coalesce(t.display_name,t.username));
end $$;

create or replace function public.rel_respond(_id uuid,_accept boolean)
returns json language plpgsql security definer set search_path='' as $$
declare me record; r public.player_relationships;
begin
  select * into me from public._uni_player(false);
  select * into r from public.player_relationships where id=_id and status='pending' and me.pid in (user_low,user_high) and requester<>me.pid for update;
  if not found then raise exception 'Request not found.'; end if;
  if _accept and r.kind='dating' and exists(select 1 from public.player_relationships x where x.kind='dating' and x.status='active' and x.id<>r.id and (x.user_low in (r.user_low,r.user_high) or x.user_high in (r.user_low,r.user_high))) then
    raise exception 'One of you is already in a relationship.';
  end if;
  update public.player_relationships set status=case when _accept then 'active' else 'ended' end,updated_at=now() where id=_id;
  return json_build_object('ok',true);
end $$;

create or replace function public.rel_end(_id uuid)
returns json language plpgsql security definer set search_path='' as $$
declare me record;
begin
  select * into me from public._uni_player(false);
  update public.player_relationships set status='ended',updated_at=now() where id=_id and me.pid in (user_low,user_high) and status<>'ended';
  if not found then raise exception 'Relationship not found.'; end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.rel_list()
returns json language plpgsql security definer set search_path='' as $$
declare me record;
begin
  select * into me from public._uni_player(false);
  return coalesce((select json_agg(x order by (x->>'status'),(x->>'updated_at') desc) from (
    select json_build_object('id',r.id,'kind',r.kind,'status',r.status,'affinity',r.affinity,
      'incoming',(r.status='pending' and r.requester<>me.pid),
      'other_id',o.id,'other_user_id',o.user_id,'other_name',coalesce(o.display_name,o.username),'other_username',o.username,
      'can_hangout',(r.status='active' and (r.last_hangout is null or r.last_hangout<now()-interval '1 hour')),
      'hangout_in',case when r.last_hangout is null then 0 else greatest(0,ceil(extract(epoch from (r.last_hangout+interval '1 hour'-now()))))::int end,
      'updated_at',r.updated_at) x
    from public.player_relationships r
    join public.players o on o.id=case when r.user_low=me.pid then r.user_high else r.user_low end
    where me.pid in (r.user_low,r.user_high) and r.status<>'ended') q),'[]'::json);
end $$;

create or replace function public.rel_hangout(_id uuid)
returns json language plpgsql security definer set search_path='' as $$
declare me record; r public.player_relationships; v_other uuid; v_ouid uuid; v_cost bigint; v_gain int;
begin
  select * into me from public._uni_player(false);
  select * into r from public.player_relationships where id=_id and status='active' and me.pid in (user_low,user_high) for update;
  if not found then raise exception 'Relationship not found.'; end if;
  if r.last_hangout is not null and r.last_hangout>now()-interval '1 hour' then raise exception 'You two already hung out recently. Try again later.'; end if;
  v_cost:=case r.kind when 'dating' then 3000 else 1000 end; v_gain:=case r.kind when 'dating' then 10 else 5 end;
  perform public._uni_pay(me.pid,me.uid,v_cost,'relationship_hangout',json_build_object('kind',r.kind)::jsonb);
  v_other:=case when r.user_low=me.pid then r.user_high else r.user_low end;
  select user_id into v_ouid from public.players where id=v_other;
  insert into public.user_stats(user_id) values(me.uid),(v_ouid) on conflict (user_id) do nothing;
  update public.user_stats set fun=least(100,coalesce(fun,0)+25),updated_at=now() where user_id in (me.uid,v_ouid);
  update public.player_relationships set affinity=affinity+v_gain,last_hangout=now(),updated_at=now() where id=_id;
  return json_build_object('ok',true,'message',case r.kind when 'dating' then 'Date night! You both feel happier.' else 'Great hangout! You both feel happier.' end,'affinity',r.affinity+v_gain);
end $$;

-- ===== Companies =====
create or replace function public._company_of(_pid uuid) returns uuid language sql security definer set search_path='' stable as $$
  select coalesce((select id from public.companies where owner_id=_pid),(select company_id from public.company_members where player_id=_pid and status='active'));
$$;

create or replace function public.company_found(_name text,_industry text)
returns json language plpgsql security definer set search_path='' as $$
declare me record; v_name text:=trim(_name);
begin
  select * into me from public._uni_player(false);
  if length(v_name) not between 3 and 24 then raise exception 'Company names are 3 to 24 characters.'; end if;
  if _industry not in ('Retail','Logistics','Tech','Food & Beverage','Real Estate','Entertainment') then raise exception 'Choose an industry.'; end if;
  if public._company_of(me.pid) is not null then raise exception 'Leave your current company first.'; end if;
  delete from public.company_members where player_id=me.pid and status='pending';
  perform public._uni_pay(me.pid,me.uid,50000,'company_founding',json_build_object('name',v_name)::jsonb);
  begin
    insert into public.companies(owner_id,name,industry) values(me.pid,v_name,_industry);
  exception when unique_violation then raise exception 'That company name is taken.'; end;
  return json_build_object('ok',true);
end $$;

create or replace function public.company_status()
returns json language plpgsql security definer set search_path='' as $$
declare me record; c public.companies; v_gross bigint; v_members int; v_tax numeric; v_invites json; v_grad boolean;
begin
  select * into me from public._uni_player(false);
  select coalesce(json_agg(json_build_object('company_id',m.company_id,'name',cc.name,'salary',m.salary,'role',m.role)),'[]'::json) into v_invites
    from public.company_members m join public.companies cc on cc.id=m.company_id where m.player_id=me.pid and m.status='pending';
  select * into c from public.companies where id=public._company_of(me.pid);
  if not found then return json_build_object('has_company',false,'invites',v_invites,'founding_cost',50000); end if;
  select count(*) into v_members from public.company_members where company_id=c.id and status='active';
  select exists(select 1 from public.university_students us where us.player_id=c.owner_id and us.status='graduated' and us.major='ACC') into v_grad;
  v_tax:=case when v_grad then 0.05 else 0.10 end;
  v_gross:=c.level*5000+v_members*2000;
  return json_build_object('has_company',true,'is_owner',c.owner_id=me.pid,'id',c.id,'name',c.name,'industry',c.industry,'funds',c.funds,'level',c.level,
    'upgrade_cost',case when c.level<5 then c.level*60000 end,'max_members',c.level*3,
    'tax_rate',v_tax,'projected_net',round(v_gross*(1-v_tax)),'collect_in',greatest(0,ceil(extract(epoch from (c.last_collect+interval '6 hours'-now()))))::int,
    'members',(select coalesce(json_agg(json_build_object('player_id',m.player_id,'name',coalesce(p.display_name,p.username),'username',p.username,'role',m.role,'salary',m.salary,'status',m.status)),'[]'::json) from public.company_members m join public.players p on p.id=m.player_id where m.company_id=c.id),
    'owner_name',(select coalesce(display_name,username) from public.players where id=c.owner_id),'invites',v_invites);
end $$;

create or replace function public.company_cash(_amount bigint,_deposit boolean)
returns json language plpgsql security definer set search_path='' as $$
declare me record; c public.companies;
begin
  select * into me from public._uni_player(false);
  select * into c from public.companies where owner_id=me.pid for update;
  if not found then raise exception 'Only the owner can move company funds.'; end if;
  if _amount is null or _amount<=0 then raise exception 'Enter an amount.'; end if;
  if _deposit then
    perform public._uni_pay(me.pid,me.uid,_amount,'company_deposit',json_build_object('company',c.name)::jsonb);
    update public.companies set funds=funds+_amount where id=c.id;
  else
    if c.funds<_amount then raise exception 'The company does not have that much.'; end if;
    update public.companies set funds=funds-_amount where id=c.id;
    perform public._credit(me.pid,me.uid,_amount,'company_withdraw',json_build_object('company',c.name)::jsonb);
  end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.company_hire(_username text,_salary bigint,_role text default 'Staff')
returns json language plpgsql security definer set search_path='' as $$
declare me record; c public.companies; t public.players;
begin
  select * into me from public._uni_player(false);
  select * into c from public.companies where owner_id=me.pid for update;
  if not found then raise exception 'Only the owner can hire.'; end if;
  select * into t from public.players where lower(username)=lower(trim(_username)) and not is_banned;
  if not found then raise exception 'No player with that username.'; end if;
  if t.id=me.pid then raise exception 'You already own this company.'; end if;
  if public._company_of(t.id) is not null then raise exception 'That player already works for a company.'; end if;
  if _salary<0 or _salary>20000 then raise exception 'Salary must be between 0 and 20,000 per payroll.'; end if;
  if (select count(*) from public.company_members where company_id=c.id)>=c.level*3 then raise exception 'Your company is at its staff limit. Upgrade it first.'; end if;
  delete from public.company_members where player_id=t.id;
  insert into public.company_members(company_id,player_id,salary,role) values(c.id,t.id,_salary,left(coalesce(nullif(trim(_role),''),'Staff'),20));
  return json_build_object('ok',true,'message','Invitation sent.');
end $$;

create or replace function public.company_respond_invite(_company_id uuid,_accept boolean)
returns json language plpgsql security definer set search_path='' as $$
declare me record;
begin
  select * into me from public._uni_player(false);
  if _accept then
    if public._company_of(me.pid) is not null then raise exception 'You already work for a company.'; end if;
    update public.company_members set status='active',joined_at=now() where company_id=_company_id and player_id=me.pid and status='pending';
  else
    delete from public.company_members where company_id=_company_id and player_id=me.pid and status='pending';
  end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.company_leave_or_fire(_player_id uuid default null)
returns json language plpgsql security definer set search_path='' as $$
declare me record; c public.companies;
begin
  select * into me from public._uni_player(false);
  if _player_id is null or _player_id=me.pid then
    delete from public.company_members where player_id=me.pid;
  else
    select * into c from public.companies where owner_id=me.pid;
    if not found then raise exception 'Only the owner can remove staff.'; end if;
    delete from public.company_members where company_id=c.id and player_id=_player_id;
  end if;
  return json_build_object('ok',true);
end $$;

create or replace function public.company_collect()
returns json language plpgsql security definer set search_path='' as $$
declare me record; c public.companies; v_members int; v_gross bigint; v_tax numeric; v_net bigint; m record; v_paid bigint:=0; v_grad boolean;
begin
  select * into me from public._uni_player(false);
  select * into c from public.companies where owner_id=me.pid for update;
  if not found then raise exception 'Only the owner can collect revenue.'; end if;
  if c.last_collect>now()-interval '6 hours' then raise exception 'Revenue is not ready yet.'; end if;
  select count(*) into v_members from public.company_members where company_id=c.id and status='active';
  select exists(select 1 from public.university_students us where us.player_id=me.pid and us.status='graduated' and us.major='ACC') into v_grad;
  v_tax:=case when v_grad then 0.05 else 0.10 end;
  v_gross:=c.level*5000+v_members*2000; v_net:=round(v_gross*(1-v_tax));
  update public.companies set funds=funds+v_net,last_collect=now() where id=c.id;
  for m in select cm.player_id,cm.salary,p.user_id from public.company_members cm join public.players p on p.id=cm.player_id where cm.company_id=c.id and cm.status='active' and cm.salary>0 loop
    update public.companies set funds=funds-m.salary where id=c.id and funds>=m.salary;
    if found then perform public._credit(m.player_id,m.user_id,m.salary,'company_salary',json_build_object('company',c.name)::jsonb); v_paid:=v_paid+m.salary; end if;
  end loop;
  return json_build_object('ok',true,'gross',v_gross,'tax',v_gross-v_net,'net',v_net,'salaries_paid',v_paid);
end $$;

create or replace function public.company_upgrade()
returns json language plpgsql security definer set search_path='' as $$
declare me record; c public.companies;
begin
  select * into me from public._uni_player(false);
  select * into c from public.companies where owner_id=me.pid for update;
  if not found then raise exception 'Only the owner can upgrade.'; end if;
  if c.level>=5 then raise exception 'Your company is already at the top level.'; end if;
  if c.funds<c.level*60000 then raise exception 'Company funds are too low for this upgrade.'; end if;
  update public.companies set funds=funds-c.level*60000,level=level+1 where id=c.id;
  return json_build_object('ok',true);
end $$;

-- ===== Bank: savings + history =====
create or replace function public._savings_accrue(_pid uuid)
returns bigint language plpgsql security definer set search_path='' as $$
declare s public.player_savings; v_days numeric; v_int bigint;
begin
  insert into public.player_savings(player_id) values(_pid) on conflict do nothing;
  select * into s from public.player_savings where player_id=_pid for update;
  v_days:=least(3,extract(epoch from (now()-s.accrued_at))/86400);
  v_int:=least(5000,floor(s.balance*0.005*v_days));
  update public.player_savings set balance=balance+v_int,accrued_at=now() where player_id=_pid;
  return s.balance+v_int;
end $$;

create or replace function public.bank_overview()
returns json language plpgsql security definer set search_path='' as $$
declare me record; v_sav bigint;
begin
  select * into me from public._uni_player(false);
  v_sav:=public._savings_accrue(me.pid);
  return json_build_object('cash',(select balance from public.players where id=me.pid),'savings',v_sav,'rate_per_day',0.005,'savings_cap',2000000,
    'history',coalesce((select json_agg(h order by (h->>'at') desc) from (
      select json_build_object('amount',amount,'kind',kind,'balance_after',balance_after,'at',created_at) h
      from public.economy_transactions where player_id=me.pid order by created_at desc limit 25) q),'[]'::json));
end $$;

create or replace function public.bank_savings_move(_amount bigint,_deposit boolean)
returns json language plpgsql security definer set search_path='' as $$
declare me record; v_sav bigint;
begin
  select * into me from public._uni_player(false);
  if _amount is null or _amount<=0 then raise exception 'Enter an amount.'; end if;
  v_sav:=public._savings_accrue(me.pid);
  if _deposit then
    if v_sav+_amount>2000000 then raise exception 'Savings are capped at 2,000,000.'; end if;
    perform public._uni_pay(me.pid,me.uid,_amount,'savings_deposit','{}'::jsonb);
    update public.player_savings set balance=balance+_amount where player_id=me.pid;
  else
    if v_sav<_amount then raise exception 'Not enough in savings.'; end if;
    update public.player_savings set balance=balance-_amount where player_id=me.pid;
    perform public._credit(me.pid,me.uid,_amount,'savings_withdrawal','{}'::jsonb);
  end if;
  return public.bank_overview();
end $$;

-- ===== Mini-games =====
create or replace function public.game_state()
returns json language plpgsql security definer set search_path='' as $$
declare me record;
begin
  select * into me from public._uni_player(false);
  return json_build_object(
    'today',coalesce((select sum(reward) from public.game_plays where player_id=me.pid and played_at>=date_trunc('day',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos'),0),
    'daily_cap',15000,
    'games',coalesce((select json_agg(g) from (select game,count(*) plays,max(score) best,max(played_at) last_played from public.game_plays where player_id=me.pid group by game) g),'[]'::json));
end $$;

create or replace function public.game_submit(_game text,_score int)
returns json language plpgsql security definer set search_path='' as $$
declare me record; v_max bigint; v_reward bigint; v_today bigint; v_last timestamptz;
begin
  select * into me from public._uni_player(false);
  v_max:=case _game when 'reaction' then 800 when 'memory' then 1200 when 'trivia' then 1500 when 'math' then 1000 end;
  if v_max is null then raise exception 'Unknown game.'; end if;
  if _score<0 or _score>100 then raise exception 'Invalid score.'; end if;
  select max(played_at) into v_last from public.game_plays where player_id=me.pid and game=_game;
  if v_last is not null and v_last>now()-interval '90 seconds' then raise exception 'Take a short break before replaying this game.'; end if;
  select coalesce(sum(reward),0) into v_today from public.game_plays where player_id=me.pid and played_at>=date_trunc('day',now() at time zone 'Africa/Lagos') at time zone 'Africa/Lagos';
  v_reward:=least(floor(v_max*_score/100.0),greatest(0,15000-v_today));
  insert into public.game_plays(player_id,game,score,reward) values(me.pid,_game,_score,v_reward);
  if v_reward>0 then perform public._credit(me.pid,me.uid,v_reward,'game_reward',json_build_object('game',_game,'score',_score)::jsonb); end if;
  return json_build_object('ok',true,'reward',v_reward,'capped',v_reward<floor(v_max*_score/100.0));
end $$;

-- ===== Achievements =====
create or replace function public.achievements_list()
returns json language plpgsql security definer set search_path='' as $$
declare me record; d record; v_ok boolean; v_new json:='[]'::json;
  v_games int; v_friends int; v_dating int; v_cash bigint; v_sav bigint; v_member int;
begin
  select * into me from public._uni_player(false);
  select count(*) into v_games from public.game_plays where player_id=me.pid;
  select count(*) into v_friends from public.player_relationships where kind='friend' and status='active' and me.pid in (user_low,user_high);
  select count(*) into v_dating from public.player_relationships where kind='dating' and status='active' and me.pid in (user_low,user_high);
  select balance into v_cash from public.players where id=me.pid;
  select coalesce(balance,0) into v_sav from public.player_savings where player_id=me.pid;
  v_sav:=coalesce(v_sav,0);
  select count(*) into v_member from public.company_members cm join public.companies c on c.id=cm.company_id where c.owner_id=me.pid and cm.status='active';
  for d in select * from (values
    ('first_game','Player One','Play your first phone game',2000::bigint),
    ('gamer','Gamer','Play 25 phone games',10000),
    ('freshman','Freshman','Matriculate at the University',5000),
    ('graduate','Graduate','Earn your degree',100000),
    ('first_friend','Making Friends','Make your first friend',3000),
    ('social_butterfly','Social Butterfly','Have 5 friends',15000),
    ('in_love','In Love','Start dating someone',10000),
    ('ceo','CEO','Found a company',10000),
    ('employer','Employer','Hire your first employee',15000),
    ('saver','Saver','Keep ₦100,000 in savings',10000),
    ('millionaire','Millionaire','Hold ₦1,000,000 in cash and savings',50000)
  ) as t(key,title,descr,reward) loop
    v_ok:=case d.key
      when 'first_game' then v_games>=1 when 'gamer' then v_games>=25
      when 'freshman' then exists(select 1 from public.university_students where player_id=me.pid and status in ('active','graduated'))
      when 'graduate' then exists(select 1 from public.university_students where player_id=me.pid and status='graduated')
      when 'first_friend' then v_friends>=1 when 'social_butterfly' then v_friends>=5 when 'in_love' then v_dating>=1
      when 'ceo' then exists(select 1 from public.companies where owner_id=me.pid) when 'employer' then v_member>=1
      when 'saver' then v_sav>=100000 when 'millionaire' then coalesce(v_cash,0)+v_sav>=1000000 else false end;
    if v_ok then
      insert into public.player_achievements(player_id,key) values(me.pid,d.key) on conflict do nothing;
      if found then perform public._credit(me.pid,me.uid,d.reward,'achievement_reward',json_build_object('key',d.key)::jsonb); end if;
    end if;
  end loop;
  return (select json_agg(json_build_object('key',t.key,'title',t.title,'description',t.descr,'reward',t.reward,'earned',pa.key is not null,'earned_at',pa.earned_at) order by t.reward)
    from (values
    ('first_game','Player One','Play your first phone game',2000::bigint),('gamer','Gamer','Play 25 phone games',10000),('freshman','Freshman','Matriculate at the University',5000),
    ('graduate','Graduate','Earn your degree',100000),('first_friend','Making Friends','Make your first friend',3000),('social_butterfly','Social Butterfly','Have 5 friends',15000),
    ('in_love','In Love','Start dating someone',10000),('ceo','CEO','Found a company',10000),('employer','Employer','Hire your first employee',15000),
    ('saver','Saver','Keep ₦100,000 in savings',10000),('millionaire','Millionaire','Hold ₦1,000,000 in cash and savings',50000)) as t(key,title,descr,reward)
    left join public.player_achievements pa on pa.player_id=me.pid and pa.key=t.key);
end $$;

revoke all on function public._credit(uuid,uuid,bigint,text,jsonb),public._company_of(uuid),public._savings_accrue(uuid) from public,anon,authenticated;
revoke all on function public.rel_request(text,text),public.rel_respond(uuid,boolean),public.rel_end(uuid),public.rel_list(),public.rel_hangout(uuid),
 public.company_found(text,text),public.company_status(),public.company_cash(bigint,boolean),public.company_hire(text,bigint,text),public.company_respond_invite(uuid,boolean),
 public.company_leave_or_fire(uuid),public.company_collect(),public.company_upgrade(),public.bank_overview(),public.bank_savings_move(bigint,boolean),
 public.game_state(),public.game_submit(text,int),public.achievements_list() from public,anon;
grant execute on function public.rel_request(text,text),public.rel_respond(uuid,boolean),public.rel_end(uuid),public.rel_list(),public.rel_hangout(uuid),
 public.company_found(text,text),public.company_status(),public.company_cash(bigint,boolean),public.company_hire(text,bigint,text),public.company_respond_invite(uuid,boolean),
 public.company_leave_or_fire(uuid),public.company_collect(),public.company_upgrade(),public.bank_overview(),public.bank_savings_move(bigint,boolean),
 public.game_state(),public.game_submit(text,int),public.achievements_list() to authenticated;
