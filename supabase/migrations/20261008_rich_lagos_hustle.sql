-- Rich Lagos Hustle expansion: origins, skills, economy, multiplayer social, events and housing.
alter table public.lagos_hustle_state
  add column if not exists health numeric(5,2) not null default 100,
  add column if not exists social_status numeric(5,2) not null default 50,
  add column if not exists street_smarts numeric(5,2) not null default 0,
  add column if not exists haggling numeric(5,2) not null default 0,
  add column if not exists corporate_influence numeric(5,2) not null default 0,
  add column if not exists stamina numeric(5,2) not null default 100,
  add column if not exists decay_multiplier numeric(5,2) not null default 1,
  add column if not exists auto_debit boolean not null default false,
  add column if not exists active_event text,
  add column if not exists event_expires_at timestamptz;

alter table public.lagos_hustle_state
  drop constraint if exists lagos_hustle_state_background_check;
alter table public.lagos_hustle_state
  add constraint lagos_hustle_state_background_check check (background in ('nepo_baby','lapo_hustler','japa_returnee'));

alter table public.lagos_hustle_chat
  add column if not exists location_id uuid references public.locations(id) on delete set null;

create table if not exists public.lagos_hustle_transfers (
  id uuid primary key default gen_random_uuid(),
  sender_player_id uuid not null references public.players(id) on delete cascade,
  receiver_player_id uuid not null references public.players(id) on delete cascade,
  amount bigint not null check (amount > 0 and amount <= 1000000000),
  kind text not null default 'cash' check (kind in ('cash','airtime')),
  created_at timestamptz not null default now()
);
create index if not exists lagos_hustle_transfers_created_idx on public.lagos_hustle_transfers(created_at desc);

create table if not exists public.lagos_hustle_billboards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  tone text not null default 'emerald',
  location_id uuid references public.locations(id) on delete set null,
  priority integer not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists lagos_hustle_billboards_active_idx on public.lagos_hustle_billboards(active,priority desc);

create table if not exists public.lagos_hustle_pos (
  player_id uuid primary key references public.players(id) on delete cascade,
  capital bigint not null default 100000,
  hourly_yield bigint not null default 5000,
  upkeep bigint not null default 1500,
  enabled boolean not null default true,
  last_yield_at timestamptz not null default now()
);

alter table public.lagos_hustle_transfers enable row level security;
alter table public.lagos_hustle_billboards enable row level security;
alter table public.lagos_hustle_pos enable row level security;

drop policy if exists "players read transfers" on public.lagos_hustle_transfers;
create policy "players read transfers" on public.lagos_hustle_transfers for select to authenticated
using (sender_player_id in (select id from public.players where user_id=auth.uid()) or receiver_player_id in (select id from public.players where user_id=auth.uid()));

drop policy if exists "players read billboards" on public.lagos_hustle_billboards;
create policy "players read billboards" on public.lagos_hustle_billboards for select to authenticated using (active=true);

drop policy if exists "players read own pos" on public.lagos_hustle_pos;
create policy "players read own pos" on public.lagos_hustle_pos for select to authenticated
using (player_id in (select id from public.players where user_id=auth.uid()));

