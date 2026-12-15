-- Guided newcomer journey: five steps derived from what the player has really done, one reward bundle.
create table if not exists public.newcomer_progress (
  player_id uuid primary key references public.players(id) on delete cascade,
  claimed_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.newcomer_progress enable row level security;

insert into public.achievements(id,title,description,reward_cash,reward_title)
select 'newcomer_oasis','Oasis Local','Finished the newcomer journey: market, village, a shift, a gathering and a decorated home.',0,'Oasis Local'
where not exists (select 1 from public.achievements where id='newcomer_oasis');

create or replace function public._newcomer_steps(me uuid) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'market', exists(select 1 from public.player_location_visits v join public.locations l on l.id=v.location_id
       where v.player_id=me and l.slug in ('michael-market-square','michael-market-mall','michael-market-food','village-market','village-market-mall','village-market-food','michael-black-market')),
    'village', exists(select 1 from public.player_location_visits v join public.locations l on l.id=v.location_id
       where v.player_id=me and l.slug like 'village-%'),
    'work', exists(select 1 from public.player_job_shifts s where s.player_id=me and (s.ended_at is not null or s.seconds_worked>0))
       or exists(select 1 from public.mission_claims m where m.player_id=me and m.mission_id in ('deliver3','driver')),
    'event', exists(select 1 from public.player_location_visits v join public.locations l on l.id=v.location_id
       where v.player_id=me and l.slug in ('michael-stadium','village-community-hall','michael-beach')),
    'home', exists(select 1 from public.player_furniture f where f.player_id=me and not coalesce(f.stored,false))
  ) $$;

create or replace function public.newcomer_status() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); st jsonb; cl timestamptz;
begin
  st := public._newcomer_steps(me);
  select claimed_at into cl from public.newcomer_progress where player_id=me;
  return json_build_object('steps',st,'claimed',cl is not null,
    'done',(select count(*) from jsonb_each_text(st) where value='true'));
end $$;

create or replace function public.newcomer_claim() returns json
language plpgsql security definer set search_path='' as $$
declare me uuid := public._rp_me(); st jsonb;
begin
  perform public._rp_free(me);
  perform pg_advisory_xact_lock(hashtext('newcomer:'||me::text));
  if exists(select 1 from public.newcomer_progress where player_id=me and claimed_at is not null) then raise exception 'You already collected the newcomer rewards.'; end if;
  st := public._newcomer_steps(me);
  if exists(select 1 from jsonb_each_text(st) where value<>'true') then raise exception 'Finish all five steps first.'; end if;
  insert into public.newcomer_progress(player_id,claimed_at) values(me,now())
    on conflict (player_id) do update set claimed_at=now();
  perform public._rp_credit(me, 25000);
  insert into public.player_wardrobe(player_id,item_id)
    select me,'top_tank_navy' where not exists(select 1 from public.player_wardrobe where player_id=me and item_id='top_tank_navy');
  insert into public.player_furniture(player_id,item_id)
    values(me,'imp_hh_globe');
  insert into public.player_achievements(player_id,key)
    select me,'newcomer_oasis' where not exists(select 1 from public.player_achievements where player_id=me and key='newcomer_oasis');
  update public.players set title='Oasis Local' where id=me and (title is null or title='');
  return json_build_object('message','Welcome home! ₦25,000, a Navy Tank Top, a Globe keepsake for your home and the title "Oasis Local" are yours.');
end $$;

revoke all on function public._newcomer_steps(uuid) from public, anon, authenticated;
revoke all on function public.newcomer_status() from public, anon;
revoke all on function public.newcomer_claim() from public, anon;
grant execute on function public.newcomer_status() to authenticated;
grant execute on function public.newcomer_claim() to authenticated;
