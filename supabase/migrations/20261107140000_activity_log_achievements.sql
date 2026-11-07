-- Log finished home activities (completed timers only) and reward habits with achievements.
create table if not exists public.player_activity_log(id bigserial primary key,player_id uuid not null references public.players(id) on delete cascade,action text not null,at timestamptz not null default now());
create index if not exists player_activity_log_player on public.player_activity_log(player_id,action);
alter table public.player_activity_log enable row level security;
revoke all on public.player_activity_log from anon,authenticated;
create or replace function public._log_home_activity() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.ready_at<=now() then insert into public.player_activity_log(player_id,action) values(old.player_id,old.action); end if;
  return old;
end $$;
drop trigger if exists trg_log_home_activity on public.lagos_hustle_home_actions;
create trigger trg_log_home_activity after delete on public.lagos_hustle_home_actions for each row execute function public._log_home_activity();
revoke all on function public._log_home_activity() from public,anon,authenticated;

create or replace function public.achievements_list()
returns json language plpgsql security definer set search_path='' as $$
declare me record; d record; v_ok boolean; v_new json:='[]'::json;
  v_games int; v_friends int; v_dating int; v_cash bigint; v_sav bigint; v_member int; v_act json;
begin
  select * into me from public._uni_player(false);
  select count(*) into v_games from public.game_plays where player_id=me.pid;
  select count(*) into v_friends from public.player_relationships where kind='friend' and status='active' and me.pid in (user_low,user_high);
  select count(*) into v_dating from public.player_relationships where kind='dating' and status='active' and me.pid in (user_low,user_high);
  select balance into v_cash from public.players where id=me.pid;
  select coalesce(balance,0) into v_sav from public.player_savings where player_id=me.pid;
  v_sav:=coalesce(v_sav,0);
  select coalesce(json_object_agg(action,c),'{}'::json) into v_act from (select action,count(*) c from public.player_activity_log where player_id=me.pid group by action) q;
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
    ('millionaire','Millionaire','Hold ₦1,000,000 in cash and savings',50000),
    ('home_cook','Home Chef','Eat 10 home meals',5000),('fresh','Squeaky Clean','Freshen up 10 times',5000),('sleeper','Well Rested','Get a full sleep 10 times',5000),('couch','Couch Critic','Watch TV 10 times',3000),('techie','Tech Intern','Finish 5 laptop shifts at home',15000),('homebody','Homebody','Complete 25 home activities',20000)
  ) as t(key,title,descr,reward) loop
    v_ok:=case d.key
      when 'first_game' then v_games>=1 when 'gamer' then v_games>=25
      when 'freshman' then exists(select 1 from public.university_students where player_id=me.pid and status in ('active','graduated'))
      when 'graduate' then exists(select 1 from public.university_students where player_id=me.pid and status='graduated')
      when 'first_friend' then v_friends>=1 when 'social_butterfly' then v_friends>=5 when 'in_love' then v_dating>=1
      when 'ceo' then exists(select 1 from public.companies where owner_id=me.pid) when 'employer' then v_member>=1
      when 'saver' then v_sav>=100000 when 'millionaire' then coalesce(v_cash,0)+v_sav>=1000000
      when 'home_cook' then coalesce((v_act->>'eat_amala')::int,0)>=10 when 'fresh' then coalesce((v_act->>'bath')::int,0)>=10
      when 'sleeper' then coalesce((v_act->>'sleep')::int,0)>=10 when 'couch' then coalesce((v_act->>'watch_tv')::int,0)>=10
      when 'techie' then coalesce((v_act->>'tech_shift')::int,0)>=5
      when 'homebody' then (select coalesce(sum(value::int),0) from json_each_text(v_act))>=25 else false end;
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
    ('saver','Saver','Keep ₦100,000 in savings',10000),('millionaire','Millionaire','Hold ₦1,000,000 in cash and savings',50000),
    ('home_cook','Home Chef','Eat 10 home meals',5000),('fresh','Squeaky Clean','Freshen up 10 times',5000),('sleeper','Well Rested','Get a full sleep 10 times',5000),('couch','Couch Critic','Watch TV 10 times',3000),('techie','Tech Intern','Finish 5 laptop shifts at home',15000),('homebody','Homebody','Complete 25 home activities',20000)) as t(key,title,descr,reward)
    left join public.player_achievements pa on pa.player_id=me.pid and pa.key=t.key);
end $$;
revoke all on function public.achievements_list() from public,anon;
grant execute on function public.achievements_list() to authenticated;