create or replace function public.initialize_lagos_hustle(_background text)
returns json language plpgsql security definer set search_path=public as $$
declare p public.players; bg text; initial_stat numeric; start_balance bigint; tier integer; house_value bigint; rent bigint;
begin
  select * into p from public.players where user_id=auth.uid() for update;
  if not found then raise exception 'Player not found'; end if;
  bg := case when _background in ('nepo_baby','lapo_hustler','japa_returnee') then _background else 'lapo_hustler' end;
  initial_stat := case bg when 'nepo_baby' then 100 when 'japa_returnee' then 75 else 50 end;
  start_balance := case bg when 'nepo_baby' then 3500000 when 'japa_returnee' then 500000 else 15000 end;
  tier := case bg when 'nepo_baby' then 3 when 'japa_returnee' then 2 else 1 end;
  house_value := case bg when 'nepo_baby' then 6000000 when 'japa_returnee' then 1000000 else 100000 end;
  rent := case bg when 'nepo_baby' then 200000 when 'japa_returnee' then 45000 else 8000 end;
  update public.players set balance=start_balance, background=initcap(replace(bg,'_',' ')), energy=initial_stat, hunger=initial_stat, updated_at=now() where id=p.id;
  insert into public.lagos_hustle_state(player_id,background,hunger,energy,hygiene,bladder,fun,social,health,social_status,tech_skill,corporate_skill,street_smarts,haggling,corporate_influence,stamina,decay_multiplier,housing_tier,housing_value,rent_due_at,last_tick_at)
  values(p.id,bg,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,100,case bg when 'nepo_baby' then 65 when 'japa_returnee' then 55 else 40 end,
    case bg when 'japa_returnee' then 45 else 0 end,case bg when 'nepo_baby' then 20 else 0 end,case bg when 'lapo_hustler' then 25 else 0 end,case bg when 'lapo_hustler' then 20 else 0 end,case bg when 'nepo_baby' then 30 else 0 end,
    case bg when 'lapo_hustler' then 115 else 100 end,case bg when 'nepo_baby' then 1.2 else 1 end,tier,house_value,now()+interval '10 minutes',now())
  on conflict(player_id) do update set background=excluded.background,hunger=excluded.hunger,energy=excluded.energy,hygiene=excluded.hygiene,bladder=excluded.bladder,fun=excluded.fun,social=excluded.social,health=excluded.health,social_status=excluded.social_status,tech_skill=excluded.tech_skill,corporate_skill=excluded.corporate_skill,street_smarts=excluded.street_smarts,haggling=excluded.haggling,corporate_influence=excluded.corporate_influence,stamina=excluded.stamina,decay_multiplier=excluded.decay_multiplier,housing_tier=excluded.housing_tier,housing_value=excluded.housing_value,rent_due_at=excluded.rent_due_at,hospitalized=false,updated_at=now();
  insert into public.lagos_hustle_pos(player_id) values(p.id) on conflict do nothing;
  return json_build_object('background',bg,'balance',start_balance,'housing_tier',tier,'rent',rent);
end $$;

create or replace function public.get_lagos_hustle_state()
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; s public.lagos_hustle_state; p public.players;
begin
  select * into p from public.players where user_id=auth.uid(); pid:=p.id; if pid is null then return null; end if;
  select * into s from public.lagos_hustle_state where player_id=pid;
  if not found then perform public.initialize_lagos_hustle(case when lower(coalesce(p.background,'')) like '%japa%' then 'japa_returnee' when lower(coalesce(p.background,'')) like '%nepo%' then 'nepo_baby' else 'lapo_hustler' end); select * into s from public.lagos_hustle_state where player_id=pid; end if;
  return json_build_object('player_id',s.player_id,'background',s.background,'hunger',s.hunger,'energy',s.energy,'hygiene',s.hygiene,'bladder',s.bladder,'fun',s.fun,'social',s.social,'health',s.health,'social_status',s.social_status,'tech_skill',s.tech_skill,'corporate_skill',s.corporate_skill,'street_smarts',s.street_smarts,'haggling',s.haggling,'corporate_influence',s.corporate_influence,'stamina',s.stamina,'hospitalized',s.hospitalized,'housing_tier',s.housing_tier,'housing_value',s.housing_value,'rent_due_at',s.rent_due_at,'balance',p.balance,'display_name',p.display_name,'username',p.username,'location_id',p.location_id,'auto_debit',s.auto_debit,'active_event',s.active_event,'event_expires_at',s.event_expires_at);
end $$;

