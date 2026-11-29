-- lagos_hustle_action read its starting values from public.lagos_hustle_state. Players without a row there
-- got NULL needs, so every activity tried to write NULL into user_stats.hunger and failed
-- ("null value in column hunger of relation user_stats violates not-null constraint"), so the bars never refilled.
-- Fix: make sure both rows exist before the action runs, and back-fill every existing player.
insert into public.user_stats(user_id) select p.user_id from public.players p where p.user_id is not null on conflict (user_id) do nothing;
insert into public.lagos_hustle_state(player_id) select p.id from public.players p on conflict (player_id) do nothing;

do $$
declare d text; marker text := 'if pid is null then raise exception ''Player not found'';end if;';
begin
  select pg_get_functiondef(p.oid) into d from pg_proc p where p.proname='lagos_hustle_action' and p.pronamespace='public'::regnamespace;
  if d is not null and position('_needs_rows_ok' in d)=0 and position(marker in d)>0 then
    d := replace(d, marker, marker || ' insert into public.user_stats(user_id) select user_id from public.players where id=pid on conflict (user_id) do nothing; insert into public.lagos_hustle_state(player_id) values(pid) on conflict (player_id) do nothing; /* _needs_rows_ok */');
    execute d;
  end if;
end $$;
