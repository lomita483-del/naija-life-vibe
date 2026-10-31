-- Phase 1: needs pacing and safe legacy initialization.
-- This migration only repairs rows whose six needs are all zero; all other saved state is preserved.
update public.lagos_hustle_state
set hunger=60, energy=60, hygiene=60, bladder=60, fun=60, social=60,
    health=case when health<=0 then 100 else health end,
    last_tick_at=now(), updated_at=now()
where hunger=0 and energy=0 and hygiene=0 and bladder=0 and fun=0 and social=0;

update public.players p
set hunger=60, energy=60, updated_at=now()
from public.lagos_hustle_state s
where s.player_id=p.id
  and s.hunger=60 and s.energy=60 and s.hygiene=60 and s.bladder=60 and s.fun=60 and s.social=60
  and p.hunger=0 and p.energy=0;

-- New characters start comfortably healthy; background affects the starting point but
-- every needs value stays in the requested 70-100 range.
create or replace function public.initialize_lagos_hustle(_background text)
returns json language plpgsql security definer set search_path=public as $$
declare p public.players; bg text; initial_stat numeric; start_balance bigint; tier integer; house_value bigint; rent bigint;
begin
  select * into p from public.players where user_id=auth.uid() for update;
  if not found then raise exception 'Player not found'; end if;
  bg := case when _background in ('nepo_baby','lapo_hustler','japa_returnee') then _background else 'lapo_hustler' end;
  initial_stat := case bg when 'nepo_baby' then 100 when 'japa_returnee' then 85 else 75 end;
  start_balance := case bg when 'nepo_baby' then 3500000 when 'japa_returnee' then 500000 else 15000 end;
  tier := case bg when 'nepo_baby' then 3 when 'japa_returnee' then 2 else 1 end;
  house_value := case bg when 'nepo_baby' then 6000000 when 'japa_returnee' then 1000000 else 100000 end;
  rent := case bg when 'nepo_baby' then 200000 when 'japa_returnee' then 45000 else 8000 end;
  update public.players set balance=start_balance, background=initcap(replace(bg,'_',' ')), energy=initial_stat, hunger=initial_stat, updated_at=now() where id=p.id;
  insert into public.lagos_hustle_state(player_id,background,hunger,energy,hygiene,bladder,fun,social,health,social_status,tech_skill,corporate_skill,street_smarts,haggling,corporate_influence,stamina,decay_multiplier,housing_tier,housing_value,rent_due_at,last_tick_at)
  values(p.id,bg,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,initial_stat,100,
    case bg when 'nepo_baby' then 65 when 'japa_returnee' then 55 else 40 end,
    case bg when 'japa_returnee' then 45 else 0 end,case bg when 'nepo_baby' then 20 else 0 end,
    case bg when 'lapo_hustler' then 25 else 0 end,case bg when 'lapo_hustler' then 20 else 0 end,
    case bg when 'nepo_baby' then 30 else 0 end,case bg when 'lapo_hustler' then 115 else 100 end,
    case bg when 'nepo_baby' then 1.2 else 1 end,tier,house_value,now()+interval '10 minutes',now())
  on conflict(player_id) do update set background=excluded.background,hunger=excluded.hunger,energy=excluded.energy,
    hygiene=excluded.hygiene,bladder=excluded.bladder,fun=excluded.fun,social=excluded.social,health=100,
    social_status=excluded.social_status,tech_skill=excluded.tech_skill,corporate_skill=excluded.corporate_skill,
    street_smarts=excluded.street_smarts,haggling=excluded.haggling,corporate_influence=excluded.corporate_influence,
    stamina=excluded.stamina,decay_multiplier=excluded.decay_multiplier,housing_tier=excluded.housing_tier,
    housing_value=excluded.housing_value,rent_due_at=excluded.rent_due_at,last_tick_at=now(),
    hospitalized=false,updated_at=now();
  insert into public.lagos_hustle_pos(player_id) values(p.id) on conflict do nothing;
  return json_build_object('background',bg,'balance',start_balance,'housing_tier',tier,'rent',rent,'initial_needs',initial_stat,'health',100);
end $$;

-- tick_lagos_hustle is time-based, so 15-second polling does not accelerate decay.
-- Each need loses about one point every 4-6 minutes while the player is active.
create or replace function public.tick_lagos_hustle()
returns json language plpgsql security definer set search_path=public as $$
declare
  pid uuid; s public.lagos_hustle_state; p public.players;
  elapsed_minutes numeric; m numeric; rent_due bigint; evicted boolean:=false;
  new_h numeric; new_e numeric; new_hy numeric; new_b numeric; new_f numeric; new_s numeric;
  new_health numeric; event text;
begin
  select id into pid from public.players where user_id=auth.uid();
  if pid is null then raise exception 'Player not found'; end if;
  select * into s from public.lagos_hustle_state where player_id=pid for update;
  if not found then
    perform public.get_lagos_hustle_state();
    select * into s from public.lagos_hustle_state where player_id=pid for update;
  end if;
  select * into p from public.players where id=pid for update;
  elapsed_minutes:=greatest(0,least(30,extract(epoch from (now()-coalesce(s.last_tick_at,now())))/60.0));
  m:=coalesce(s.decay_multiplier,1);
  new_h:=greatest(0,s.hunger-(elapsed_minutes/4.5)*m);
  new_e:=greatest(0,s.energy-(elapsed_minutes/5.0)*m);
  new_hy:=greatest(0,s.hygiene-(elapsed_minutes/5.5)*m);
  new_b:=greatest(0,s.bladder-(elapsed_minutes/4.0)*m);
  new_f:=greatest(0,s.fun-(elapsed_minutes/6.0)*m);
  new_s:=greatest(0,s.social-(elapsed_minutes/6.0)*m);
  new_health:=greatest(0,s.health-case when new_h<=0 or new_e<=0 then elapsed_minutes/10.0 else 0 end);

  if now()>=s.rent_due_at then
    rent_due:=case s.housing_tier when 1 then 8000 when 2 then 45000 when 3 then 200000 else 1500000 end;
    if p.balance>=rent_due then
      update public.players set balance=balance-rent_due,updated_at=now() where id=pid;
      update public.lagos_hustle_state set rent_due_at=now()+interval '10 minutes' where player_id=pid;
    else
      evicted:=true; new_f:=greatest(0,new_f-10); new_s:=greatest(0,new_s-10);
      update public.lagos_hustle_state set housing_tier=1,housing_value=100000,rent_due_at=now()+interval '10 minutes' where player_id=pid;
    end if;
  end if;

  event:=case floor(random()*3)::int
    when 0 then 'LASTMA / Police checkpoint: choose a route and keep your documents ready.'
    when 1 then 'NEPA power outage: home rest is weaker until generator fuel is available.'
    else 'Market price movement: watch the market before your next shift.' end;
  update public.lagos_hustle_state
  set hunger=new_h,energy=new_e,hygiene=new_hy,bladder=new_b,fun=new_f,social=new_s,
      health=new_health,hospitalized=(new_health<=0),active_event=event,
      event_expires_at=now()+interval '5 minutes',last_tick_at=now(),updated_at=now()
  where player_id=pid;
  return public.get_lagos_hustle_state() || json_build_object('evicted',evicted,'event',event);
end $$;

grant execute on function public.initialize_lagos_hustle(text) to authenticated;
grant execute on function public.tick_lagos_hustle() to authenticated;