create or replace function public.tick_lagos_hustle()
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; s public.lagos_hustle_state; p public.players; m numeric; rent_due bigint; evicted boolean:=false; new_h numeric;new_e numeric;new_hy numeric;new_b numeric;new_f numeric;new_s numeric;new_health numeric; event text;
begin
  select id into pid from public.players where user_id=auth.uid(); if pid is null then raise exception 'Player not found'; end if;
  select * into s from public.lagos_hustle_state where player_id=pid for update; if not found then perform public.get_lagos_hustle_state(); select * into s from public.lagos_hustle_state where player_id=pid for update; end if;
  select * into p from public.players where id=pid for update;
  m:=coalesce(s.decay_multiplier,1);
  new_h:=greatest(0,s.hunger-2*m); new_e:=greatest(0,s.energy-1.5*m); new_hy:=greatest(0,s.hygiene-1*m); new_b:=greatest(0,s.bladder-1.5*m); new_f:=greatest(0,s.fun-1*m); new_s:=greatest(0,s.social-1*m); new_health:=greatest(0,s.health-case when new_h=0 then 4 else 0 end-case when new_e=0 then 4 else 0 end);
  if now()>=s.rent_due_at then
    rent_due:=case s.housing_tier when 1 then 8000 when 2 then 45000 when 3 then 200000 else 1500000 end;
    if s.auto_debit and p.balance>=rent_due then update public.players set balance=balance-rent_due,updated_at=now() where id=pid; update public.lagos_hustle_state set rent_due_at=now()+interval '10 minutes' where player_id=pid;
    elsif p.balance>=rent_due then update public.players set balance=balance-rent_due,updated_at=now() where id=pid; update public.lagos_hustle_state set rent_due_at=now()+interval '10 minutes' where player_id=pid;
    else evicted:=true; new_f:=greatest(0,new_f-50);new_s:=greatest(0,new_s-50);update public.lagos_hustle_state set housing_tier=1,housing_value=100000,rent_due_at=now()+interval '10 minutes' where player_id=pid; end if;
  end if;
  event:=case floor(random()*3)::int when 0 then 'LASTMA / Police checkpoint: ₦5,000 bribe or lose 1 hour.' when 1 then 'NEPA power outage: home rest is weaker until generator fuel is bought.' else 'Market price surge: market hustles can earn double for a limited time.' end;
  update public.lagos_hustle_state set hunger=new_h,energy=new_e,hygiene=new_hy,bladder=new_b,fun=new_f,social=new_s,health=new_health,hospitalized=(new_health<=0 or new_h<=0),active_event=event,event_expires_at=now()+interval '5 minutes',last_tick_at=now(),updated_at=now() where player_id=pid;
  return public.get_lagos_hustle_state() || json_build_object('evicted',evicted,'event',event);
end $$;

