-- Lagos Hustle compatibility repair: restore missing live state tables and character initialization RPC.
create table if not exists public.lagos_hustle_state(
 player_id uuid primary key references public.players(id) on delete cascade,
 background text not null default 'lapo_hustler' check(background in ('nepo_baby','lapo_hustler','japa_returnee')),
 hunger numeric(5,2) not null default 50, energy numeric(5,2) not null default 50, hygiene numeric(5,2) not null default 50,
 bladder numeric(5,2) not null default 50, fun numeric(5,2) not null default 50, social numeric(5,2) not null default 50,
 health numeric(5,2) not null default 100, social_status numeric(5,2) not null default 40, tech_skill numeric(5,2) not null default 0,
 corporate_skill numeric(5,2) not null default 0, street_smarts numeric(5,2) not null default 0, haggling numeric(5,2) not null default 0,
 corporate_influence numeric(5,2) not null default 0, stamina numeric(5,2) not null default 100, decay_multiplier numeric(5,2) not null default 1,
 hospitalized boolean not null default false, housing_tier integer not null default 1, housing_value bigint not null default 100000,
 rent_due_at timestamptz not null default now()+interval '10 minutes', last_tick_at timestamptz not null default now(),
 auto_debit boolean not null default false, active_event text, event_expires_at timestamptz, updated_at timestamptz not null default now()
);
create table if not exists public.lagos_hustle_chat(id uuid primary key default gen_random_uuid(),player_id uuid references public.players(id) on delete cascade,display_name text not null,message text not null,location_id uuid references public.locations(id) on delete set null,created_at timestamptz not null default now());
create table if not exists public.lagos_hustle_transfers(id uuid primary key default gen_random_uuid(),sender_player_id uuid not null references public.players(id) on delete cascade,receiver_player_id uuid not null references public.players(id) on delete cascade,amount bigint not null check(amount>0),kind text not null default 'cash',created_at timestamptz not null default now());
create table if not exists public.lagos_hustle_pos(player_id uuid primary key references public.players(id) on delete cascade,capital bigint not null default 100000,hourly_yield bigint not null default 5000,upkeep bigint not null default 1500,enabled boolean not null default true,last_yield_at timestamptz not null default now());
create table if not exists public.lagos_hustle_billboards(id uuid primary key default gen_random_uuid(),title text not null,message text not null,tone text not null default 'emerald',location_id uuid references public.locations(id) on delete set null,priority integer not null default 0,active boolean not null default true,expires_at timestamptz,created_at timestamptz not null default now());

alter table public.lagos_hustle_state enable row level security;
alter table public.lagos_hustle_chat enable row level security;
alter table public.lagos_hustle_transfers enable row level security;
alter table public.lagos_hustle_pos enable row level security;
alter table public.lagos_hustle_billboards enable row level security;
do $$begin create policy lh_state_read on public.lagos_hustle_state for select to authenticated using(player_id in(select id from public.players where user_id=auth.uid()));exception when duplicate_object then null;end$$;
do $$begin create policy lh_chat_read on public.lagos_hustle_chat for select to authenticated using(true);exception when duplicate_object then null;end$$;
do $$begin create policy lh_transfer_read on public.lagos_hustle_transfers for select to authenticated using(sender_player_id in(select id from public.players where user_id=auth.uid()) or receiver_player_id in(select id from public.players where user_id=auth.uid()));exception when duplicate_object then null;end$$;

