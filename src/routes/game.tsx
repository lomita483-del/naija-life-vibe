-- Server-timed work shifts, gradual sleep, rebalanced pay and diminishing returns.
-- Safe: creates new tables/functions only and never edits players, auth or saved progress.
-- Self-contained: it also creates the home-action table and cancel function if an earlier migration never ran.

create table if not exists public.lagos_hustle_home_actions (
 player_id uuid primary key references public.players(id) on delete cascade,
 action text not null,
 started_at timestamptz not null,
 ready_at timestamptz not null
);
alter table public.lagos_hustle_home_actions enable row level security;
drop policy if exists "Players can view own home action" on public.lagos_hustle_home_actions;
create policy "Players can view own home action" on public.lagos_hustle_home_actions
 for select using (player_id in (select id from public.players where user_id=auth.uid()));

create or replace function public.lagos_hustle_cancel_home_action()
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; removed integer;
begin
 select id into pid from public.players where user_id=auth.uid();
 if pid is null then raise exception 'Player not found'; end if;
 delete from public.lagos_hustle_home_actions where player_id=pid;
 get diagnostics removed = row_count;
 return json_build_object('cancelled',removed>0);
end $$;
grant execute on function public.lagos_hustle_cancel_home_action() to authenticated;

create table if not exists public.lagos_hustle_work_shifts (
 player_id uuid primary key references public.players(id) on delete cascade,
 action text not null,
 started_at timestamptz not null,
 ready_at timestamptz not null,
 cooldown_until timestamptz not null default now(),
 finished boolean not null default false
);
alter table public.lagos_hustle_work_shifts enable row level security;
drop policy if exists "Players can view own work shift" on public.lagos_hustle_work_shifts;
create policy "Players can view own work shift" on public.lagos_hustle_work_shifts
 for select using (player_id in (select id from public.players where user_id=auth.uid()));

create table if not exists public.lagos_hustle_work_history (
 id bigserial primary key,
 player_id uuid not null references public.players(id) on delete cascade,
 action text not null,
 finished_at timestamptz not null default now()
);
create index if not exists lagos_hustle_work_history_lookup on public.lagos_hustle_work_history(player_id,action,finished_at desc);
alter table public.lagos_hustle_work_history enable row level security;

-- Home activities: sleep only when tired, and it takes longer. Jobs are no longer home actions.
alter table public.lagos_hustle_home_actions drop constraint if exists lagos_hustle_home_actions_action_check;
alter table public.lagos_hustle_home_actions add constraint lagos_hustle_home_actions_action_check check (action in ('eat_amala','bath','restroom','sleep','tech_shift','watch_tv'));

create or replace function public.lagos_hustle_begin_home_action(_action text)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; duration integer; existing public.lagos_hustle_home_actions; current_energy numeric;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 if _action not in ('eat_amala','bath','restroom','sleep','watch_tv') then raise exception 'Invalid home activity'; end if;
 if _action='sleep' then
  select energy into current_energy from public.lagos_hustle_state where player_id=pid;
  if coalesce(current_energy,0)>35 then raise exception 'You are not tired enough to sleep yet.'; end if;
 end if;
 duration:=case _action when 'eat_amala' then 8 when 'bath' then 12 when 'restroom' then 5 when 'watch_tv' then 10 else 30 end;
 select * into existing from public.lagos_hustle_home_actions where player_id=pid for update;
 if found and existing.ready_at>now() then raise exception 'Finish your current home activity first.'; end if;
 insert into public.lagos_hustle_home_actions(player_id,action,started_at,ready_at) values(pid,_action,now(),now()+make_interval(secs=>duration))
 on conflict(player_id) do update set action=excluded.action,started_at=excluded.started_at,ready_at=excluded.ready_at;
 return json_build_object('action',_action,'duration_seconds',duration,'ready_at',now()+make_interval(secs=>duration));
end $$;
grant execute on function public.lagos_hustle_begin_home_action(text) to authenticated;