create or replace function public.lagos_hustle_action(_action text)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid;s public.lagos_hustle_state;p public.players;cost bigint:=0;reward bigint:=0;energy_cost numeric:=0;message text:='';skill_gain numeric:=0;new_h numeric;new_e numeric;new_hy numeric;new_b numeric;new_f numeric;new_s numeric;new_health numeric; payout_mult numeric:=1;
begin
 select id into pid from public.players where user_id=auth.uid();if pid is null then raise exception 'Player not found';end if;select * into s from public.lagos_hustle_state where player_id=pid for update;select * into p from public.players where id=pid for update;
 if s.hospitalized and _action<>'hospital' then raise exception 'You are hospitalized. Recover first.';end if;
 if s.active_event like 'Market price surge%' and coalesce(s.event_expires_at,now())>now() then payout_mult:=2;end if;
 if s.hunger<20 or s.energy<20 then payout_mult:=payout_mult*.5;end if;
 if _action='eat_amala' then cost=1200;new_h=least(100,s.hunger+35);new_health=least(100,s.health+5);new_b=greatest(0,s.bladder-10);message='Amala + Ewedu + assorted restored you.';
 elsif _action='tech_shift' then energy_cost=30;reward=25000;skill_gain=5;message='CcHub Tech Intern shift complete.';
 elsif _action='frontend_dev' then if s.tech_skill<25 then raise exception 'Frontend Dev requires Tech Skill 25.';end if;energy_cost=35;reward=120000;skill_gain=7;message='Frontend Developer shift complete.';
 elsif _action='tech_lead' then if s.tech_skill<70 then raise exception 'Senior Tech Lead requires Tech Skill 70.';end if;energy_cost=45;reward=350000;skill_gain=4;message='Senior Tech Lead shift complete.';
 elsif _action='market_shift' then energy_cost=40;reward=(15000+floor(random()*21000))*payout_mult;skill_gain=4;message='Balogun Trader shift complete.';
 elsif _action='wholesale' then if s.haggling<30 then raise exception 'Wholesale Distributor requires Haggling 30.';end if;energy_cost=45;reward=(40000+floor(random()*61000))*payout_mult;skill_gain=5;message='Wholesale distribution run complete.';
 elsif _action='import_export' then if s.street_smarts<60 or s.haggling<60 then raise exception 'Import/Export requires Street Smarts 60 and Haggling 60.';end if;energy_cost=55;reward=(100000+floor(random()*250001))*payout_mult;message='Import/Export deal settled.';
 elsif _action='management' then if s.corporate_influence<15 then raise exception 'Management Trainee requires Corporate Influence 15.';end if;energy_cost=35;reward=70000;message='Management Trainee shift complete.';
 elsif _action='bank_manager' then if s.corporate_influence<50 then raise exception 'Bank Manager requires Corporate Influence 50.';end if;energy_cost=45;reward=180000;message='Bank Manager shift complete.';
 elsif _action='md' then if s.corporate_influence<80 then raise exception 'V.I. Managing Director requires Corporate Influence 80.';end if;energy_cost=50;reward=300000;message='V.I. Managing Director shift complete.';
 elsif _action='creator' then energy_cost=20;new_s=least(100,s.social_status+8);reward=10000+floor(random()*15001);message='Reel posted — social status boosted.';
 elsif _action='brand_deal' then if s.social_status<70 then raise exception 'Brand deals require Social Status 70.';end if;reward=150000;message='Brand deal paid.';
 elsif _action='quilox' then cost=25000;energy_cost=20;new_f=least(100,s.fun+50);new_s=least(100,s.social_status+30);message='Quilox boosted Fun and Social Status.';
 elsif _action='club_cubana' then cost=40000;energy_cost=25;new_f=least(100,s.fun+55);new_s=least(100,s.social_status+35);message='Club Cubana night out complete.';
 elsif _action='beach' then cost=5000;new_f=least(100,s.fun+20);new_s=least(100,s.social_status+15);message='Elegushi Beach refreshed you.';
 elsif _action='bath' then new_hy=100;message='Fresh! Hygiene restored.';
 elsif _action='restroom' then new_b=100;message='Bladder restored.';
 elsif _action='sleep' then new_e=100;new_h=greatest(0,s.hunger-15);message='You slept and restored Energy.';
 elsif _action='crypto' then cost=50000;if random()<.5 then reward=75000+floor(random()*150001);else reward=0;end if;message=case when reward>0 then 'Crypto/FX win — volatile market paid.' else 'Crypto/FX loss — the market moved against you.' end;
 elsif _action='pos_setup' then cost=100000;if p.balance<cost then raise exception 'POS setup needs ₦100,000.';end if;insert into public.lagos_hustle_pos(player_id) values(pid) on conflict do nothing;message='POS stand opened.';
 elsif _action='pos_collect' then reward=coalesce((select greatest(0,extract(epoch from(now()-last_yield_at))/3600)::bigint*hourly_yield from public.lagos_hustle_pos where player_id=pid and enabled),0);update public.lagos_hustle_pos set last_yield_at=now() where player_id=pid;message='POS yield collected.';
 elsif _action='hospital' then cost=30000;if p.balance<cost then raise exception 'Hospital recovery needs ₦30,000.';end if;new_h=60;new_e=60;new_health=100;new_hy=70;new_b=70;new_f=60;new_s=60;message='Emergency recovery complete.';
 elsif _action='generator' then cost=15000;new_health=least(100,s.health+5);message='Generator fuel bought; home power restored.';
 elsif _action='airtime' then cost=1000;message='Airtime sent.';
 else raise exception 'Unknown action';end if;
 if cost>0 and p.balance<cost then raise exception 'Insufficient funds.';end if;if energy_cost>s.energy then raise exception 'Not enough Energy.';end if;
 new_h:=coalesce(new_h,s.hunger);new_e:=coalesce(new_e,s.energy-energy_cost);new_hy:=coalesce(new_hy,s.hygiene);new_b:=coalesce(new_b,s.bladder);new_f:=coalesce(new_f,s.fun);new_s:=coalesce(new_s,s.social_status);new_health:=coalesce(new_health,s.health);
 update public.players set balance=balance-cost+reward,updated_at=now() where id=pid;
 update public.lagos_hustle_state set hunger=new_h,energy=new_e,hygiene=new_hy,bladder=new_b,fun=new_f,social=new_s,health=new_health,tech_skill=least(100,tech_skill+case when _action in ('tech_shift','frontend_dev','tech_lead') then skill_gain else 0 end),haggling=least(100,haggling+case when _action in ('market_shift','wholesale','import_export') then skill_gain else 0 end),street_smarts=least(100,street_smarts+case when _action in ('market_shift','import_export') then skill_gain else 0 end),corporate_influence=least(100,corporate_influence+case when _action in ('management','bank_manager','md') then 5 else 0 end),social_status=new_s,hospitalized=case when _action='hospital' then false else (new_health<=0 or new_h<=0) end,updated_at=now() where player_id=pid;
 return json_build_object('message',message,'cost',cost,'reward',reward,'balance',(select balance from public.players where id=pid));
end $$;