create or replace function public.initialize_lagos_hustle(_background text)
returns json language plpgsql security definer set search_path=public as $$
declare p public.players; bg text; initial_stat numeric; start_balance bigint; tier_no integer; house_value bigint; rent bigint;
begin
 select * into p from public.players where user_id=auth.uid() for update;
 if not found then raise exception 'Player not found'; end if;
 bg:=case when _background in('nepo_baby','lapo_hustler','japa_returnee') then _background else 'lapo_hustler' end;
 initial_stat:=case bg when 'nepo_baby' then 100 when 'japa_returnee' then 75 else 50 end;
 start_balance:=case bg when 'nepo_baby' then 3500000 when 'japa_returnee' then 500000 else 15000 end;
 tier_no:=case bg when 'nepo_baby' then 3 when 'japa_returnee' then 2 else 1 end;
 house_value:=case bg when 'nepo_baby' then 6000000 when 'japa_returnee' then 1000000 else 100000 end;
 rent:=case bg when 'nepo_baby' then 200000 when 'japa_returnee' then 45000 else 8000 end;
 update public.players set balance=start_balance,background=bg,energy=initial_stat,hunger=initial_stat,health=100,skill_tech=case when bg='japa_returnee' then 45 else 0 end,skill_hustle=case when bg='lapo_hustler' then 25 else 0 end,skill_street=case when bg='lapo_hustler' then 20 else 0 end,skill_corporate=case when bg='nepo_baby' then 30 else 0 end,title=case bg when 'nepo_baby' then 'Island Big Boy' when 'japa_returnee' then 'Japa Returnee' else 'Mainland Hustler' end,updated_at=now() where id=p.id;
 insert into public.lagos_hustle_state(player_id,background,hunger,energy,hygiene,bladder,fun,social,health,social_status,tech_skill,corporate_skill,street_smarts,haggling,corporate_influence,stamina,decay_multiplier,housing_tier,housing_value,rent_due_at,last_tick_at)
 values(p.id,bg,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,100,case bg when 'nepo_baby' then 65 when 'japa_returnee' then 55 else 40 end,case when bg='japa_returnee' then 45 else 0 end,case when bg='nepo_baby' then 20 else 0 end,case when bg='lapo_hustler' then 20 else 0 end,case when bg='lapo_hustler' then 25 else 0 end,case when bg='nepo_baby' then 30 else 0 end,case when bg='lapo_hustler' then 115 else 100 end,case when bg='nepo_baby' then 1.2 else 1 end,tier_no,house_value,now()+interval '10 minutes',now())
 on conflict(player_id) do update set background=excluded.background,hunger=excluded.hunger,energy=excluded.energy,hygiene=excluded.hygiene,bladder=excluded.bladder,fun=excluded.fun,social=excluded.social,health=excluded.health,social_status=excluded.social_status,tech_skill=excluded.tech_skill,corporate_skill=excluded.corporate_skill,street_smarts=excluded.street_smarts,haggling=excluded.haggling,corporate_influence=excluded.corporate_influence,stamina=excluded.stamina,decay_multiplier=excluded.decay_multiplier,housing_tier=excluded.housing_tier,housing_value=excluded.housing_value,rent_due_at=excluded.rent_due_at,hospitalized=false,updated_at=now();
 insert into public.user_stats(user_id,hunger,energy,hygiene,bladder,fun,health,last_updated,generator_on) values(auth.uid(),initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,now(),false) on conflict(user_id) do update set hunger=excluded.hunger,energy=excluded.energy,hygiene=excluded.hygiene,bladder=excluded.bladder,fun=excluded.fun,health=100,updated_at=now();
 update public.profiles set cash_balance=start_balance,social_status=case bg when 'nepo_baby' then 65 when 'japa_returnee' then 55 else 40 end,skill_tech=case when bg='japa_returnee' then 45 else 0 end,skill_hustle=case when bg='lapo_hustler' then 25 else 0 end,housing_tier=tier_no,current_location='mushin',equipped_phone='cheap_android',equipped_vehicle='none' where user_id=auth.uid();
 insert into public.lagos_hustle_pos(player_id) values(p.id) on conflict(player_id) do nothing;
 return json_build_object('background',bg,'balance',start_balance,'housing_tier',tier_no,'rent',rent);
end $$;
grant execute on function public.initialize_lagos_hustle(text) to authenticated;
