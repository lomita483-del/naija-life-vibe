-- Phase 1 finish: yard chores + pet, furniture quality tiers in home_comfort.
create table if not exists public.player_yard (
  player_id uuid primary key references public.players(id) on delete cascade,
  garden_at timestamptz, dishes_at timestamptz,
  pet_kind text, pet_name text, pet_adopted_at timestamptz, pet_fed_at timestamptz, pet_played_at timestamptz);
alter table public.player_yard enable row level security;
revoke all on public.player_yard from anon, authenticated;

create or replace function public._mins_left(_at timestamptz, _cool interval) returns int
language sql stable set search_path='' as $$
  select case when _at is null then 0 else greatest(0, ceil(extract(epoch from (_at + _cool - now()))/60))::int end $$;

create or replace function public.yard_state() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); y public.player_yard;
begin
  perform public._rp_free(me);
  insert into public.player_yard(player_id) values(me) on conflict do nothing;
  select * into y from public.player_yard where player_id=me;
  return json_build_object('has_home',exists(select 1 from public.player_homes where player_id=me),
    'balance',(select balance from public.players where id=me),
    'garden_in',public._mins_left(y.garden_at,interval '6 hours'),
    'dishes_in',public._mins_left(y.dishes_at,interval '4 hours'),
    'pet',case when y.pet_kind is null then null else json_build_object('kind',y.pet_kind,'name',y.pet_name,
      'fed_in',public._mins_left(y.pet_fed_at,interval '4 hours'),'play_in',public._mins_left(y.pet_played_at,interval '2 hours'),
      'hungry',y.pet_fed_at is null or now()-y.pet_fed_at>interval '12 hours') end,
    'pet_fee',20000);
end $$;

create or replace function public.yard_chore(_kind text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); y public.player_yard;
begin
  perform public._rp_free(me);
  if not exists(select 1 from public.player_homes where player_id=me) then raise exception 'You need a home first.'; end if;
  insert into public.player_yard(player_id) values(me) on conflict do nothing;
  select * into y from public.player_yard where player_id=me for update;
  if _kind='garden' then
    if public._mins_left(y.garden_at,interval '6 hours')>0 then raise exception 'The garden was just watered.'; end if;
    update public.lagos_hustle_state set fun=least(100,fun+8), health=least(100,health+3), updated_at=now() where player_id=me;
    update public.player_yard set garden_at=now() where player_id=me;
    perform public._rp_credit(me,500);
    return json_build_object('message','You watered the garden. +₦500 from selling a few flowers.');
  elsif _kind='dishes' then
    if public._mins_left(y.dishes_at,interval '4 hours')>0 then raise exception 'The dishes are already clean.'; end if;
    update public.lagos_hustle_state set fun=least(100,fun+4), hygiene=least(100,hygiene+4), updated_at=now() where player_id=me;
    update public.player_yard set dishes_at=now() where player_id=me;
    perform public._rp_credit(me,300);
    return json_build_object('message','Dishes done. A tidy kitchen feels good. +₦300');
  end if;
  raise exception 'Unknown chore.';
end $$;

create or replace function public.pet_adopt(_kind text, _name text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); nm text := left(trim(coalesce(_name,'')),20); bal bigint; fee constant bigint := 20000;
begin
  perform public._rp_free(me);
  if _kind not in ('dog','cat') then raise exception 'Choose a dog or a cat.'; end if;
  if nm='' then raise exception 'Give your pet a name.'; end if;
  if not exists(select 1 from public.player_homes where player_id=me) then raise exception 'You need a home first.'; end if;
  insert into public.player_yard(player_id) values(me) on conflict do nothing;
  if (select pet_kind from public.player_yard where player_id=me) is not null then raise exception 'You already have a pet.'; end if;
  select balance into bal from public.players where id=me;
  if bal<fee then raise exception 'Adopting a pet costs ₦20,000.'; end if;
  update public.players set balance=balance-fee where id=me;
  update public.player_yard set pet_kind=_kind,pet_name=nm,pet_adopted_at=now(),pet_fed_at=now(),pet_played_at=null where player_id=me;
  return json_build_object('message',nm||' has joined your home!');
end $$;

create or replace function public.pet_care(_action text) returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); y public.player_yard; bal bigint;
begin
  perform public._rp_free(me);
  select * into y from public.player_yard where player_id=me for update;
  if y.pet_kind is null then raise exception 'You do not have a pet yet.'; end if;
  if _action='feed' then
    if public._mins_left(y.pet_fed_at,interval '4 hours')>0 then raise exception '% is not hungry yet.', y.pet_name; end if;
    select balance into bal from public.players where id=me;
    if bal<500 then raise exception 'Pet food costs ₦500.'; end if;
    update public.players set balance=balance-500 where id=me;
    update public.lagos_hustle_state set fun=least(100,fun+5), updated_at=now() where player_id=me;
    update public.player_yard set pet_fed_at=now() where player_id=me;
    return json_build_object('message',y.pet_name||' enjoyed the meal.');
  elsif _action='play' then
    if public._mins_left(y.pet_played_at,interval '2 hours')>0 then raise exception '% is tired from playing.', y.pet_name; end if;
    update public.lagos_hustle_state set fun=least(100,fun+10), health=least(100,health+2), updated_at=now() where player_id=me;
    update public.player_yard set pet_played_at=now() where player_id=me;
    return json_build_object('message','You played with '||y.pet_name||'. +fun');
  end if;
  raise exception 'Unknown pet action.';
end $$;

-- furniture quality tiers (by price) shown in the comfort summary
create or replace function public.home_tiers() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me();
begin
  perform public._rp_free(me);
  return (select json_build_object(
      'basic',count(*) filter (where c.price<30000),
      'premium',count(*) filter (where c.price>=30000 and c.price<100000),
      'luxury',count(*) filter (where c.price>=100000))
    from public.player_furniture f join public.furniture_catalog c on c.id=f.item_id
    where f.player_id=me and not coalesce(f.stored,false));
end $$;

do $$ declare f text; begin
  foreach f in array array['yard_state()','yard_chore(text)','pet_adopt(text,text)','pet_care(text)','home_tiers()'] loop
    execute 'revoke all on function public.'||f||' from public, anon';
    execute 'grant execute on function public.'||f||' to authenticated';
  end loop;
  revoke all on function public._mins_left(timestamptz,interval) from public, anon, authenticated;
end $$;