create or replace function public.lagos_hustle_travel(_location_id uuid,_mode text)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid;p public.players;s public.lagos_hustle_state;cost bigint;energy_cost numeric;hygiene_cost numeric;delay_minutes integer;loc public.locations;
begin
 select id into pid from public.players where user_id=auth.uid();select * into p from public.players where id=pid for update;select * into s from public.lagos_hustle_state where player_id=pid for update;select * into loc from public.locations where id=_location_id;
 if loc.id is null then raise exception 'Location not found';end if;
 if _location_id=p.location_id then return json_build_object('message','You are already here.','cost',0,'delay',0);end if;
 if _mode='danfo' then cost=300;energy_cost=4;hygiene_cost=4;delay_minutes=20;
 elsif _mode in ('uber','indrive') then cost=2500;energy_cost=1;hygiene_cost=0;delay_minutes=7;
 elsif _mode='suv' then cost=10000;energy_cost=0;hygiene_cost=0;delay_minutes=4;
 else raise exception 'Choose Danfo, Uber/InDrive or Private SUV.';end if;
 if p.balance<cost then raise exception 'Not enough cash for this ride.';end if;
 update public.players set balance=balance-cost,location_id=_location_id,updated_at=now() where id=pid;
 update public.lagos_hustle_state set energy=greatest(0,energy-energy_cost),hygiene=greatest(0,hygiene-hygiene_cost),social_status=least(100,social_status+case when _mode='suv' then 3 else 0 end),updated_at=now() where player_id=pid;
 return json_build_object('message','Arrived at '||loc.name||' by '||_mode||'.','cost',cost,'delay',delay_minutes);
end $$;

create or replace function public.lagos_hustle_leaderboard()
returns table(player_id uuid,display_name text,username text,balance bigint,housing_value bigint,net_worth bigint,background text,location_id uuid,social_status numeric)
language sql security definer set search_path=public as $$
select p.id,p.display_name,p.username,p.balance,s.housing_value,(p.balance+s.housing_value),s.background,p.location_id,s.social_status from public.players p join public.lagos_hustle_state s on s.player_id=p.id order by (p.balance+s.housing_value) desc limit 100;
$$;

create or replace function public.lagos_hustle_transfer(_receiver uuid,_amount bigint,_kind text default 'cash')
returns json language plpgsql security definer set search_path=public as $$
declare sender uuid; sb bigint; rb bigint;
begin
 select id,balance into sender,sb from public.players where user_id=auth.uid() for update;
 if sender is null then raise exception 'Sender not found';end if;
 if sender=_receiver then raise exception 'You cannot send money to yourself.';end if;
 if _amount<=0 or _amount>1000000000 then raise exception 'Invalid amount.';end if;
 if sb<_amount then raise exception 'Insufficient funds.';end if;
 select balance into rb from public.players where id=_receiver for update;
 if rb is null then raise exception 'Player not found.';end if;
 update public.players set balance=balance-_amount,updated_at=now() where id=sender;
 update public.players set balance=balance+_amount,updated_at=now() where id=_receiver;
 insert into public.lagos_hustle_transfers(sender_player_id,receiver_player_id,amount,kind) values(sender,_receiver,_amount,case when _kind='airtime' then 'airtime' else 'cash' end);
 return json_build_object('message',case when _kind='airtime' then 'Airtime sent.' else 'Cash sent.' end,'amount',_amount);
end $$;

create or replace function public.lagos_hustle_billboards()
returns table(id uuid,title text,message text,tone text,location_id uuid)
language sql security definer set search_path=public as $$
select id,title,message,tone,location_id from public.lagos_hustle_billboards where active=true and (expires_at is null or expires_at>now()) order by priority desc,created_at desc limit 20;
$$;

grant execute on function public.initialize_lagos_hustle(text) to authenticated;
grant execute on function public.get_lagos_hustle_state() to authenticated;
grant execute on function public.tick_lagos_hustle() to authenticated;
grant execute on function public.lagos_hustle_action(text) to authenticated;
grant execute on function public.lagos_hustle_travel(uuid,text) to authenticated;
grant execute on function public.lagos_hustle_leaderboard() to authenticated;
grant execute on function public.lagos_hustle_transfer(uuid,bigint,text) to authenticated;
grant execute on function public.lagos_hustle_billboards() to authenticated;


create or replace function public.set_lagos_auto_debit(_enabled boolean)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid;
begin
 select id into pid from public.players where user_id=auth.uid();
 if pid is null then raise exception 'Player not found'; end if;
 update public.lagos_hustle_state set auto_debit=_enabled,updated_at=now() where player_id=pid;
 return json_build_object('auto_debit',_enabled);
end $$;
grant execute on function public.set_lagos_auto_debit(boolean) to authenticated;