create or replace function public.lagos_hustle_begin_work_shift(_action text)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; s public.lagos_hustle_state; w public.lagos_hustle_work_shifts; duration integer; energy_cost numeric; wait_s integer;
begin
 select id into pid from public.players where user_id=auth.uid() for update;
 if pid is null then raise exception 'Player not found'; end if;
 if _action not in ('tech_shift','frontend_dev','tech_lead','market_shift','wholesale','import_export','management','bank_manager','md','creator','brand_deal') then raise exception 'Invalid job'; end if;
 select * into s from public.lagos_hustle_state where player_id=pid for update;
 if s.hospitalized then raise exception 'You are hospitalized. Recover first.'; end if;
 duration:=case _action when 'tech_shift' then 30 when 'frontend_dev' then 45 when 'tech_lead' then 75 when 'market_shift' then 40 when 'wholesale' then 60 when 'import_export' then 90 when 'management' then 50 when 'bank_manager' then 70 when 'md' then 120 when 'creator' then 30 else 60 end;
 energy_cost:=case _action when 'tech_shift' then 30 when 'frontend_dev' then 35 when 'tech_lead' then 45 when 'market_shift' then 40 when 'wholesale' then 45 when 'import_export' then 55 when 'management' then 35 when 'bank_manager' then 45 when 'md' then 50 when 'creator' then 20 else 0 end;
 if _action='frontend_dev' and s.tech_skill<25 then raise exception 'Frontend Dev requires Tech Skill 25.'; end if;
 if _action='tech_lead' and s.tech_skill<70 then raise exception 'Senior Tech Lead requires Tech Skill 70.'; end if;
 if _action='wholesale' and s.haggling<30 then raise exception 'Wholesale Distributor requires Haggling 30.'; end if;
 if _action='import_export' and (s.street_smarts<60 or s.haggling<60) then raise exception 'Import/Export requires Street Smarts 60 and Haggling 60.'; end if;
 if _action='management' and s.corporate_influence<15 then raise exception 'Management Trainee requires Corporate Influence 15.'; end if;
 if _action='bank_manager' and s.corporate_influence<50 then raise exception 'Bank Manager requires Corporate Influence 50.'; end if;
 if _action='md' and s.corporate_influence<80 then raise exception 'V.I. Managing Director requires Corporate Influence 80.'; end if;
 if _action='brand_deal' and s.social_status<70 then raise exception 'Brand deals require Social Status 70.'; end if;
 if energy_cost>s.energy then raise exception 'Not enough Energy for this shift. Rest first.'; end if;
 select * into w from public.lagos_hustle_work_shifts where player_id=pid for update;
 if found then
  if not w.finished and w.ready_at>now() then raise exception 'Finish your current shift first.'; end if;
  if w.cooldown_until>now() then
   wait_s:=ceil(extract(epoch from (w.cooldown_until-now())))::int;
   raise exception 'You need to rest for % more seconds before another shift.', wait_s;
  end if;
 end if;
 insert into public.lagos_hustle_work_shifts(player_id,action,started_at,ready_at,cooldown_until,finished)
 values(pid,_action,now(),now()+make_interval(secs=>duration),now(),false)
 on conflict(player_id) do update set action=excluded.action,started_at=excluded.started_at,ready_at=excluded.ready_at,cooldown_until=excluded.cooldown_until,finished=false;
 return json_build_object('action',_action,'duration_seconds',duration,'energy_cost',energy_cost,'ready_at',now()+make_interval(secs=>duration));
end $$;
grant execute on function public.lagos_hustle_begin_work_shift(text) to authenticated;

create or replace function public.lagos_hustle_cancel_work_shift()
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; removed integer;
begin
 select id into pid from public.players where user_id=auth.uid();
 if pid is null then raise exception 'Player not found'; end if;
 delete from public.lagos_hustle_work_shifts where player_id=pid and finished=false;
 get diagnostics removed = row_count;
 return json_build_object('cancelled',removed>0);
end $$;
grant execute on function public.lagos_hustle_cancel_work_shift() to authenticated;

create or replace function public.lagos_hustle_work_status()
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid; w public.lagos_hustle_work_shifts;
begin
 select id into pid from public.players where user_id=auth.uid();
 if pid is null then return json_build_object('active',false,'cooldown_seconds',0); end if;
 select * into w from public.lagos_hustle_work_shifts where player_id=pid;
 if not found then return json_build_object('active',false,'cooldown_seconds',0); end if;
 return json_build_object(
  'active',(not w.finished),
  'action',w.action,
  'duration_seconds',greatest(1,round(extract(epoch from (w.ready_at-w.started_at)))::int),
  'seconds_left',greatest(0,ceil(extract(epoch from (w.ready_at-now())))::int),
  'cooldown_seconds',greatest(0,ceil(extract(epoch from (w.cooldown_until-now())))::int)
 );
end $$;
grant execute on function public.lagos_hustle_work_status() to authenticated;

