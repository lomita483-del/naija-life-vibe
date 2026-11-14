-- Gym / dance / video games as real server activities, and sales tax on paid lifestyle actions.
do $m$
declare d text; n text;
begin
  -- begin_home_action
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname='lagos_hustle_begin_home_action';
  n:=replace(d,'(''eat_amala'',''bath'',''restroom'',''sleep'',''watch_tv'')','(''eat_amala'',''bath'',''restroom'',''sleep'',''watch_tv'',''workout'',''play_games'',''dance'')');
  if n=d then raise exception 'begin patch 1 failed'; end if;
  d:=n;
  n:=replace(d,'when ''watch_tv'' then 10 else 30 end','when ''watch_tv'' then 10 when ''workout'' then 20 when ''play_games'' then 12 when ''dance'' then 15 else 30 end');
  if n=d then raise exception 'begin patch 2 failed'; end if;
  execute n;

  -- lagos_hustle_action
  select pg_get_functiondef(p.oid) into d from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname='lagos_hustle_action';
  n:=replace(d,'declare pid uuid;','declare v_tax bigint:=0; pid uuid;');
  if n=d then raise exception 'act patch 1 failed'; end if; d:=n;
  n:=replace(d,'(''eat_amala'',''bath'',''restroom'',''sleep'',''watch_tv'') then','(''eat_amala'',''bath'',''restroom'',''sleep'',''watch_tv'',''workout'',''play_games'',''dance'') then');
  if n=d then raise exception 'act patch 2 failed'; end if; d:=n;
  n:=replace(d,'elsif _action=''eat_amala'' then cost=1200;',
   'elsif _action=''workout'' then if s.energy<25 then raise exception ''You are too tired to work out.''; end if; energy_cost=15;new_f=least(100,s.fun+10);new_health=least(100,s.health+8);new_hy=greatest(0,s.hygiene-15);new_h=greatest(0,s.hunger-10);message=''Great workout! Health up, hygiene and hunger down.'';
 elsif _action=''play_games'' then energy_cost=5;new_f=least(100,s.fun+25);message=''You played video games. Fun up.'';
 elsif _action=''dance'' then energy_cost=10;new_f=least(100,s.fun+22);new_s=least(100,s.social_status+2);message=''You danced the stress away. Fun up.'';
 elsif _action=''eat_amala'' then cost=1200;');
  if n=d then raise exception 'act patch 3 failed'; end if; d:=n;
  n:=replace(d,' if is_job and reward>0 then',
   ' if cost>0 and _action in (''eat_amala'',''quilox'',''club_cubana'',''beach'',''generator'',''airtime'') then v_tax:=round(cost*coalesce((select sales_tax from public.economy_policy where id=1),0)/100); cost:=cost+v_tax; end if;
 if is_job and reward>0 then');
  if n=d then raise exception 'act patch 4 failed'; end if; d:=n;
  n:=replace(d,' delete from public.lagos_hustle_home_actions where player_id=pid and action=_action;',
   ' if v_tax>0 then perform public._tax_collect(''sales'',v_tax); end if;
 delete from public.lagos_hustle_home_actions where player_id=pid and action=_action;');
  if n=d then raise exception 'act patch 5 failed'; end if;
  execute n;
end $m$;
