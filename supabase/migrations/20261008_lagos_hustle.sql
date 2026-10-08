-- Lagos Hustle simulator systems
create table if not exists public.lagos_hustle_state (
  player_id uuid primary key references public.players(id) on delete cascade,
  background text not null default 'lapo_hustler' check (background in ('nepo_baby','lapo_hustler')),
  hunger numeric(5,2) not null default 50,
  energy numeric(5,2) not null default 50,
  hygiene numeric(5,2) not null default 50,
  bladder numeric(5,2) not null default 50,
  fun numeric(5,2) not null default 50,
  social numeric(5,2) not null default 50,
  tech_skill numeric(5,2) not null default 0,
  corporate_skill numeric(5,2) not null default 0,
  hospitalized boolean not null default false,
  housing_tier integer not null default 1,
  housing_value bigint not null default 100000,
  rent_due_at timestamptz not null default (now() + interval '7 minutes'),
  last_tick_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lagos_hustle_chat (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  display_name text not null,
  message text not null check (char_length(message) between 1 and 300),
  created_at timestamptz not null default now()
);

create index if not exists lagos_hustle_chat_created_at_idx on public.lagos_hustle_chat(created_at desc);
create index if not exists lagos_hustle_state_rent_idx on public.lagos_hustle_state(rent_due_at);

alter table public.lagos_hustle_state enable row level security;
alter table public.lagos_hustle_chat enable row level security;

drop policy if exists "players read hustle state" on public.lagos_hustle_state;
create policy "players read hustle state" on public.lagos_hustle_state for select to authenticated using (true);

drop policy if exists "players insert own hustle state" on public.lagos_hustle_state;
create policy "players insert own hustle state" on public.lagos_hustle_state for insert to authenticated with check (
  player_id in (select id from public.players where user_id = auth.uid())
);

drop policy if exists "players update own hustle state" on public.lagos_hustle_state;
create policy "players update own hustle state" on public.lagos_hustle_state for update to authenticated using (
  player_id in (select id from public.players where user_id = auth.uid())
) with check (
  player_id in (select id from public.players where user_id = auth.uid())
);

drop policy if exists "players read chat" on public.lagos_hustle_chat;
create policy "players read chat" on public.lagos_hustle_chat for select to authenticated using (true);

drop policy if exists "players send chat" on public.lagos_hustle_chat;
create policy "players send chat" on public.lagos_hustle_chat for insert to authenticated with check (
  player_id in (select id from public.players where user_id = auth.uid())
  and char_length(trim(message)) between 1 and 300
);

create or replace function public.initialize_lagos_hustle(_background text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.players;
  bg text := case when _background = 'nepo_baby' then 'nepo_baby' else 'lapo_hustler' end;
  initial_stat numeric := case when bg = 'nepo_baby' then 100 else 50 end;
  start_balance bigint := case when bg = 'nepo_baby' then 2500000 else 15000 end;
  tier integer := case when bg = 'nepo_baby' then 3 else 1 end;
  house_value bigint := case when bg = 'nepo_baby' then 2500000 else 100000 end;
  rent bigint := case when bg = 'nepo_baby' then 150000 else 5000 end;
begin
  select * into p from public.players where user_id = auth.uid() for update;
  if not found then raise exception 'Player not found'; end if;

  update public.players set balance = start_balance, background = initcap(replace(bg, '_', ' ')), energy = initial_stat, hunger = initial_stat, updated_at = now()
  where id = p.id;

  insert into public.lagos_hustle_state(player_id, background, hunger, energy, hygiene, bladder, fun, social, housing_tier, housing_value, rent_due_at, last_tick_at)
  values (p.id, bg, initial_stat, initial_stat, initial_stat, initial_stat, initial_stat, initial_stat, tier, house_value, now() + interval '7 minutes', now())
  on conflict (player_id) do update set
    background = excluded.background,
    hunger = excluded.hunger,
    energy = excluded.energy,
    hygiene = excluded.hygiene,
    bladder = excluded.bladder,
    fun = excluded.fun,
    social = excluded.social,
    housing_tier = excluded.housing_tier,
    housing_value = excluded.housing_value,
    rent_due_at = excluded.rent_due_at,
    hospitalized = false,
    updated_at = now();

  return json_build_object('background',bg,'balance',start_balance,'initial_stat',initial_stat,'rent',rent,'housing_tier',tier);
end $$;

create or replace function public.get_lagos_hustle_state()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid;
  s public.lagos_hustle_state;
  p public.players;
begin
  select id into pid from public.players where user_id = auth.uid();
  if pid is null then return null; end if;
  select * into s from public.lagos_hustle_state where player_id = pid;
  if not found then
    insert into public.lagos_hustle_state(player_id, background, hunger, energy, hygiene, bladder, fun, social, housing_tier, housing_value, rent_due_at)
    values (
      pid,
      case when lower(p.background) like '%nepo%' then 'nepo_baby' else 'lapo_hustler' end,
      case when lower(p.background) like '%nepo%' then 100 else greatest(0,least(100,p.hunger)) end,
      case when lower(p.background) like '%nepo%' then 100 else greatest(0,least(100,p.energy)) end,
      case when lower(p.background) like '%nepo%' then 100 else 50 end,
      case when lower(p.background) like '%nepo%' then 100 else 50 end,
      case when lower(p.background) like '%nepo%' then 100 else 50 end,
      case when lower(p.background) like '%nepo%' then 100 else 50 end,
      case when lower(p.background) like '%nepo%' then 3 else 1 end,
      case when lower(p.background) like '%nepo%' then 2500000 else 100000 end,
      now() + interval '7 minutes'
    );
    select * into s from public.lagos_hustle_state where player_id = pid;
  end if;
  select * into p from public.players where id = pid;
  return json_build_object(
    'player_id',s.player_id,'background',s.background,'hunger',s.hunger,'energy',s.energy,'hygiene',s.hygiene,
    'bladder',s.bladder,'fun',s.fun,'social',s.social,'tech_skill',s.tech_skill,'corporate_skill',s.corporate_skill,
    'hospitalized',s.hospitalized,'housing_tier',s.housing_tier,'housing_value',s.housing_value,'rent_due_at',s.rent_due_at,
    'balance',p.balance,'display_name',p.display_name,'username',p.username,'location_id',p.location_id
  );
end $$;

create or replace function public.tick_lagos_hustle()
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid;
  s public.lagos_hustle_state;
  p public.players;
  new_h numeric; new_e numeric; new_hy numeric; new_b numeric; new_f numeric; new_s numeric;
  rent_due bigint;
  evicted boolean := false;
begin
  select id into pid from public.players where user_id = auth.uid();
  if pid is null then raise exception 'Player not found'; end if;
  select * into s from public.lagos_hustle_state where player_id = pid for update;
  if not found then
    perform public.get_lagos_hustle_state();
    select * into s from public.lagos_hustle_state where player_id = pid for update;
  end if;
  select * into p from public.players where id = pid for update;

  new_h := greatest(0, s.hunger - 2);
  new_e := greatest(0, s.energy - 1.5);
  new_hy := greatest(0, s.hygiene - 1);
  new_b := greatest(0, s.bladder - 1.5);
  new_f := greatest(0, s.fun - 1);
  new_s := greatest(0, s.social - 1);

  if now() >= s.rent_due_at then
    rent_due := case s.housing_tier when 1 then 5000 when 2 then 30000 when 3 then 150000 else 1000000 end;
    if p.balance >= rent_due then
      update public.players set balance = balance - rent_due, updated_at = now() where id = pid;
      update public.lagos_hustle_state set rent_due_at = now() + interval '7 minutes' where player_id = pid;
    else
      evicted := true;
      new_f := greatest(0,new_f - 40);
      new_s := greatest(0,new_s - 40);
      update public.lagos_hustle_state set housing_tier=1,housing_value=100000,rent_due_at=now()+interval '7 minutes' where player_id=pid;
    end if;
  end if;

  update public.lagos_hustle_state
  set hunger=new_h, energy=new_e, hygiene=new_hy, bladder=new_b, fun=new_f, social=new_s,
      hospitalized=(new_h <= 0 or new_e <= 0), last_tick_at=now(), updated_at=now()
  where player_id=pid;

  return public.get_lagos_hustle_state() || json_build_object('evicted',evicted);
end $$;

create or replace function public.lagos_hustle_action(_action text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid; s public.lagos_hustle_state; p public.players;
  cost bigint := 0; reward bigint := 0; energy_cost numeric := 0;
  message text := ''; skill_gain numeric := 0;
  new_h numeric; new_e numeric; new_hy numeric; new_b numeric; new_f numeric; new_s numeric;
begin
  select id into pid from public.players where user_id=auth.uid();
  if pid is null then raise exception 'Player not found'; end if;
  select * into s from public.lagos_hustle_state where player_id=pid for update;
  select * into p from public.players where id=pid for update;
  if s.hospitalized then raise exception 'You are hospitalized. Recover for ₦20,000 first.'; end if;

  if _action='eat_amala' then cost=1200; new_h=least(100,s.hunger+35); new_b=greatest(0,s.bladder-10); message='Amala Shitta restored your hunger.';
  elsif _action='tech_shift' then energy_cost=30; reward=25000; skill_gain=5; message='Tech internship shift complete.';
  elsif _action='market_shift' then energy_cost=40; reward=15 + floor(random()*21); reward=reward*1000; message='Balogun Market hustle complete.';
  elsif _action='quilox' then cost=25000; energy_cost=20; new_f=least(100,s.fun+50); new_s=least(100,s.social+30); message='Quilox night out boosted Fun and Social.';
  elsif _action='beach' then cost=5000; new_f=least(100,s.fun+20); new_s=least(100,s.social+15); message='Elegushi Beach refreshed you.';
  elsif _action='corporate_shift' then
    if s.tech_skill < 50 and s.corporate_skill < 50 then raise exception 'Corporate Exec requires Tech or Corporate Skill 50+.'; end if;
    energy_cost=50; reward=120000; message='Corporate executive shift complete.';
  elsif _action='bath' then new_hy=100; message='Fresh! Hygiene restored.';
  elsif _action='restroom' then new_b=100; message='Bladder restored.';
  elsif _action='sleep' then energy_cost=0; new_e=100; new_h=greatest(0,s.hunger-15); message='You slept and restored your Energy.';
  elsif _action='hospital' then
    cost=20000;
    if p.balance < cost then raise exception 'You need ₦20,000 to leave hospital.'; end if;
    new_h=60; new_e=60; new_hy=70; new_b=70; new_f=60; new_s=60; message='Hospital recovery complete.';
  else raise exception 'Unknown action';
  end if;

  if cost > 0 and p.balance < cost then raise exception 'Insufficient funds.'; end if;
  if energy_cost > s.energy then raise exception 'Not enough Energy for this action.'; end if;

  new_h := coalesce(new_h,s.hunger);
  new_e := coalesce(new_e,s.energy-energy_cost);
  new_hy := coalesce(new_hy,s.hygiene);
  new_b := coalesce(new_b,s.bladder);
  new_f := coalesce(new_f,s.fun);
  new_s := coalesce(new_s,s.social);

  update public.players set balance=balance-cost+reward, updated_at=now() where id=pid;
  update public.lagos_hustle_state set hunger=new_h,energy=new_e,hygiene=new_hy,bladder=new_b,fun=new_f,social=new_s,
    tech_skill=least(100,tech_skill+case when _action='tech_shift' then skill_gain else 0 end),
    hospitalized=case when _action='hospital' then false else hospitalized end, updated_at=now()
  where player_id=pid;

  return json_build_object('message',message,'cost',cost,'reward',reward,'balance',(select balance from public.players where id=pid));
end $$;

create or replace function public.lagos_hustle_leaderboard()
returns table(display_name text, username text, balance bigint, housing_value bigint, net_worth bigint, background text)
language sql
security definer
set search_path=public
as $$
  select p.display_name,p.username,p.balance,s.housing_value,(p.balance+s.housing_value),s.background
  from public.players p join public.lagos_hustle_state s on s.player_id=p.id
  order by (p.balance+s.housing_value) desc
  limit 100
$$;

grant execute on function public.initialize_lagos_hustle(text) to authenticated;
grant execute on function public.get_lagos_hustle_state() to authenticated;
grant execute on function public.tick_lagos_hustle() to authenticated;
grant execute on function public.lagos_hustle_action(text) to authenticated;
grant execute on function public.lagos_hustle_leaderboard() to authenticated;

do $
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'lagos_hustle_chat'
  ) then
    alter publication supabase_realtime add table public.lagos_hustle_chat;
  end if;
end $;