create or replace function public.lagos_hustle_action(_action text)
returns json language plpgsql security definer set search_path=public as $$
declare pid uuid;s public.lagos_hustle_state;p public.players;cost bigint:=0;reward bigint:=0;energy_cost numeric:=0;message text:='';skill_gain numeric:=0;new_h numeric;new_e numeric;new_hy numeric;new_b numeric;new_f numeric;new_s numeric;new_health numeric; payout_mult numeric:=1; is_job boolean:=false; dim numeric:=1; repeats integer:=0;
begin
 select id into pid from public.players where user_id=auth.uid();if pid is null then raise exception 'Player not found';end if;select * into s from public.lagos_hustle_state where player_id=pid for update;select * into p from public.players where id=pid for update;
 is_job:=_action in ('tech_shift','frontend_dev','tech_lead','market_shift','wholesale','import_export','management','bank_manager','md','creator','brand_deal');
 if _action in ('eat_amala','bath','restroom','sleep','watch_tv') then
   if not exists(select 1 from public.lagos_hustle_home_actions a where a.player_id=pid and a.action=_action and a.ready_at<=now()) then
     raise exception 'This home activity has not finished yet. Start it from your home scene and wait for the timer.';
   end if;
 end if;
 if is_job then
   if not exists(select 1 from public.lagos_hustle_work_shifts w where w.player_id=pid and w.action=_action and not w.finished and w.ready_at<=now()) then
     raise exception 'Start this shift and wait for the timer before collecting pay.';
   end if;
 end if;
 if s.hospitalized and _action<>'hospital' then raise exception 'You are hospitalized. Recover first.';end if;
 if s.active_event like 'Market price surge%' and coalesce(s.event_expires_at,now())>now() then payout_mult:=2;end if;
 if s.hunger<20 or s.energy<20 then payout_mult:=payout_mult*.5;end if;
 if _action='watch_tv' then new_f=least(100,s.fun+15);message='You watched TV and unwound.';
 elsif _action='eat_amala' then cost=1200;new_h=least(100,s.hunger+35);new_health=least(100,s.health+5);new_b=greatest(0,s.bladder-10);message='Amala + Ewedu + assorted restored you.';
 elsif _action='tech_shift' then energy_cost=30;reward=3000*payout_mult;skill_gain=5;message='CcHub Tech Intern shift complete.';
 elsif _action='frontend_dev' then if s.tech_skill<25 then raise exception 'Frontend Dev requires Tech Skill 25.';end if;energy_cost=35;reward=15000*payout_mult;skill_gain=7;message='Frontend Developer shift complete.';
 elsif _action='tech_lead' then if s.tech_skill<70 then raise exception 'Senior Tech Lead requires Tech Skill 70.';end if;energy_cost=45;reward=44000*payout_mult;skill_gain=4;message='Senior Tech Lead shift complete.';
 elsif _action='market_shift' then energy_cost=40;reward=(2000+floor(random()*2701))*payout_mult;skill_gain=4;message='Balogun Trader shift complete.';
 elsif _action='wholesale' then if s.haggling<30 then raise exception 'Wholesale Distributor requires Haggling 30.';end if;energy_cost=45;reward=(5000+floor(random()*7701))*payout_mult;skill_gain=5;message='Wholesale distribution run complete.';
 elsif _action='import_export' then if s.street_smarts<60 or s.haggling<60 then raise exception 'Import/Export requires Street Smarts 60 and Haggling 60.';end if;energy_cost=55;reward=(12500+floor(random()*31251))*payout_mult;message='Import/Export deal settled.';
 elsif _action='management' then if s.corporate_influence<15 then raise exception 'Management Trainee requires Corporate Influence 15.';end if;energy_cost=35;reward=9000*payout_mult;message='Management Trainee shift complete.';
 elsif _action='bank_manager' then if s.corporate_influence<50 then raise exception 'Bank Manager requires Corporate Influence 50.';end if;energy_cost=45;reward=22500*payout_mult;message='Bank Manager shift complete.';
 elsif _action='md' then if s.corporate_influence<80 then raise exception 'V.I. Managing Director requires Corporate Influence 80.';end if;energy_cost=50;reward=37500*payout_mult;message='V.I. Managing Director shift complete.';
 elsif _action='creator' then energy_cost=20;new_s=least(100,s.social_status+8);reward=(1500+floor(random()*1901))*payout_mult;message='Reel posted — social status boosted.';
 elsif _action='brand_deal' then if s.social_status<70 then raise exception 'Brand deals require Social Status 70.';end if;reward=19000*payout_mult;message='Brand deal paid.';
 elsif _action='quilox' then cost=25000;energy_cost=20;new_f=least(100,s.fun+50);new_s=least(100,s.social_status+30);message='Quilox boosted Fun and Social Status.';
 elsif _action='club_cubana' then cost=40000;energy_cost=25;new_f=least(100,s.fun+55);new_s=least(100,s.social_status+35);message='Club Cubana night out complete.';
 elsif _action='beach' then cost=5000;new_f=least(100,s.fun+20);new_s=least(100,s.social_status+15);message='Elegushi Beach refreshed you.';
 elsif _action='bath' then new_hy=100;message='Fresh! Hygiene restored.';
 elsif _action='restroom' then new_b=100;message='Bladder restored.';
 elsif _action='sleep' then if s.energy>35 then raise exception 'You are not tired enough to sleep yet.';end if;new_e=least(100,s.energy+60);new_h=greatest(0,s.hunger-8);message='You slept and recovered Energy. You can only sleep again once you are tired.';
 elsif _action='crypto' then cost=50000;if random()<.5 then reward=75000+floor(random()*150001);else reward=0;end if;message=case when reward>0 then 'Crypto/FX win — volatile market paid.' else 'Crypto/FX loss — the market moved against you.' end;
 elsif _action='pos_setup' then cost=100000;if p.balance<cost then raise exception 'POS setup needs ₦100,000.';end if;insert into public.lagos_hustle_pos(player_id) values(pid) on conflict do nothing;message='POS stand opened.';
 elsif _action='pos_collect' then reward=coalesce((select greatest(0,extract(epoch from(now()-last_yield_at))/3600)::bigint*hourly_yield from public.lagos_hustle_pos where player_id=pid and enabled),0);update public.lagos_hustle_pos set last_yield_at=now() where player_id=pid;message='POS yield collected.';
 elsif _action='hospital' then cost=30000;if p.balance<cost then raise exception 'Hospital recovery needs ₦30,000.';end if;new_h=60;new_e=60;new_health=100;new_hy=70;new_b=70;new_f=60;new_s=60;message='Emergency recovery complete.';
 elsif _action='generator' then cost=15000;new_health=least(100,s.health+5);message='Generator fuel bought; home power restored.';
 elsif _action='airtime' then cost=1000;message='Airtime sent.';
 else raise exception 'Unknown action';end if;
 if is_job and reward>0 then
   select count(*) into repeats from public.lagos_hustle_work_history h where h.player_id=pid and h.action=_action and h.finished_at>now()-interval '30 minutes';
   dim:=greatest(.4,1-.12*repeats);
   reward:=floor(reward*dim);
   if dim<1 then message:=message||' Diminishing returns x'||round(dim,2)||' for repeating this job.'; end if;
 end if;
 if cost>0 and p.balance<cost then raise exception 'Insufficient funds.';end if;if energy_cost>s.energy then raise exception 'Not enough Energy.';end if;
 new_h:=coalesce(new_h,s.hunger);new_e:=coalesce(new_e,s.energy-energy_cost);new_hy:=coalesce(new_hy,s.hygiene);new_b:=coalesce(new_b,s.bladder);new_f:=coalesce(new_f,s.fun);new_s:=coalesce(new_s,s.social_status);new_health:=coalesce(new_health,s.health);
 update public.players set balance=balance-cost+reward,updated_at=now() where id=pid;
 update public.lagos_hustle_state set hunger=new_h,energy=new_e,hygiene=new_hy,bladder=new_b,fun=new_f,social=new_s,health=new_health,tech_skill=least(100,tech_skill+case when _action in ('tech_shift','frontend_dev','tech_lead') then skill_gain else 0 end),haggling=least(100,haggling+case when _action in ('market_shift','wholesale','import_export') then skill_gain else 0 end),street_smarts=least(100,street_smarts+case when _action in ('market_shift','import_export') then skill_gain else 0 end),corporate_influence=least(100,corporate_influence+case when _action in ('management','bank_manager','md') then 5 else 0 end),social_status=new_s,hospitalized=case when _action='hospital' then false else (new_health<=0 or new_h<=0) end,updated_at=now() where player_id=pid;
 delete from public.lagos_hustle_home_actions where player_id=pid and action=_action;
 if is_job then
   insert into public.lagos_hustle_work_history(player_id,action) values(pid,_action);
   delete from public.lagos_hustle_work_history where player_id=pid and finished_at<now()-interval '1 day';
   update public.lagos_hustle_work_shifts set finished=true,cooldown_until=now()+make_interval(secs=>20+floor(extract(epoch from(ready_at-started_at))/3)) where player_id=pid;
 end if;
 return json_build_object('message',message,'cost',cost,'reward',reward,'balance',(select balance from public.players where id=pid));
end $$;
grant execute on function public.lagos_hustle_action(text) to authenticated;
